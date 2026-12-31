from typing import Any, Dict, Optional
from urllib.parse import urlencode
import uuid
from ninja import Query, Router

from authentication.permissions import RoleAuth
from claims.permissions import AdminEndpointAuth
from shared.pagination import PaginationParamsSchema, paginate_queryset
from claims.schemas import (
    AdminClaimFilterSchema,
    AdminClaimPaginationOut,
    ClaimCreateSchema,
    ClaimSubmitSuccessOut,
    ClaimDetailSuccessOut,
    ClaimHistoryFilterSchema,
    ClaimHistoryPaginationOut,
    ClaimUpdateSchema,
    ClaimUpdateSuccessOut,
    DashboardActivityFilterSchema,
    DashboardActivityOut,
    DashboardSummaryOut,
    DashboardTrendsFilterSchema,
    DashboardTrendsOut,
    FeedbackCreateIn,
    FeedbackFilterSchema,
    FeedbackListOut,
    FeedbackSubmitOut,
)
from claims.services import (
    delete_claim,
    submit_claim,
    submit_claim_feedback,
    update_claim,
)
from claims.selectors import (
    get_claim,
    get_user_claim_history,
    get_user_credibility_trends,
    get_user_dashboard_summary,
    get_user_feedback,
    get_user_recent_activity,
    list_all_claims_for_admin,
)
from shared.schemas import ErrorResponse, RateLimitErrorOut, ServiceUnavailableErrorOut
from shared.throttling import ClaimSubmitRateThrottle, FeedbackSubmitRateThrottle

router = Router(tags=["Claims"])


def _build_history_page_link(
    request,
    page_num: int,
    page_size: int,
    ordering: Optional[str] = None,
    search: Optional[str] = None,
    extra_params: Optional[Dict[str, Any]] = None,
) -> str:
    path = request.path if hasattr(request, "path") else "/api/v1/claims/history"
    params: Dict[str, Any] = {"page": page_num, "page_size": page_size}
    if ordering:
        params["ordering"] = ordering
    if search:
        params["search"] = search
    if extra_params:
        for k, v in extra_params.items():
            if v is not None:
                params[k] = v
    return f"{path}?{urlencode(params)}"


@router.post(
    "",
    response={
        201: ClaimSubmitSuccessOut,
        401: ErrorResponse,
        403: ErrorResponse,
        422: ErrorResponse,
        429: RateLimitErrorOut,
        503: ServiceUnavailableErrorOut,
    },
    auth=RoleAuth(["USER", "ADMIN"]),
    throttle=ClaimSubmitRateThrottle(),
    summary="Submit a new claim for analysis",
    description="Creates a new claim in PENDING status for the authenticated user and enqueues it for analysis.",
    openapi_extra={
        "responses": {
            429: {
                "headers": {
                    "Retry-After": {
                        "description": "Seconds to wait before retrying.",
                        "schema": {"type": "integer"},
                    }
                }
            }
        }
    },
)
def submit_new_claim(request, payload: ClaimCreateSchema):
    claim = submit_claim(user=request.user, payload=payload)
    return 201, {
        "success": True,
        "message": "Claim submitted successfully.",
        "data": claim,
    }


@router.get(
    "/history",
    response={
        200: ClaimHistoryPaginationOut,
        401: ErrorResponse,
        403: ErrorResponse,
        422: ErrorResponse,
    },
    auth=RoleAuth(["USER", "ADMIN"]),
    summary="Retrieve user claim history",
    description="Returns a paginated list of claims submitted by the authenticated user with filtering and sorting options.",
)
def get_user_claim_history_endpoint(request, filters: Query[ClaimHistoryFilterSchema]):
    qs = get_user_claim_history(
        user=request.user,
        ordering=filters.ordering,
        search=filters.search,
        status=filters.status,
        verdict=filters.verdict,
        date_from=filters.date_from,
        date_to=filters.date_to,
    )
    total_count = qs.count()

    offset = (filters.page - 1) * filters.page_size
    claims_page = list(qs[offset : offset + filters.page_size])

    normalized_search = filters.search.strip() if filters.search and filters.search.strip() else None

    extra_params: Dict[str, Any] = {}
    if filters.status:
        extra_params["status"] = filters.status
    if filters.verdict:
        extra_params["verdict"] = filters.verdict
    if filters.date_from:
        extra_params["date_from"] = filters.date_from.isoformat()
    if filters.date_to:
        extra_params["date_to"] = filters.date_to.isoformat()

    next_link = None
    if (filters.page * filters.page_size) < total_count:
        next_link = _build_history_page_link(
            request,
            filters.page + 1,
            filters.page_size,
            filters.ordering,
            normalized_search,
            extra_params=extra_params if extra_params else None,
        )

    prev_link = None
    if filters.page > 1:
        prev_link = _build_history_page_link(
            request,
            filters.page - 1,
            filters.page_size,
            filters.ordering,
            normalized_search,
            extra_params=extra_params if extra_params else None,
        )

    return 200, {
        "count": total_count,
        "next": next_link,
        "previous": prev_link,
        "results": claims_page,
    }


