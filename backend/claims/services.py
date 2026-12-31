import logging
import uuid

from django.core.exceptions import ObjectDoesNotExist
from django.db import IntegrityError, transaction
from django.http import Http404
from django.utils import timezone
from ninja.errors import AuthorizationError, HttpError

from audit.services import log_audit_event
from authentication.models import User
from claims.models import Claim, ClaimFeedback, ClaimStatus
from claims.schemas import ClaimCreateSchema, ClaimUpdateSchema, FeedbackCreateIn

logger = logging.getLogger(__name__)


def _safe_dispatch_claim(claim_id: uuid.UUID) -> None:
    """
    Invoked exclusively via transaction.on_commit after a claim is committed.
    Attempts dispatch via AnalysisPipelineDispatcher.
    If dispatch fails (dispatcher shutting down or capacity saturated) or raises an unexpected error,
    transitions the claim PENDING -> FAILED atomically with affected-row check.
    """
    try:
        from analysis.services import get_pipeline_dispatcher

        dispatcher = get_pipeline_dispatcher()
        dispatched = dispatcher.dispatch(claim_id)
        if not dispatched:
            _mark_dispatch_failed(
                claim_id,
                reason="Dispatcher rejected task (capacity saturated or shutting down)",
            )
    except Exception as exc:
        logger.exception(
            "Unexpected error during pipeline dispatch for claim %s: %s",
            claim_id,
            exc,
        )
        _mark_dispatch_failed(claim_id, reason=f"Dispatch execution failed: {exc}")


def _mark_dispatch_failed(claim_id: uuid.UUID, reason: str) -> None:
    """
    Transitions a claim from PENDING to FAILED when background dispatch fails.
    Respects soft-deletion and concurrent state changes using conditional CAS.
    """
    logger.warning(
        "Marking claim %s as FAILED due to dispatch failure: %s", claim_id, reason
    )
    try:
        updated = Claim.objects.filter(
            id=claim_id,
            status=ClaimStatus.PENDING,
            is_deleted=False,
        ).update(
            status=ClaimStatus.FAILED,
            updated_at=timezone.now(),
        )
        if updated == 0:
            logger.info(
                "Claim %s was not in PENDING or active state; skipping FAILED transition.",
                claim_id,
            )
    except Exception as exc:
        logger.exception(
            "Failed to update claim %s to FAILED state after dispatch rejection: %s",
            claim_id,
            exc,
        )


def _get_claim_for_mutation(claim_id: uuid.UUID, user: User) -> Claim:
    """
    Internal helper to securely fetch a claim for mutation operations.
    Excludes soft-deleted claims entirely (treated as Not Found).
    Ensures the user has base mutation-level access (owner or admin).
    """
    try:
        claim = Claim.objects.get(id=claim_id, is_deleted=False)
    except ObjectDoesNotExist:
        raise Http404("Claim not found.")

    if claim.user_id != user.id and not user.is_superuser:
        raise AuthorizationError(
            message="You do not have permission to access this claim."
        )

    return claim


def submit_claim(user: User, payload: ClaimCreateSchema) -> Claim:
    """
    Creates a new pending claim for the user, schedules background pipeline analysis
    on transaction commit, and records a CLAIM_SUBMITTED audit event.
    """
    with transaction.atomic():
        claim = Claim.objects.create(
            user=user,
            text=payload.claim_text,
            status=ClaimStatus.PENDING,
            is_deleted=False,
        )
        log_audit_event(
            action="CLAIM_SUBMITTED",
            user=user,
            target=str(claim.id),
            metadata={
                "claim_id": str(claim.id),
                "status": claim.status,
                "text_length": len(payload.claim_text),
            },
        )
        claim_id = claim.id
        transaction.on_commit(lambda: _safe_dispatch_claim(claim_id))
        return claim


def update_claim(claim_id: uuid.UUID, user: User, payload: ClaimUpdateSchema) -> Claim:
    """
    Updates the text of a PENDING claim. Only the owner may update.
    Protects against concurrent transitions or soft-deletes via conditional update.
    Records a CLAIM_UPDATED audit event.
    """
    claim = _get_claim_for_mutation(claim_id, user)

    # Admins cannot update claims, only the actual owner
    if claim.user_id != user.id:
        raise AuthorizationError(
            message="You do not have permission to access this claim."
        )

    if claim.status != ClaimStatus.PENDING:
        raise HttpError(409, "Analysis already started")

    with transaction.atomic():
        # Atomic conditional update requiring PENDING and active state
        updated_count = Claim.objects.filter(
            id=claim.id,
            status=ClaimStatus.PENDING,
            is_deleted=False,
        ).update(
            text=payload.claim_text,
            updated_at=timezone.now(),
        )

        if updated_count == 0:
            # Re-read state to distinguish soft-delete/missing (404) from status conflict (409)
            try:
                current_claim = Claim.objects.get(id=claim.id)
            except Claim.DoesNotExist:
                raise Claim.DoesNotExist("Claim matching query does not exist.")

            if current_claim.is_deleted:
                raise Claim.DoesNotExist("Claim matching query does not exist.")

            if current_claim.status != ClaimStatus.PENDING:
                raise HttpError(409, "Analysis already started")

            # Defensive fallback: record exists, is active, and is PENDING,
            # but conditional update affected 0 rows (unexpected update conflict).
            raise HttpError(
                409, "Claim update conflict. The claim could not be updated."
            )

        log_audit_event(
            action="CLAIM_UPDATED",
            user=user,
            target=str(claim.id),
            metadata={
                "claim_id": str(claim.id),
                "status": ClaimStatus.PENDING,
                "text_length": len(payload.claim_text),
            },
        )
        claim.refresh_from_db()
        return claim


