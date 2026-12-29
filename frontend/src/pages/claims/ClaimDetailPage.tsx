import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, FilePlus2, RefreshCw } from 'lucide-react';
import { AnalysisFailureState } from '../../components/ui/AnalysisFailureState';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { PageLoader } from '../../components/ui/PageLoader';
import { ProcessingState } from '../../components/ui/ProcessingState';
import { CredibilityScoreDisplay } from '../../features/analysis/CredibilityScoreDisplay';
import { normalizeApiError } from '../../lib/errors';
import type { NormalizedApiError } from '../../lib/errors';
import { ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';
import { analysisService } from '../../services/analysis.service';
import type {
  AnalysisStatusData,
  AnalysisSummaryData
} from '../../services/analysis.service';
import { claimsService } from '../../services/claims.service';
import type { ClaimDetailData, ClaimStatus } from '../../services/claims.service';

const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  COMPLETED: 'Completed',
  FAILED: 'Failed'
};

const SECONDARY_LINK_CLASSES = cn(
  'inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground shadow-xs',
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

export function ClaimDetailPage() {
  const { claimId } = useParams<{ claimId: string }>();
  const trimmedClaimId = claimId?.trim() ?? '';

  const [claim, setClaim] = useState<ClaimDetailData | null>(null);
  const [analysisStatus, setAnalysisStatus] = useState<AnalysisStatusData | null>(null);
  const [summary, setSummary] = useState<AnalysisSummaryData | null>(null);
  const [pageError, setPageError] = useState<NormalizedApiError | null>(null);
  const [summaryError, setSummaryError] = useState<NormalizedApiError | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const activeRequestIdRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadClaimAndAnalysis = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const requestId = activeRequestIdRef.current + 1;
      activeRequestIdRef.current = requestId;

      const isStale = () => !isMountedRef.current || activeRequestIdRef.current !== requestId;

      if (!trimmedClaimId) {
        if (!isStale()) {
          setClaim(null);
          setAnalysisStatus(null);
          setSummary(null);
          setSummaryError(null);
          setPageError({
            kind: 'not_found',
            status: 404,
            code: 'NOT_FOUND',
            message: 'No claim identifier was provided.',
            isRetryable: false
          });
          setIsLoading(false);
          setIsRefreshing(false);
        }
        return;
      }

      if (mode === 'initial') {
        setIsLoading(true);
        setPageError(null);
        setSummaryError(null);
        setClaim(null);
        setAnalysisStatus(null);
        setSummary(null);
      } else {
        setIsRefreshing(true);
        setSummaryError(null);
      }

      try {
        const [claimResponse, statusResponse] = await Promise.all([
          claimsService.getClaimDetail(trimmedClaimId),
          analysisService.getAnalysisStatus(trimmedClaimId)
        ]);

        if (isStale()) return;

        const nextClaim = claimResponse.data;
        const nextStatus = statusResponse.data;

        setClaim(nextClaim);
        setAnalysisStatus(nextStatus);
        setPageError(null);

        // Fetch summary strictly when backend status is COMPLETED
        if (nextStatus.status === 'COMPLETED') {
          try {
            const summaryResponse = await analysisService.getAnalysisSummary(trimmedClaimId);
            if (isStale()) return;
            setSummary(summaryResponse.data);
            setSummaryError(null);
          } catch (err) {
            if (isStale()) return;
            const normalizedSummaryError = normalizeApiError(err);
            setSummary(null);
            if (normalizedSummaryError.kind === 'unauthorized') {
              return;
            }
            setSummaryError(normalizedSummaryError);
          }
        } else {
          setSummary(null);
          setSummaryError(null);
        }
      } catch (err) {
        if (isStale()) return;
        const normalized = normalizeApiError(err);
        if (normalized.kind === 'unauthorized') {
          // Handled centrally by Axios refresh interceptor and AuthProvider redirect
          return;
        }
        setClaim(null);
        setAnalysisStatus(null);
        setSummary(null);
        setSummaryError(null);
        setPageError(normalized);
      } finally {
        if (!isStale()) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [trimmedClaimId]
  );

  useEffect(() => {
    void loadClaimAndAnalysis('initial');
  }, [loadClaimAndAnalysis]);

  const handleManualRefresh = () => {
    void loadClaimAndAnalysis('refresh');
  };

  const handleRetry = () => {
    void loadClaimAndAnalysis('initial');
  };

  const isInProgress =
    analysisStatus?.status === 'PENDING' || analysisStatus?.status === 'PROCESSING';

  return (
    <div className="space-y-6">
      {/* Top navigation strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={ROUTES.HISTORY} className={SECONDARY_LINK_CLASSES}>
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          Back to claim history
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {isInProgress && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              isLoading={isRefreshing}
              loadingText="Refreshing..."
              leftIcon={<RefreshCw className="h-4 w-4" />}
              className="h-9"
            >
              Refresh status
            </Button>
          )}
          <Link to={ROUTES.SUBMIT_CLAIM} className={SECONDARY_LINK_CLASSES}>
            <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Submit another claim
          </Link>
        </div>
      </div>

      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Analysis Results
        </h1>
        {trimmedClaimId && (
          <p className="mt-1.5 font-mono text-xs text-foreground/75 break-all">
            Claim ID: {trimmedClaimId}
          </p>
        )}
      </div>

      {/* Loading state */}
      {isLoading && <PageLoader variant="section" label="Loading analysis results..." showLabel />}

      {/* Fatal GET error state */}
      {!isLoading && pageError && (
        <ErrorState
          variant="page"
          kind={pageError.kind}
          message={pageError.message}
          onRetry={pageError.isRetryable ? handleRetry : undefined}
          action={
            <Link to={ROUTES.HISTORY} className={SECONDARY_LINK_CLASSES}>
              Return to claim history
            </Link>
          }
        />
      )}

      {/* Loaded content */}
      {!isLoading && !pageError && claim && analysisStatus && (
        <div className="space-y-6">
          {/* Submitted claim card */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">Submitted claim</CardTitle>
                <Badge variant="muted">{CLAIM_STATUS_LABELS[claim.status] ?? claim.status}</Badge>
              </div>
              <CardDescription className="flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Submitted {formatTimestamp(claim.created_at)}</span>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground sm:text-base">
                {claim.claim_text}
              </p>
            </CardContent>
          </Card>

          {/* Analysis lifecycle state section */}
          {(analysisStatus.status === 'PENDING' || analysisStatus.status === 'PROCESSING') && (
            <ProcessingState status={analysisStatus.status} />
          )}

          {analysisStatus.status === 'FAILED' && (
            <AnalysisFailureState
              errorMessage={analysisStatus.error_message}
              errorCode={analysisStatus.error_code}
              retryable={analysisStatus.retryable}
            />
          )}

          {analysisStatus.status === 'COMPLETED' && summaryError && (
            <ErrorState
              variant="card"
              kind={summaryError.kind}
              title="Analysis summary unavailable"
              message={summaryError.message}
              onRetry={summaryError.isRetryable ? handleManualRefresh : undefined}
              action={
                <Link to={ROUTES.HISTORY} className={SECONDARY_LINK_CLASSES}>
                  Return to claim history
                </Link>
              }
            />
          )}

          {analysisStatus.status === 'COMPLETED' && !summaryError && summary && (
            <CredibilityScoreDisplay summary={summary} />
          )}
        </div>
      )}
    </div>
  );
}
