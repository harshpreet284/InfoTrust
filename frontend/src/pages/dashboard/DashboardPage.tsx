import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Gauge,
  History,
  Loader2,
  TrendingUp
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '../../components/ui/Card';
import { NoClaimsEmptyState } from '../../components/ui/EmptyStatePresets';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { VerdictBadge } from '../../features/analysis/VerdictBadge';
import { CredibilityTrendChart } from '../../features/dashboard/CredibilityTrendChart';
import { normalizeApiError } from '../../lib/errors';
import type { NormalizedApiError } from '../../lib/errors';
import { getClaimDetailPath, ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';
import type { ClaimStatus } from '../../services/claims.service';
import { dashboardService } from '../../services/dashboard.service';
import type {
  DashboardActivityItem,
  DashboardRecentClaim,
  DashboardSummaryData,
  DashboardTrendPoint
} from '../../services/dashboard.service';

const ACTIVITY_LIMIT = 10;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const LINKABLE_ACTIVITY_ACTIONS = new Set(['CLAIM_SUBMITTED', 'CLAIM_UPDATED']);

const ACTIVITY_LABELS: Record<string, string> = {
  CLAIM_SUBMITTED: 'Claim submitted',
  CLAIM_UPDATED: 'Claim updated',
  CLAIM_DELETED: 'Claim deleted'
};

const STATUS_BADGE_CLASSES: Record<ClaimStatus, string> = {
  PENDING: 'bg-status-pending-bg text-status-pending-foreground border-status-pending-border',
  PROCESSING:
    'bg-status-processing-bg text-status-processing-foreground border-status-processing-border',
  COMPLETED:
    'bg-status-completed-bg text-status-completed-foreground border-status-completed-border',
  FAILED: 'bg-status-failed-bg text-status-failed-foreground border-status-failed-border'
};

const STATUS_LABELS: Record<ClaimStatus, string> = {
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  COMPLETED: 'Completed',
  FAILED: 'Failed'
};

const PRIMARY_LINK_CLASSES = cn(
  'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-transparent bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs',
  'transition-colors hover:bg-primary-700',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
);

const SECONDARY_LINK_CLASSES = cn(
  'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground shadow-xs',
  'transition-colors hover:bg-surface',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
);

const DETAIL_LINK_CLASSES = cn(
  'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground shadow-xs',
  'transition-colors hover:bg-surface',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
);

function formatTimestamp(isoValue: string | null | undefined): string {
  if (!isoValue) return 'Unavailable';
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return 'Unavailable';

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(parsed);
}

function formatScore(score: number | null | undefined): string {
  if (typeof score !== 'number' || !Number.isFinite(score)) {
    return 'Unavailable';
  }
  return `${score.toFixed(1)} / 100`;
}

function formatActivityLabel(action: string): string {
  if (ACTIVITY_LABELS[action]) {
    return ACTIVITY_LABELS[action];
  }
  const normalized = action.trim().replace(/_/g, ' ').toLowerCase();
  if (!normalized) return 'Recorded activity';
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function getLinkableClaimId(item: DashboardActivityItem): string | null {
  if (!LINKABLE_ACTIVITY_ACTIONS.has(item.type)) return null;
  if (typeof item.target !== 'string') return null;
  const trimmed = item.target.trim();
  if (!UUID_REGEX.test(trimmed)) return null;
  return trimmed;
}

function SummarySkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard summary..." className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <Card key={index}>
            <CardContent className="p-4 space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-7 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function RecentClaimsSkeleton() {
  return (
    <div role="status" aria-label="Loading recent analyses..." className="space-y-3">
      {[0, 1, 2].map((index) => (
        <div key={index} className="rounded-lg border border-border bg-background p-4 space-y-2.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-6 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon,
  isUnavailable = false
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  isUnavailable?: boolean;
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground break-words">
            {label}
          </p>
          <p
            className={
              isUnavailable
                ? 'text-base font-semibold text-foreground/75'
                : 'text-2xl font-bold leading-none tracking-tight text-foreground tabular-nums'
            }
          >
            {value}
          </p>
        </div>
        <div
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-secondary"
        >
          {icon}
        </div>
      </CardContent>
    </Card>
  );
}

function RecentClaimRow({ claim }: { claim: DashboardRecentClaim }) {
  const statusClasses =
    STATUS_BADGE_CLASSES[claim.analysis_status] ?? 'bg-surface text-foreground border-border';
  const statusLabel = STATUS_LABELS[claim.analysis_status] ?? claim.analysis_status;
  const hasScore =
    typeof claim.credibility_score === 'number' && Number.isFinite(claim.credibility_score);

  return (
    <li className="rounded-lg border border-border bg-background p-4 min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2.5">
          <p className="line-clamp-2 break-words text-sm font-medium leading-relaxed text-foreground">
            {claim.claim_text}
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
            <Badge className={statusClasses}>{statusLabel}</Badge>
            <VerdictBadge verdict={claim.verdict} />
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className="text-foreground/75">Score:</span>
              <span
                className={
                  hasScore
                    ? 'font-semibold text-foreground tabular-nums'
                    : 'font-medium text-foreground/75'
                }
              >
                {formatScore(claim.credibility_score)}
              </span>
            </span>
          </div>

          <p className="flex items-center gap-1.5 text-xs text-foreground/75">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Submitted {formatTimestamp(claim.created_at)}</span>
          </p>
        </div>

        <Link to={getClaimDetailPath(claim.claim_id)} className={cn(DETAIL_LINK_CLASSES, 'self-start')}>
          <span>View analysis</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </li>
  );
}

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummaryData | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<NormalizedApiError | null>(null);

  const [trends, setTrends] = useState<DashboardTrendPoint[] | null>(null);
  const [trendsLoading, setTrendsLoading] = useState(true);
  const [trendsError, setTrendsError] = useState<NormalizedApiError | null>(null);

  const [activity, setActivity] = useState<DashboardActivityItem[] | null>(null);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState<NormalizedApiError | null>(null);

  const isMountedRef = useRef(true);
  const summaryReqIdRef = useRef(0);
  const trendsReqIdRef = useRef(0);
  const activityReqIdRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadSummary = useCallback(async () => {
    const reqId = summaryReqIdRef.current + 1;
    summaryReqIdRef.current = reqId;
    const isStale = () => !isMountedRef.current || summaryReqIdRef.current !== reqId;

    setSummaryLoading(true);
    setSummaryError(null);

    try {
      const response = await dashboardService.getDashboardSummary();
      if (isStale()) return;
      setSummary(response.data);
      setSummaryError(null);
    } catch (err) {
      if (isStale()) return;
      const normalized = normalizeApiError(err);
      setSummary(null);
      if (normalized.kind !== 'unauthorized') {
        setSummaryError(normalized);
      }
    } finally {
      if (!isStale()) {
        setSummaryLoading(false);
      }
    }
  }, []);

  const loadTrends = useCallback(async () => {
    const reqId = trendsReqIdRef.current + 1;
    trendsReqIdRef.current = reqId;
    const isStale = () => !isMountedRef.current || trendsReqIdRef.current !== reqId;

    setTrendsLoading(true);
    setTrendsError(null);

    try {
      const response = await dashboardService.getDashboardTrends();
      if (isStale()) return;
      setTrends(response.data);
      setTrendsError(null);
    } catch (err) {
      if (isStale()) return;
      const normalized = normalizeApiError(err);
      setTrends(null);
      if (normalized.kind !== 'unauthorized') {
        setTrendsError(normalized);
      }
    } finally {
      if (!isStale()) {
        setTrendsLoading(false);
      }
    }
  }, []);

  const loadActivity = useCallback(async () => {
    const reqId = activityReqIdRef.current + 1;
    activityReqIdRef.current = reqId;
    const isStale = () => !isMountedRef.current || activityReqIdRef.current !== reqId;

    setActivityLoading(true);
    setActivityError(null);

    try {
      const response = await dashboardService.getDashboardActivity({ limit: ACTIVITY_LIMIT });
      if (isStale()) return;
      setActivity(response.data);
      setActivityError(null);
    } catch (err) {
      if (isStale()) return;
      const normalized = normalizeApiError(err);
      setActivity(null);
      if (normalized.kind !== 'unauthorized') {
        setActivityError(normalized);
      }
    } finally {
      if (!isStale()) {
        setActivityLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    // Trigger all three requests independently so fast responses render immediately
    void loadSummary();
    void loadTrends();
    void loadActivity();
  }, [loadSummary, loadTrends, loadActivity]);

  const hasValidAvg =
    summary !== null &&
    typeof summary.average_credibility_score === 'number' &&
    Number.isFinite(summary.average_credibility_score);

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Dashboard
          </h1>
          <p className="text-sm text-foreground/75">
            Overview of your submitted claims, completed analyses, and recent activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={ROUTES.SUBMIT_CLAIM} className={PRIMARY_LINK_CLASSES}>
            <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Submit claim</span>
          </Link>
          <Link to={ROUTES.HISTORY} className={SECONDARY_LINK_CLASSES}>
            <History className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Claim history</span>
          </Link>
        </div>
      </div>

      {/* Overview Statistics */}
      <section aria-labelledby="dashboard-overview-heading" className="space-y-3">
        <h2 id="dashboard-overview-heading" className="text-base font-semibold text-foreground">
          Overview statistics
        </h2>

        {summaryLoading && <SummarySkeleton />}

        {!summaryLoading && summaryError && (
          <ErrorState
            variant="card"
            kind={summaryError.kind}
            title="Could not load dashboard summary"
            message={summaryError.message}
            onRetry={summaryError.isRetryable ? () => void loadSummary() : undefined}
          />
        )}

        {!summaryLoading && !summaryError && summary && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard
              label="Total claims"
              value={summary.total_claims}
              icon={<FileText className="h-4 w-4" />}
            />
            <KpiCard
              label="Completed analyses"
              value={summary.completed_analyses}
              icon={<CheckCircle2 className="h-4 w-4" />}
            />
            <KpiCard
              label="Processing analyses"
              value={summary.processing_analyses}
              icon={<Loader2 className="h-4 w-4" />}
            />
            <KpiCard
              label="Pending analyses"
              value={summary.pending_analyses}
              icon={<Clock className="h-4 w-4" />}
            />
            <KpiCard
              label="Failed analyses"
              value={summary.failed_analyses}
              icon={<AlertTriangle className="h-4 w-4" />}
            />
            <KpiCard
              label="Average credibility score"
              value={hasValidAvg ? formatScore(summary.average_credibility_score) : 'Unavailable'}
              isUnavailable={!hasValidAvg}
              icon={<Gauge className="h-4 w-4" />}
            />
          </div>
        )}
      </section>

      {/* Trends & Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Credibility Trends */}
        <Card className="lg:col-span-2 min-w-0">
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
              <CardTitle className="text-base">Credibility score trends</CardTitle>
            </div>
            <CardDescription>
              Daily average scores across your completed analyses (UTC). Not score-revision history.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {trendsLoading && (
              <div role="status" aria-label="Loading credibility score trends..." className="space-y-3">
                <Skeleton className="h-48 w-full rounded-lg" />
              </div>
            )}

            {!trendsLoading && trendsError && (
              <ErrorState
                variant="inline"
                kind={trendsError.kind}
                title="Could not load trend data"
                message={trendsError.message}
                onRetry={trendsError.isRetryable ? () => void loadTrends() : undefined}
              />
            )}

            {!trendsLoading && !trendsError && trends && (
              <CredibilityTrendChart points={trends} />
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="min-w-0">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
              <CardTitle className="text-base">Recent activity</CardTitle>
            </div>
            <CardDescription>Latest recorded claim events on your account.</CardDescription>
          </CardHeader>
          <CardContent>
            {activityLoading && (
              <div role="status" aria-label="Loading recent activity..." className="space-y-3">
                {[0, 1, 2, 3].map((index) => (
                  <div key={index} className="space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                ))}
              </div>
            )}

            {!activityLoading && activityError && (
              <ErrorState
                variant="inline"
                kind={activityError.kind}
                title="Could not load recent activity"
                message={activityError.message}
                onRetry={activityError.isRetryable ? () => void loadActivity() : undefined}
              />
            )}

            {!activityLoading && !activityError && activity && (
              activity.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-background px-4 py-8 text-center">
                  <p className="text-sm font-medium text-foreground">No recent activity</p>
                  <p className="mt-1 text-xs text-foreground/75">
                    Your recorded claim actions will appear here.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3" aria-label="Recent account activity">
                  {activity.map((item, index) => {
                    const linkableClaimId = getLinkableClaimId(item);

                    return (
                      <li
                        key={`${item.type}-${item.target ?? 'none'}-${item.timestamp}-${index}`}
                        className="rounded-lg border border-border bg-background p-3 min-w-0 space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-medium text-foreground break-words">
                            {formatActivityLabel(item.type)}
                          </span>
                          {linkableClaimId && (
                            <Link
                              to={getClaimDetailPath(linkableClaimId)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap"
                            >
                              <span>View claim</span>
                              <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                        <p className="text-xs text-foreground/75">
                          {formatTimestamp(item.timestamp)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Analyses */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="text-base">Recent analyses</CardTitle>
              <CardDescription>Your five most recently submitted claims.</CardDescription>
            </div>
            <Link
              to={ROUTES.HISTORY}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap"
            >
              <span>View all claims</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {summaryLoading && <RecentClaimsSkeleton />}

          {!summaryLoading && summaryError && (
            <ErrorState
              variant="inline"
              kind={summaryError.kind}
              title="Could not load recent analyses"
              message={summaryError.message}
              onRetry={summaryError.isRetryable ? () => void loadSummary() : undefined}
            />
          )}

          {!summaryLoading && !summaryError && summary && (
            summary.recent_claims.length === 0 ? (
              <NoClaimsEmptyState />
            ) : (
              <ul className="space-y-3" aria-label="Recent claims">
                {summary.recent_claims.map((claim) => (
                  <RecentClaimRow key={claim.claim_id} claim={claim} />
                ))}
              </ul>
            )
          )}
        </CardContent>
      </Card>
    </div>
  );
}