def _is_admin_user(user: User) -> bool:
    """
    Checks if a user has administrator privileges.
    Recognizes application admins (role == 'ADMIN') and Django superusers (is_superuser == True).
    """
    return getattr(user, "role", None) == "ADMIN" or getattr(
        user, "is_superuser", False
    )


def _get_claim_for_deletion(claim_id: uuid.UUID, user: User) -> Claim:
    """
    Internal helper to securely fetch a claim for deletion operations.
    Excludes soft-deleted claims entirely (treated as Not Found via Http404).
    Ensures the user is either the claim owner or an administrator.
    Normal non-owners are rejected with AuthorizationError (HTTP 403).
    """
    try:
        claim = Claim.objects.get(id=claim_id, is_deleted=False)
    except ObjectDoesNotExist:
        raise Http404("Claim not found.")

    if claim.user_id != user.id and not _is_admin_user(user):
        raise AuthorizationError(
            message="You do not have permission to access this claim."
        )

    return claim


def delete_claim(claim_id: uuid.UUID, user: User) -> None:
    """
    Soft-deletes a claim.
    Owners may only delete active PENDING claims.
    Admins (role=='ADMIN' or is_superuser) may delete ANY active claim regardless of status.
    Executes an atomic conditional update and records a CLAIM_DELETED audit event.
    """
    claim = _get_claim_for_deletion(claim_id, user)
    is_admin = _is_admin_user(user)

    # Normal owners cannot delete claims once analysis has started/completed/failed
    if not is_admin and claim.status != ClaimStatus.PENDING:
        raise HttpError(409, "Cannot delete analyzed claim")

    now = timezone.now()
    with transaction.atomic():
        if is_admin:
            updated_count = Claim.objects.filter(
                id=claim.id,
                is_deleted=False,
            ).update(is_deleted=True, updated_at=now)
        else:
            updated_count = Claim.objects.filter(
                id=claim.id,
                user=user,
                status=ClaimStatus.PENDING,
                is_deleted=False,
            ).update(is_deleted=True, updated_at=now)

        if updated_count == 0:
            # Re-read state to distinguish missing/soft-deleted from status conflict
            try:
                current_claim = Claim.objects.get(id=claim.id)
            except ObjectDoesNotExist:
                raise Http404("Claim not found.")

            if current_claim.is_deleted:
                raise Http404("Claim not found.")

            if not is_admin and current_claim.status != ClaimStatus.PENDING:
                raise HttpError(409, "Cannot delete analyzed claim")

            # Defensive fallback: record exists, is active, and passed status check,
            # but conditional update affected 0 rows (unexpected update conflict).
            raise HttpError(
                409, "Claim delete conflict. The claim could not be updated."
            )

        # Read the exact status from the row locked by the soft-delete update
        actual_status = Claim.objects.values_list("status", flat=True).get(id=claim.id)

        log_audit_event(
            action="CLAIM_DELETED",
            user=user,
            target=str(claim.id),
            metadata={
                "claim_id": str(claim.id),
                "status": actual_status,
                "deleted_by_role": "ADMIN" if is_admin else "USER",
                "is_admin_action": is_admin,
                "soft_deleted": True,
            },
        )


def submit_claim_feedback(
    user: User, payload: FeedbackCreateIn
) -> tuple[ClaimFeedback, bool]:
    """
    Creates or updates feedback for a completed claim owned by the authenticated user.
    Enforces strict owner-only access (no admin bypass), COMPLETED analysis requirement,
    and database unique constraint safety under concurrency.

    Returns:
        tuple[ClaimFeedback, bool]: (feedback_record, created)
    """
    try:
        claim = Claim.objects.get(id=payload.claim_id, is_deleted=False)
    except ObjectDoesNotExist:
        raise Http404("Claim not found.")

    if claim.user_id != user.id:
        raise AuthorizationError(
            message="You do not have permission to submit feedback for this claim."
        )

    if claim.status != ClaimStatus.COMPLETED:
        raise HttpError(
            409,
            "Feedback can only be submitted after analysis is completed.",
        )

    try:
        with transaction.atomic():
            feedback, created = ClaimFeedback.objects.update_or_create(
                user=user,
                claim=claim,
                defaults={"feedback_type": payload.feedback_type},
            )
            return feedback, created
    except IntegrityError:
        # Handle concurrent create race against unique_user_claim_feedback constraint.
        # Only recover when the expected (user, claim) record actually exists;
        # propagate any unrelated database IntegrityError unchanged.
        with transaction.atomic():
            feedback = (
                ClaimFeedback.objects.select_for_update()
                .filter(user=user, claim=claim)
                .first()
            )
            if feedback is None:
                raise
            feedback.feedback_type = payload.feedback_type
            feedback.save(update_fields=["feedback_type", "submitted_at"])
            return feedback, False
