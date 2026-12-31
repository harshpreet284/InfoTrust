"""
Feedback API Tests (FEEDBACK-001, FEEDBACK-002).
Covers creation (201), updates (200), strict owner-only access (including ADMIN),
COMPLETED-only gating, validation, submitted_at updates, unique constraint integrity,
and 20/hour/user rate limiting.
"""

import json
import uuid
from datetime import datetime, timezone as dt_timezone
from unittest.mock import patch

from django.core.cache import cache
from django.db import IntegrityError, connection, transaction
from django.db.migrations.executor import MigrationExecutor
from django.test import Client, TestCase, TransactionTestCase

from authentication.models import User
from claims.models import Claim, ClaimFeedback, ClaimStatus, FeedbackType
from claims.schemas import FeedbackCreateIn
from claims.services import submit_claim_feedback


class FeedbackApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = Client()

        self.user = User.objects.create_user(
            email="fbuser@example.com",
            password="password123",
            full_name="Feedback User",
        )
        self.other_user = User.objects.create_user(
            email="fbother@example.com",
            password="password123",
            full_name="Other User",
        )
        self.admin = User.objects.create_user(
            email="fbadmin@example.com",
            password="password123",
            full_name="Feedback Admin",
            role="ADMIN",
        )

        self.headers = self._login_headers("fbuser@example.com", "password123")
        self.other_headers = self._login_headers("fbother@example.com", "password123")
        self.admin_headers = self._login_headers("fbadmin@example.com", "password123")

        self.completed_claim = Claim.objects.create(
            user=self.user,
            text="A completed claim ready for user feedback.",
            status=ClaimStatus.COMPLETED,
        )
        self.pending_claim = Claim.objects.create(
            user=self.user,
            text="A pending claim not ready for user feedback.",
            status=ClaimStatus.PENDING,
        )
        self.other_completed_claim = Claim.objects.create(
            user=self.other_user,
            text="Another user completed claim text for feedback.",
            status=ClaimStatus.COMPLETED,
        )

    def _login_headers(self, email: str, password: str) -> dict[str, str]:
        resp = self.client.post(
            "/api/v1/auth/login",
            data=json.dumps({"email": email, "password": password}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)
        token = resp.json()["data"]["access_token"]
        return {"HTTP_AUTHORIZATION": f"Bearer {token}"}

    def _post_feedback(self, claim_id: str, feedback_type: str, headers: dict[str, str]):
        return self.client.post(
            "/api/v1/feedback",
            data=json.dumps({"claim_id": claim_id, "feedback_type": feedback_type}),
            content_type="application/json",
            **headers,
        )

    # ------------------------------------------------------------------
    # Creation & Update Behaviour
    # ------------------------------------------------------------------
    def test_create_helpful_feedback_returns_201_and_persists(self):
        resp = self._post_feedback(str(self.completed_claim.id), "HELPFUL", self.headers)
        self.assertEqual(resp.status_code, 201)
        body = resp.json()
        self.assertTrue(body["success"])
        data = body["data"]
        self.assertEqual(data["claim_id"], str(self.completed_claim.id))
        self.assertEqual(data["feedback_type"], "HELPFUL")
        self.assertIsNotNone(data["submitted_at"])
        self.assertIsInstance(data["id"], int)

        record = ClaimFeedback.objects.get(id=data["id"])
        self.assertEqual(record.user, self.user)
        self.assertEqual(record.claim, self.completed_claim)
        self.assertEqual(record.feedback_type, FeedbackType.HELPFUL)
        self.assertIsNotNone(record.submitted_at)

    def test_create_not_helpful_feedback_returns_201(self):
        resp = self._post_feedback(str(self.completed_claim.id), "NOT_HELPFUL", self.headers)
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(resp.json()["data"]["feedback_type"], "NOT_HELPFUL")
        self.assertEqual(ClaimFeedback.objects.filter(user=self.user, claim=self.completed_claim).count(), 1)

    def test_update_helpful_to_not_helpful_returns_200_single_record(self):
        resp1 = self._post_feedback(str(self.completed_claim.id), "HELPFUL", self.headers)
        self.assertEqual(resp1.status_code, 201)
        fb_id = resp1.json()["data"]["id"]

        old_ts = datetime(2025, 1, 1, 12, 0, tzinfo=dt_timezone.utc)
        ClaimFeedback.objects.filter(pk=fb_id).update(submitted_at=old_ts)

        resp2 = self._post_feedback(str(self.completed_claim.id), "NOT_HELPFUL", self.headers)
        self.assertEqual(resp2.status_code, 200)
        data2 = resp2.json()["data"]
        self.assertEqual(data2["id"], fb_id)
        self.assertEqual(data2["feedback_type"], "NOT_HELPFUL")

        # Only one record exists and submitted_at advanced
        qs = ClaimFeedback.objects.filter(user=self.user, claim=self.completed_claim)
        self.assertEqual(qs.count(), 1)
        record = qs.get()
        self.assertEqual(record.feedback_type, FeedbackType.NOT_HELPFUL)
        self.assertGreater(record.submitted_at, old_ts)

    def test_update_not_helpful_to_helpful_returns_200_single_record(self):
        resp1 = self._post_feedback(str(self.completed_claim.id), "NOT_HELPFUL", self.headers)
        self.assertEqual(resp1.status_code, 201)
        resp2 = self._post_feedback(str(self.completed_claim.id), "HELPFUL", self.headers)
        self.assertEqual(resp2.status_code, 200)
        self.assertEqual(resp2.json()["data"]["feedback_type"], "HELPFUL")
        self.assertEqual(ClaimFeedback.objects.filter(user=self.user, claim=self.completed_claim).count(), 1)

    # ------------------------------------------------------------------
    # Authentication, Authorization & Strict Ownership
    # ------------------------------------------------------------------
    def test_unauthenticated_requests_rejected(self):
        post_resp = self.client.post(
            "/api/v1/feedback",
            data=json.dumps({"claim_id": str(self.completed_claim.id), "feedback_type": "HELPFUL"}),
            content_type="application/json",
        )
        self.assertEqual(post_resp.status_code, 401)
        self.assertEqual(post_resp.json()["error_code"], "AUTHENTICATION_ERROR")

        get_resp = self.client.get("/api/v1/feedback")
        self.assertEqual(get_resp.status_code, 401)
        self.assertEqual(get_resp.json()["error_code"], "AUTHENTICATION_ERROR")

    def test_user_cannot_submit_feedback_for_other_users_claim(self):
        resp = self._post_feedback(str(self.other_completed_claim.id), "HELPFUL", self.headers)
        self.assertEqual(resp.status_code, 403)
        self.assertEqual(ClaimFeedback.objects.count(), 0)

    def test_admin_cannot_submit_feedback_for_other_users_claim(self):
        resp = self._post_feedback(str(self.completed_claim.id), "HELPFUL", self.admin_headers)
        self.assertEqual(resp.status_code, 403)
        self.assertEqual(ClaimFeedback.objects.count(), 0)

    def test_user_cannot_retrieve_other_users_feedback(self):
        ClaimFeedback.objects.create(
            user=self.other_user,
            claim=self.other_completed_claim,
            feedback_type=FeedbackType.NOT_HELPFUL,
        )
        ClaimFeedback.objects.create(
            user=self.user,
            claim=self.completed_claim,
            feedback_type=FeedbackType.HELPFUL,
        )

        # Unfiltered GET returns only self.user's record
        resp = self.client.get("/api/v1/feedback", **self.headers)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()["data"]
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["claim_id"], str(self.completed_claim.id))

        # Filtered GET for other user's claim returns empty list
        resp_other = self.client.get(
            f"/api/v1/feedback?claim_id={self.other_completed_claim.id}",
            **self.headers,
        )
        self.assertEqual(resp_other.status_code, 200)
        self.assertEqual(resp_other.json()["data"], [])

    # ------------------------------------------------------------------
    # Lifecycle, Validation & Missing Claim Handling
    # ------------------------------------------------------------------
    def test_feedback_rejected_for_non_completed_claim(self):
        for status_value in (ClaimStatus.PENDING, ClaimStatus.PROCESSING, ClaimStatus.FAILED):
            claim = Claim.objects.create(
                user=self.user,
                text=f"Non-completed claim in {status_value} status.",
                status=status_value,
            )
            resp = self._post_feedback(str(claim.id), "HELPFUL", self.headers)
            self.assertEqual(resp.status_code, 409, msg=f"Expected 409 for status={status_value}")
        self.assertEqual(ClaimFeedback.objects.count(), 0)

    def test_invalid_feedback_type_rejected(self):
        for bad_type in ("MAYBE", "helpful", "", "LIKE"):
            resp = self._post_feedback(str(self.completed_claim.id), bad_type, self.headers)
            self.assertEqual(resp.status_code, 422, msg=f"Expected 422 for feedback_type={bad_type!r}")
        self.assertEqual(ClaimFeedback.objects.count(), 0)

    def test_missing_or_deleted_claim_returns_404(self):
        resp_missing = self._post_feedback(str(uuid.uuid4()), "HELPFUL", self.headers)
        self.assertEqual(resp_missing.status_code, 404)

        deleted_claim = Claim.objects.create(
            user=self.user,
            text="A soft-deleted completed claim text.",
            status=ClaimStatus.COMPLETED,
            is_deleted=True,
        )
        resp_deleted = self._post_feedback(str(deleted_claim.id), "HELPFUL", self.headers)
        self.assertEqual(resp_deleted.status_code, 404)

    # ------------------------------------------------------------------
    # Unique Constraint & Rate Limiting
    # ------------------------------------------------------------------
    def test_unique_constraint_remains_effective(self):
        ClaimFeedback.objects.create(
            user=self.user,
            claim=self.completed_claim,
            feedback_type=FeedbackType.HELPFUL,
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                ClaimFeedback.objects.create(
                    user=self.user,
                    claim=self.completed_claim,
                    feedback_type=FeedbackType.NOT_HELPFUL,
                )

    def test_feedback_submit_rate_limit_enforced_per_user(self):
        # First request creates (201), next 19 update (200) -> 20 allowed requests/hour/user
        r1 = self._post_feedback(str(self.completed_claim.id), "HELPFUL", self.headers)
        self.assertEqual(r1.status_code, 201)
        for i in range(19):
            fb_type = "NOT_HELPFUL" if i % 2 == 0 else "HELPFUL"
            resp = self._post_feedback(str(self.completed_claim.id), fb_type, self.headers)
            self.assertEqual(resp.status_code, 200, msg=f"Request {i + 2} should succeed")

        # 21st request for self.user is throttled with 429
        r_limited = self._post_feedback(str(self.completed_claim.id), "HELPFUL", self.headers)
        self.assertEqual(r_limited.status_code, 429)

        # Other user is unaffected (user-scoped throttle key)
        r_other = self._post_feedback(str(self.other_completed_claim.id), "HELPFUL", self.other_headers)
        self.assertEqual(r_other.status_code, 201)

        # GET /feedback is NOT throttled by the submission throttle
        r_get = self.client.get("/api/v1/feedback", **self.headers)
        self.assertEqual(r_get.status_code, 200)

    def test_unrelated_integrity_error_propagates(self):
        payload = FeedbackCreateIn(
            claim_id=self.completed_claim.id,
            feedback_type=FeedbackType.HELPFUL,
        )
        with patch.object(
            ClaimFeedback.objects,
            "update_or_create",
            side_effect=IntegrityError("unrelated constraint failure"),
        ):
            with self.assertRaisesMessage(IntegrityError, "unrelated constraint failure"):
                submit_claim_feedback(user=self.user, payload=payload)

    def test_race_integrity_error_recovers_when_expected_record_exists(self):
        existing = ClaimFeedback.objects.create(
            user=self.user,
            claim=self.completed_claim,
            feedback_type=FeedbackType.HELPFUL,
        )
        payload = FeedbackCreateIn(
            claim_id=self.completed_claim.id,
            feedback_type=FeedbackType.NOT_HELPFUL,
        )
        with patch.object(
            ClaimFeedback.objects,
            "update_or_create",
            side_effect=IntegrityError("duplicate key value violates unique constraint"),
        ):
            feedback, created = submit_claim_feedback(user=self.user, payload=payload)

        self.assertFalse(created)
        self.assertEqual(feedback.id, existing.id)
        self.assertEqual(feedback.feedback_type, FeedbackType.NOT_HELPFUL)
        self.assertEqual(
            ClaimFeedback.objects.filter(user=self.user, claim=self.completed_claim).count(),
            1,
        )


class ClaimFeedbackSubmittedAtMigrationTests(TransactionTestCase):
    migrate_from = [("claims", "0007_claim_is_deleted")]
    migrate_to = [("claims", "0008_claimfeedback_submitted_at")]

    def test_migration_backfills_existing_feedback_rows(self):
        executor = MigrationExecutor(connection)
        executor.migrate(self.migrate_from)
        old_apps = executor.loader.project_state(self.migrate_from).apps

        UserModel = old_apps.get_model("authentication", "User")
        ClaimModel = old_apps.get_model("claims", "Claim")
        FeedbackModel = old_apps.get_model("claims", "ClaimFeedback")

        user = UserModel.objects.create(
            email="miguser@example.com",
            full_name="Migration User",
            password="hashed-password",
        )
        claim = ClaimModel.objects.create(
            user=user,
            text="Claim existing before submitted_at migration.",
            status="COMPLETED",
        )
        fb = FeedbackModel.objects.create(
            user=user,
            claim=claim,
            feedback_type="HELPFUL",
        )
        fb_id = fb.id

        # Apply forward migration 0008
        executor = MigrationExecutor(connection)
        executor.migrate(self.migrate_to)
        new_apps = executor.loader.project_state(self.migrate_to).apps
        NewFeedbackModel = new_apps.get_model("claims", "ClaimFeedback")

        migrated_fb = NewFeedbackModel.objects.get(id=fb_id)
        self.assertEqual(migrated_fb.feedback_type, "HELPFUL")
        self.assertIsNotNone(migrated_fb.submitted_at)
