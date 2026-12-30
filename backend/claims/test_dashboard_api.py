"""
Dashboard API Tests (DASHBOARD-001, DASHBOARD-002, DASHBOARD-003).
Covers authentication, authorization, strict user isolation, soft-deleted exclusion,
database aggregations, UTC daily trends, and recorded AuditLog activity events.
"""

import json
from datetime import datetime, timedelta, timezone as dt_timezone

from django.core.cache import cache
from django.test import Client, TestCase

from analysis.models import Analysis, Verdict
from audit.models import AuditLog
from authentication.models import User
from claims.models import Claim, ClaimStatus


class DashboardApiTests(TestCase):
    def setUp(self):
        # Reset shared login-throttle state between tests.
    # The test client uses the same IP for every login.
        cache.clear()
        self.client = Client()

        self.user = User.objects.create_user(
            email="dashuser@example.com",
            password="password123",
            full_name="Dash User",
        )
        self.other_user = User.objects.create_user(
            email="dashother@example.com",
            password="password123",
            full_name="Other User",
        )
        self.admin = User.objects.create_user(
            email="dashadmin@example.com",
            password="password123",
            full_name="Dash Admin",
            role="ADMIN",
        )

        self.headers = self._login_headers("dashuser@example.com", "password123")
        self.other_headers = self._login_headers("dashother@example.com", "password123")
        self.admin_headers = self._login_headers("dashadmin@example.com", "password123")

    def _login_headers(self, email: str, password: str) -> dict[str, str]:
        resp = self.client.post(
            "/api/v1/auth/login",
            data=json.dumps({"email": email, "password": password}),
            content_type="application/json",
        )
        self.assertEqual(resp.status_code, 200)
        token = resp.json()["data"]["access_token"]
        return {"HTTP_AUTHORIZATION": f"Bearer {token}"}

    def _create_claim(
        self,
        user: User,
        text: str,
        status: str = ClaimStatus.PENDING,
        is_deleted: bool = False,
        submitted_at: datetime | None = None,
    ) -> Claim:
        claim = Claim.objects.create(
            user=user,
            text=text,
            status=status,
            is_deleted=is_deleted,
        )
        if submitted_at is not None:
            Claim.objects.filter(pk=claim.pk).update(submitted_at=submitted_at)
            claim.refresh_from_db()
        return claim

    def _create_analysis(
        self,
        claim: Claim,
        score: float | None,
        verdict: str | None = Verdict.CREDIBLE,
        timestamp: datetime | None = None,
    ) -> Analysis:
        analysis = Analysis.objects.create(
            claim=claim,
            credibility_score=score,
            verdict=verdict,
        )
        if timestamp is not None:
            Analysis.objects.filter(pk=analysis.pk).update(analysis_timestamp=timestamp)
            analysis.refresh_from_db()
        return analysis

    # ------------------------------------------------------------------
    # Authentication & Authorization
    # ------------------------------------------------------------------
    def test_dashboard_endpoints_require_authentication(self):
        for path in (
            "/api/v1/dashboard",
            "/api/v1/dashboard/trends",
            "/api/v1/dashboard/activity",
        ):
            resp = self.client.get(path)
            self.assertEqual(resp.status_code, 401, msg=f"Expected 401 for {path}")
            self.assertEqual(resp.json()["error_code"], "AUTHENTICATION_ERROR")

    def test_dashboard_endpoints_reject_unauthorized_role(self):
        unauth_role_user = User.objects.create_user(
            email="guestrole@example.com",
            password="password123",
            full_name="Guest Role",
        )
        User.objects.filter(pk=unauth_role_user.pk).update(role="UNKNOWN")
        headers = self._login_headers("guestrole@example.com", "password123")

        for path in (
            "/api/v1/dashboard",
            "/api/v1/dashboard/trends",
            "/api/v1/dashboard/activity",
        ):
            resp = self.client.get(path, **headers)
            self.assertEqual(resp.status_code, 403, msg=f"Expected 403 for {path}")

    def test_admin_sees_only_own_dashboard_data(self):
        user_claim = self._create_claim(
            self.user,
            "A regular user claim text that is long enough.",
            status=ClaimStatus.COMPLETED,
        )
        self._create_analysis(user_claim, score=90.0, verdict=Verdict.CREDIBLE)
        AuditLog.objects.create(
            user=self.user,
            action="CLAIM_SUBMITTED",
            target=str(user_claim.id),
        )

        admin_claim = self._create_claim(
            self.admin,
            "An admin-owned claim text that is long enough.",
            status=ClaimStatus.COMPLETED,
        )
        self._create_analysis(admin_claim, score=40.0, verdict=Verdict.MISINFORMATION)
        AuditLog.objects.create(
            user=self.admin,
            action="CLAIM_SUBMITTED",
            target=str(admin_claim.id),
        )

        summary = self.client.get("/api/v1/dashboard", **self.admin_headers).json()["data"]
        self.assertEqual(summary["total_claims"], 1)
        self.assertEqual(summary["average_credibility_score"], 40.0)
        self.assertEqual(summary["recent_claims"][0]["claim_id"], str(admin_claim.id))

        trends = self.client.get("/api/v1/dashboard/trends", **self.admin_headers).json()["data"]
        self.assertEqual(len(trends), 1)
        self.assertEqual(trends[0]["average_score"], 40.0)
        self.assertEqual(trends[0]["count"], 1)

        activity = self.client.get("/api/v1/dashboard/activity", **self.admin_headers).json()["data"]
        self.assertEqual(len(activity), 1)
        self.assertEqual(activity[0]["target"], str(admin_claim.id))

    # ------------------------------------------------------------------
    # GET /api/v1/dashboard
    # ------------------------------------------------------------------
    def test_dashboard_summary_empty_user(self):
        resp = self.client.get("/api/v1/dashboard", **self.headers)
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertTrue(body["success"])
        data = body["data"]
        self.assertEqual(data["total_claims"], 0)
        self.assertEqual(data["completed_analyses"], 0)
        self.assertEqual(data["processing_analyses"], 0)
        self.assertEqual(data["pending_analyses"], 0)
        self.assertEqual(data["failed_analyses"], 0)
        self.assertIsNone(data["average_credibility_score"])
        self.assertEqual(data["recent_claims"], [])

    def test_dashboard_summary_counts_average_isolation_and_recent_claims(self):
        base_time = datetime(2026, 6, 10, 12, 0, tzinfo=dt_timezone.utc)

        # Eligible completed claims for self.user (average of 80.0, 50.0, 33.4 -> 54.5)
        c1 = self._create_claim(
            self.user, "Completed claim one with valid score.",
            status=ClaimStatus.COMPLETED, submitted_at=base_time + timedelta(minutes=1),
        )
        self._create_analysis(c1, score=80.0, verdict=Verdict.CREDIBLE)

        c2 = self._create_claim(
            self.user, "Completed claim two with valid score.",
            status=ClaimStatus.COMPLETED, submitted_at=base_time + timedelta(minutes=2),
        )
        self._create_analysis(c2, score=50.0, verdict=Verdict.UNCERTAIN)

        c3 = self._create_claim(
            self.user, "Completed claim three with valid score.",
            status=ClaimStatus.COMPLETED, submitted_at=base_time + timedelta(minutes=3),
        )
        self._create_analysis(c3, score=33.4, verdict=Verdict.MISINFORMATION)

        # Completed claim with null score (excluded from average)
        c4 = self._create_claim(
            self.user, "Completed claim four with null score.",
            status=ClaimStatus.COMPLETED, submitted_at=base_time + timedelta(minutes=4),
        )
        self._create_analysis(c4, score=None, verdict=Verdict.UNCERTAIN)

        # Other lifecycle statuses
        c5 = self._create_claim(
            self.user, "Pending claim text for dashboard summary.",
            status=ClaimStatus.PENDING, submitted_at=base_time + timedelta(minutes=5),
        )
        c6 = self._create_claim(
            self.user, "Processing claim text for dashboard summary.",
            status=ClaimStatus.PROCESSING, submitted_at=base_time + timedelta(minutes=6),
        )
        c7 = self._create_claim(
            self.user, "Failed claim text for dashboard summary.",
            status=ClaimStatus.FAILED, submitted_at=base_time + timedelta(minutes=7),
        )

        # Soft-deleted completed claim (must be excluded everywhere)
        deleted_claim = self._create_claim(
            self.user, "Deleted claim should never be counted.",
            status=ClaimStatus.COMPLETED, is_deleted=True, submitted_at=base_time + timedelta(minutes=8),
        )
        self._create_analysis(deleted_claim, score=100.0, verdict=Verdict.CREDIBLE)

        # Other user's claim (must be excluded everywhere)
        other_claim = self._create_claim(
            self.other_user, "Other user claim should never be counted.",
            status=ClaimStatus.COMPLETED, submitted_at=base_time + timedelta(minutes=9),
        )
        self._create_analysis(other_claim, score=10.0, verdict=Verdict.MISINFORMATION)

        resp = self.client.get("/api/v1/dashboard", **self.headers)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()["data"]

        self.assertEqual(data["total_claims"], 7)
        self.assertEqual(data["completed_analyses"], 4)
        self.assertEqual(data["pending_analyses"], 1)
        self.assertEqual(data["processing_analyses"], 1)
        self.assertEqual(data["failed_analyses"], 1)
        self.assertEqual(data["average_credibility_score"], 54.5)

        recent = data["recent_claims"]
        self.assertEqual(len(recent), 5)
        self.assertEqual(
            [item["claim_id"] for item in recent],
            [str(c7.id), str(c6.id), str(c5.id), str(c4.id), str(c3.id)],
        )
        # Verify null verdict/score preserved on non-completed claim
        self.assertEqual(recent[0]["analysis_status"], "FAILED")
        self.assertIsNone(recent[0]["verdict"])
        self.assertIsNone(recent[0]["credibility_score"])
        # Verify completed claim with null score preserves verdict + null score
        self.assertEqual(recent[3]["verdict"], "UNCERTAIN")
        self.assertIsNone(recent[3]["credibility_score"])

    # ------------------------------------------------------------------
    # GET /api/v1/dashboard/trends
    # ------------------------------------------------------------------
    def test_dashboard_trends_empty_returns_empty_list(self):
        resp = self.client.get("/api/v1/dashboard/trends", **self.headers)
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["data"], [])

    def test_dashboard_trends_daily_utc_aggregation_and_exclusions(self):
        today = datetime.now(dt_timezone.utc).date()
        day1 = today - timedelta(days=5)
        day2 = today - timedelta(days=2)
        day_old = today - timedelta(days=45)

        # Two claims on day1 (scores 80.0 and 60.0 -> avg 70.0, count 2)
        c1 = self._create_claim(self.user, "Trend claim day one first.", status=ClaimStatus.COMPLETED)
        self._create_analysis(c1, score=80.0, timestamp=datetime(day1.year, day1.month, day1.day, 1, 0, tzinfo=dt_timezone.utc))

        c2 = self._create_claim(self.user, "Trend claim day one second.", status=ClaimStatus.COMPLETED)
        self._create_analysis(c2, score=60.0, timestamp=datetime(day1.year, day1.month, day1.day, 23, 59, tzinfo=dt_timezone.utc))

        # Null score on day1 (excluded)
        c_null = self._create_claim(self.user, "Trend claim day one null score.", status=ClaimStatus.COMPLETED)
        self._create_analysis(c_null, score=None, timestamp=datetime(day1.year, day1.month, day1.day, 12, 0, tzinfo=dt_timezone.utc))

        # One claim on day2 (score 45.6 -> avg 45.6, count 1)
        c3 = self._create_claim(self.user, "Trend claim day two valid.", status=ClaimStatus.COMPLETED)
        self._create_analysis(c3, score=45.6, timestamp=datetime(day2.year, day2.month, day2.day, 10, 0, tzinfo=dt_timezone.utc))

        # Outside default 30-day window
        c_old = self._create_claim(self.user, "Old claim outside default window.", status=ClaimStatus.COMPLETED)
        self._create_analysis(c_old, score=99.0, timestamp=datetime(day_old.year, day_old.month, day_old.day, 10, 0, tzinfo=dt_timezone.utc))

        # Non-completed claim with analysis row (excluded)
        c_failed = self._create_claim(self.user, "Failed claim with analysis excluded.", status=ClaimStatus.FAILED)
        self._create_analysis(c_failed, score=10.0, timestamp=datetime(day2.year, day2.month, day2.day, 12, 0, tzinfo=dt_timezone.utc))

        # Deleted claim (excluded)
        c_del = self._create_claim(self.user, "Deleted claim excluded from trends.", status=ClaimStatus.COMPLETED, is_deleted=True)
        self._create_analysis(c_del, score=15.0, timestamp=datetime(day2.year, day2.month, day2.day, 14, 0, tzinfo=dt_timezone.utc))

        # Other user's claim (excluded)
        c_other = self._create_claim(self.other_user, "Other user claim excluded from trends.", status=ClaimStatus.COMPLETED)
        self._create_analysis(c_other, score=20.0, timestamp=datetime(day2.year, day2.month, day2.day, 16, 0, tzinfo=dt_timezone.utc))

        # Default 30-day window: includes day1 and day2, omits day_old, no zero-filled days
        resp = self.client.get("/api/v1/dashboard/trends", **self.headers)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()["data"]
        self.assertEqual(
            data,
            [
                {"date": day1.isoformat(), "average_score": 70.0, "count": 2},
                {"date": day2.isoformat(), "average_score": 45.6, "count": 1},
            ],
        )

        # Inclusive explicit range including day_old only
        resp_old = self.client.get(
            f"/api/v1/dashboard/trends?date_from={day_old.isoformat()}&date_to={day_old.isoformat()}",
            **self.headers,
        )
        self.assertEqual(resp_old.status_code, 200)
        self.assertEqual(
            resp_old.json()["data"],
            [{"date": day_old.isoformat(), "average_score": 99.0, "count": 1}],
        )

        # Single boundary: date_from only
        resp_from = self.client.get(
            f"/api/v1/dashboard/trends?date_from={day2.isoformat()}",
            **self.headers,
        )
        self.assertEqual(resp_from.status_code, 200)
        self.assertEqual(
            resp_from.json()["data"],
            [{"date": day2.isoformat(), "average_score": 45.6, "count": 1}],
        )

        # Single boundary: date_to only (30 days ending on day1 excludes day2)
        resp_to = self.client.get(
            f"/api/v1/dashboard/trends?date_to={day1.isoformat()}",
            **self.headers,
        )
        self.assertEqual(resp_to.status_code, 200)
        self.assertEqual(
            resp_to.json()["data"],
            [{"date": day1.isoformat(), "average_score": 70.0, "count": 2}],
        )

    def test_dashboard_trends_invalid_date_range_returns_422(self):
        resp = self.client.get(
            "/api/v1/dashboard/trends?date_from=2026-06-20&date_to=2026-06-10",
            **self.headers,
        )
        self.assertEqual(resp.status_code, 422)

    # ------------------------------------------------------------------
    # GET /api/v1/dashboard/activity
    # ------------------------------------------------------------------
    def test_dashboard_activity_empty_returns_empty_list(self):
        resp = self.client.get("/api/v1/dashboard/activity", **self.headers)
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["data"], [])

    def test_dashboard_activity_isolation_ordering_and_limits(self):
        base_time = datetime(2026, 6, 15, 9, 0, tzinfo=dt_timezone.utc)
        actions = ["CLAIM_SUBMITTED", "CLAIM_UPDATED", "CLAIM_DELETED"]

        for idx in range(12):
            entry = AuditLog.objects.create(
                user=self.user,
                action=actions[idx % len(actions)],
                target=f"target-{idx}",
            )
            AuditLog.objects.filter(pk=entry.pk).update(
                timestamp=base_time + timedelta(minutes=idx)
            )

        # Other user's audit event (must be excluded)
        AuditLog.objects.create(
            user=self.other_user,
            action="CLAIM_SUBMITTED",
            target="other-target",
        )

        # Default limit is 10, newest-first
        resp = self.client.get("/api/v1/dashboard/activity", **self.headers)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()["data"]
        self.assertEqual(len(data), 10)
        self.assertEqual(data[0]["target"], "target-11")
        self.assertEqual(data[9]["target"], "target-2")
        self.assertIn(data[0]["type"], actions)
        self.assertIn("timestamp", data[0])

        # Custom limit works
        resp_custom = self.client.get("/api/v1/dashboard/activity?limit=3", **self.headers)
        self.assertEqual(resp_custom.status_code, 200)
        self.assertEqual(len(resp_custom.json()["data"]), 3)

        # Maximum limit 50 works
        resp_max = self.client.get("/api/v1/dashboard/activity?limit=50", **self.headers)
        self.assertEqual(resp_max.status_code, 200)
        self.assertEqual(len(resp_max.json()["data"]), 12)

    def test_dashboard_activity_invalid_limits_return_422(self):
        for bad_limit in (0, -1, 51, "abc"):
            resp = self.client.get(
                f"/api/v1/dashboard/activity?limit={bad_limit}",
                **self.headers,
            )
            self.assertEqual(resp.status_code, 422, msg=f"Expected 422 for limit={bad_limit}")