@router.get(
    "/{claim_id}",
    response={
        200: ClaimDetailSuccessOut,
        401: ErrorResponse,
        403: ErrorResponse,
        404: ErrorResponse,
        422: ErrorResponse,
    },
    auth=RoleAuth(["USER", "ADMIN"]),
    summary="Retrieve claim details",
    description="Returns detailed information and analysis results for a specific claim. Restricted to the claim owner or administrators.",
)
def get_claim_detail(request, claim_id: uuid.UUID):
    claim = get_claim(claim_id=claim_id, user=request.user)
    return 200, {
        "success": True,
        "message": "Claim retrieved successfully.",
        "data": claim,
    }


@router.patch(
    "/{claim_id}",
    response={
        200: ClaimUpdateSuccessOut,
        401: ErrorResponse,
        403: ErrorResponse,
        404: ErrorResponse,
        409: ErrorResponse,
        422: ErrorResponse,
    },
    auth=RoleAuth(["USER", "ADMIN"]),
    summary="Update pending claim text",
    description="Updates the text of an existing claim. May only be performed by the claim owner while the claim is in PENDING status.",
)
def update_existing_claim(request, claim_id: uuid.UUID, payload: ClaimUpdateSchema):
    claim = update_claim(claim_id=claim_id, user=request.user, payload=payload)
    return 200, {
        "success": True,
        "message": "Claim updated successfully.",
        "data": {"id": claim.id},
    }


@router.delete(
    "/{claim_id}",
    response={
        204: None,
        401: ErrorResponse,
        403: ErrorResponse,
        404: ErrorResponse,
        409: ErrorResponse,
        422: ErrorResponse,
    },
    auth=RoleAuth(["USER", "ADMIN"]),
    summary="Soft-delete claim",
    description="Soft-deletes a claim by setting its is_deleted flag. Claim owners may only delete their own claims while in PENDING status; attempting to delete an analyzed claim returns HTTP 409. Administrators may soft-delete claims in any status. Soft-deleted claims are excluded from subsequent API queries.",
)
def delete_existing_claim(request, claim_id: uuid.UUID):
    delete_claim(claim_id=claim_id, user=request.user)
    return 204, None


admin_router = Router(tags=["Admin"])


@admin_router.get(
    "/claims",
    response={
        200: AdminClaimPaginationOut,
        401: ErrorResponse,
        403: ErrorResponse,
        422: ErrorResponse,
    },
    auth=AdminEndpointAuth(),
    summary="List all claims across all users",
    description="Administrative endpoint returning a paginated list of all claims across all users with advanced filtering.",
)
def list_admin_claims_endpoint(request, filters: Query[AdminClaimFilterSchema]):
    qs = list_all_claims_for_admin(
        search=filters.search,
        status=filters.status,
        verdict=filters.verdict,
        date_from=filters.date_from,
        date_to=filters.date_to,
        user_id=filters.user_id,
        ordering=filters.ordering,
    )
    normalized_search = filters.search.strip() if filters.search and filters.search.strip() else None

    extra_params: Dict[str, Any] = {}
    if filters.ordering:
        extra_params["ordering"] = filters.ordering
    if normalized_search:
        extra_params["search"] = normalized_search
    if filters.status:
        extra_params["status"] = filters.status
    if filters.verdict:
        extra_params["verdict"] = filters.verdict
    if filters.date_from:
        extra_params["date_from"] = filters.date_from.isoformat()
    if filters.date_to:
        extra_params["date_to"] = filters.date_to.isoformat()
    if filters.user_id:
        extra_params["user_id"] = str(filters.user_id)

    total_count, next_link, prev_link, claims_page = paginate_queryset(
        qs=qs,
        page=filters.page,
        page_size=filters.page_size,
        base_path="/api/v1/admin/claims",
        extra_params=extra_params if extra_params else None,
    )
    return 200, {
        "count": total_count,
        "next": next_link,
        "previous": prev_link,
        "results": claims_page,
    }


dashboard_router = Router(tags=["Dashboard"])


@dashboard_router.get(
    "",
    response={
        200: DashboardSummaryOut,
        401: ErrorResponse,
        403: ErrorResponse,
    },
    auth=RoleAuth(["USER", "ADMIN"]),
    summary="Retrieve user dashboard summary",
    description="Returns lifecycle counts, average credibility score across completed analyses with non-null scores, and the five most recently submitted non-deleted claims for the authenticated user.",
)
def get_dashboard_summary_endpoint(request):
    data = get_user_dashboard_summary(user=request.user)
    return 200, {
        "success": True,
        "message": "Dashboard data retrieved successfully.",
        "data": data,
    }


@dashboard_router.get(
    "/trends",
    response={
        200: DashboardTrendsOut,
        401: ErrorResponse,
        403: ErrorResponse,
        422: ErrorResponse,
    },
    auth=RoleAuth(["USER", "ADMIN"]),
    summary="Retrieve daily credibility score trends",
    description="Returns daily average credibility scores grouped by UTC analysis date for completed, non-deleted claims belonging to the authenticated user.",
)
def get_dashboard_trends_endpoint(
    request, filters: Query[DashboardTrendsFilterSchema]
):
    data = get_user_credibility_trends(
        user=request.user,
        date_from=filters.date_from,
        date_to=filters.date_to,
    )
    return 200, {
        "success": True,
        "message": "Trend data retrieved successfully.",
        "data": data,
    }


@dashboard_router.get(
    "/activity",
    response={
        200: DashboardActivityOut,
        401: ErrorResponse,
        403: ErrorResponse,
        422: ErrorResponse,
    },
    auth=RoleAuth(["USER", "ADMIN"]),
    summary="Retrieve recent user activity",
    description="Returns genuinely recorded AuditLog events belonging to the authenticated user, ordered newest-first.",
)
def get_dashboard_activity_endpoint(
    request, filters: Query[DashboardActivityFilterSchema]
):
    data = get_user_recent_activity(
        user=request.user,
        limit=filters.limit,
    )
    return 200, {
        "success": True,
        "message": "Recent activity retrieved successfully.",
        "data": data,
    }


feedback_router = Router(tags=["Feedback"])


@feedback_router.post(
    "",
    response={
        200: FeedbackSubmitOut,
        201: FeedbackSubmitOut,
        401: ErrorResponse,
        403: ErrorResponse,
        404: ErrorResponse,
        409: ErrorResponse,
        422: ErrorResponse,
        429: RateLimitErrorOut,
        503: ServiceUnavailableErrorOut,
    },
    auth=RoleAuth(["USER", "ADMIN"]),
    throttle=FeedbackSubmitRateThrottle(),
    summary="Submit or update analysis feedback",
    description="Creates feedback (HTTP 201) or updates existing feedback (HTTP 200) for a completed claim owned by the authenticated user.",
    openapi_extra={
        "responses": {
            429: {
                "headers": {
                    "Retry-After": {
                        "description": "Seconds to wait before retrying.",
                        "schema": {"type": "integer"},
                    }
                }
            }
        }
    },
)
def submit_feedback_endpoint(request, payload: FeedbackCreateIn):
    feedback, created = submit_claim_feedback(user=request.user, payload=payload)
    status_code = 201 if created else 200
    message = (
        "Feedback submitted successfully."
        if created
        else "Feedback updated successfully."
    )
    return status_code, {
        "success": True,
        "message": message,
        "data": feedback,
    }


@feedback_router.get(
    "",
    response={
        200: FeedbackListOut,
        401: ErrorResponse,
        403: ErrorResponse,
        422: ErrorResponse,
    },
    auth=RoleAuth(["USER", "ADMIN"]),
    summary="Retrieve authenticated user feedback",
    description="Returns feedback records submitted by the authenticated user for active claims. Optionally filters by claim_id.",
)
def get_user_feedback_endpoint(request, filters: Query[FeedbackFilterSchema]):
    feedback_qs = list(get_user_feedback(user=request.user, claim_id=filters.claim_id))
    return 200, {
        "success": True,
        "message": "Feedback retrieved successfully.",
        "data": feedback_qs,
    }
