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
import {
  ExplainabilityPanel,
  ExplainabilityPanelSkeleton
} from '../../features/analysis/ExplainabilityPanel';
import {
  FactCheckEvidencePanel,
  FactCheckEvidencePanelSkeleton
} from '../../features/analysis/FactCheckEvidencePanel';
import {
  NarrativeActivityPanel,
  NarrativeActivityPanelSkeleton
} from '../../features/analysis/NarrativeActivityPanel';
import { FeedbackPanel } from '../../features/analysis/FeedbackPanel';
import { normalizeApiError } from '../../lib/errors';
import type { NormalizedApiError } from '../../lib/errors';
import { ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';
import { analysisService } from '../../services/analysis.service';
import type {
  AnalysisExplanationData,
  AnalysisStatusData,
  AnalysisSummaryData,
  FactCheckEvidenceData,
  NarrativeActivityData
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
  const [explanation, setExplanation] = useState<AnalysisExplanationData | null>(null);
  const [explanationLoading, setExplanationLoading] = useState(false);
  const [explanationError, setExplanationError] = useState<NormalizedApiError | null>(null);
  const [factCheck, setFactCheck] = useState<FactCheckEvidenceData | null>(null);
  const [factCheckLoading, setFactCheckLoading] = useState(false);
  const [factCheckError, setFactCheckError] = useState<NormalizedApiError | null>(null);
  const [narrative, setNarrative] = useState<NarrativeActivityData | null>(null);
  const [narrativeLoading, setNarrativeLoading] = useState(false);
  const [narrativeError, setNarrativeError] = useState<NormalizedApiError | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const activeRequestIdRef = useRef(0);
  const explanationRequestIdRef = useRef(0);
  const factCheckRequestIdRef = useRef(0);
  const narrativeRequestIdRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const resetSupplementalState = useCallback(() => {
    explanationRequestIdRef.current += 1;
    factCheckRequestIdRef.current += 1;
    narrativeRequestIdRef.current += 1;
    setExplanation(null);
    setExplanationLoading(false);
    setExplanationError(null);
    setFactCheck(null);
    setFactCheckLoading(false);
    setFactCheckError(null);
    setNarrative(null);
    setNarrativeLoading(false);
    setNarrativeError(null);
  }, []);

  const loadExplanationAndFactCheck = useCallback(async (targetClaimId: string, parentRequestId: number) => {
    const expReqId = explanationRequestIdRef.current + 1;
    explanationRequestIdRef.current = expReqId;

    const fcReqId = factCheckRequestIdRef.current + 1;
    factCheckRequestIdRef.current = fcReqId;

    const narReqId = narrativeRequestIdRef.current + 1;
    narrativeRequestIdRef.current = narReqId;

    const isExpStale = () =>
      !isMountedRef.current ||
      activeRequestIdRef.current !== parentRequestId ||
      explanationRequestIdRef.current !== expReqId;

    const isFcStale = () =>
      !isMountedRef.current ||
      activeRequestIdRef.current !== parentRequestId ||
      factCheckRequestIdRef.current !== fcReqId;

    const isNarStale = () =>
      !isMountedRef.current ||
      activeRequestIdRef.current !== parentRequestId ||
      narrativeRequestIdRef.current !== narReqId;

    setExplanationLoading(true);
    setExplanationError(null);
    setFactCheckLoading(true);
    setFactCheckError(null);
    setNarrativeLoading(true);
    setNarrativeError(null);

    const [expResult, fcResult, narResult] = await Promise.allSettled([
      analysisService.getAnalysisExplanation(targetClaimId),
      analysisService.getAnalysisFactCheck(targetClaimId),
      analysisService.getAnalysisNarrative(targetClaimId)
    ]);

    if (!isExpStale()) {
      if (expResult.status === 'fulfilled') {
        setExplanation(expResult.value.data);
        setExplanationError(null);
      } else {
        const normalized = normalizeApiError(expResult.reason);
        setExplanation(null);
        if (normalized.kind !== 'unauthorized') {
          setExplanationError(normalized);
        }
      }
      setExplanationLoading(false);
    }

    if (!isFcStale()) {
      if (fcResult.status === 'fulfilled') {
        setFactCheck(fcResult.value.data);
        setFactCheckError(null);
      } else {
        const normalized = normalizeApiError(fcResult.reason);
        setFactCheck(null);
        if (normalized.kind !== 'unauthorized') {
          setFactCheckError(normalized);
        }
      }
      setFactCheckLoading(false);
    }

    if (!isNarStale()) {
      if (narResult.status === 'fulfilled') {
        setNarrative(narResult.value.data);
        setNarrativeError(null);
      } else {
        const normalized = normalizeApiError(narResult.reason);
        setNarrative(null);
        if (normalized.kind !== 'unauthorized') {
          setNarrativeError(normalized);
        }
      }
      setNarrativeLoading(false);
    }
  }, []);

  const handleRetryExplanation = useCallback(async () => {
    if (!trimmedClaimId) return;
    const parentRequestId = activeRequestIdRef.current;
    const expReqId = explanationRequestIdRef.current + 1;
    explanationRequestIdRef.current = expReqId;

    const isStale = () =>
      !isMountedRef.current ||
      activeRequestIdRef.current !== parentRequestId ||
      explanationRequestIdRef.current !== expReqId;

    setExplanationLoading(true);
    setExplanationError(null);

    try {
      const response = await analysisService.getAnalysisExplanation(trimmedClaimId);
      if (isStale()) return;
      setExplanation(response.data);
      setExplanationError(null);
    } catch (err) {
      if (isStale()) return;
      const normalized = normalizeApiError(err);
      setExplanation(null);
      if (normalized.kind !== 'unauthorized') {
        setExplanationError(normalized);
      }
    } finally {
      if (!isStale()) {
        setExplanationLoading(false);
      }
    }
  }, [trimmedClaimId]);

  const handleRetryFactCheck = useCallback(async () => {
    if (!trimmedClaimId) return;
    const parentRequestId = activeRequestIdRef.current;
    const fcReqId = factCheckRequestIdRef.current + 1;
    factCheckRequestIdRef.current = fcReqId;

    const isStale = () =>
      !isMountedRef.current ||
      activeRequestIdRef.current !== parentRequestId ||
      factCheckRequestIdRef.current !== fcReqId;

    setFactCheckLoading(true);
    setFactCheckError(null);

    try {
      const response = await analysisService.getAnalysisFactCheck(trimmedClaimId);
      if (isStale()) return;
      setFactCheck(response.data);
      setFactCheckError(null);
    } catch (err) {
      if (isStale()) return;
      const normalized = normalizeApiError(err);
      setFactCheck(null);
      if (normalized.kind !== 'unauthorized') {
        setFactCheckError(normalized);
      }
    } finally {
      if (!isStale()) {
        setFactCheckLoading(false);
      }
    }
  }, [trimmedClaimId]);

  const handleRetryNarrative = useCallback(async () => {
    if (!trimmedClaimId) return;
    const parentRequestId = activeRequestIdRef.current;
    const narReqId = narrativeRequestIdRef.current + 1;
    narrativeRequestIdRef.current = narReqId;

    const isStale = () =>
      !isMountedRef.current ||
      activeRequestIdRef.current !== parentRequestId ||
      narrativeRequestIdRef.current !== narReqId;

    setNarrativeLoading(true);
    setNarrativeError(null);

    try {
      const response = await analysisService.getAnalysisNarrative(trimmedClaimId);
      if (isStale()) return;
      setNarrative(response.data);
      setNarrativeError(null);
    } catch (err) {
      if (isStale()) return;
      const normalized = normalizeApiError(err);
      setNarrative(null);
      if (normalized.kind !== 'unauthorized') {
        setNarrativeError(normalized);
      }
    } finally {
      if (!isStale()) {
        setNarrativeLoading(false);
      }
    }
  }, [trimmedClaimId]);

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
          resetSupplementalState();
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
        resetSupplementalState();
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

        // Fetch summary, explanation, and fact-check strictly when backend status is COMPLETED.
        // Explanation and fact-check do not depend on summary succeeding.
        if (nextStatus.status === 'COMPLETED') {
          void loadExplanationAndFactCheck(trimmedClaimId, requestId);

          try {
            const summaryResponse = await analysisService.getAnalysisSummary(trimmedClaimId);
            if (!isStale()) {
              setSummary(summaryResponse.data);
              setSummaryError(null);
            }
          } catch (err) {
            if (!isStale()) {
              const normalizedSummaryError = normalizeApiError(err);
              setSummary(null);
              if (normalizedSummaryError.kind !== 'unauthorized') {
                setSummaryError(normalizedSummaryError);
              }
            }
          }
        } else {
          setSummary(null);
          setSummaryError(null);
          resetSupplementalState();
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
        resetSupplementalState();
        setPageError(normalized);
      } finally {
        if (!isStale()) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [trimmedClaimId, loadExplanationAndFactCheck, resetSupplementalState]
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

          {analysisStatus.status === 'COMPLETED' && (
            <>
              {explanationLoading && <ExplainabilityPanelSkeleton />}
              {!explanationLoading && explanationError && (
                <ErrorState
                  variant="card"
                  kind={explanationError.kind}
                  title="Explainability breakdown unavailable"
                  message={explanationError.message}
                  onRetry={
                    explanationError.isRetryable
                      ? () => void handleRetryExplanation()
                      : undefined
                  }
                />
              )}
              {!explanationLoading && !explanationError && explanation && (
                <ExplainabilityPanel explanation={explanation} />
              )}

              {factCheckLoading && <FactCheckEvidencePanelSkeleton />}
              {!factCheckLoading && factCheckError && (
                <ErrorState
                  variant="card"
                  kind={factCheckError.kind}
                  title="Fact-check evidence unavailable"
                  message={factCheckError.message}
                  onRetry={
                    factCheckError.isRetryable ? () => void handleRetryFactCheck() : undefined
                  }
                />
              )}
              {!factCheckLoading && !factCheckError && factCheck && (
                <FactCheckEvidencePanel evidence={factCheck} />
              )}

              {narrativeLoading && <NarrativeActivityPanelSkeleton />}
              {!narrativeLoading && narrativeError && (
                <ErrorState
                  variant="card"
                  kind={narrativeError.kind}
                  title="Narrative activity unavailable"
                  message={narrativeError.message}
                  onRetry={
                    narrativeError.isRetryable ? () => void handleRetryNarrative() : undefined
                  }
                />
              )}
              {!narrativeLoading && !narrativeError && narrative && (
                <NarrativeActivityPanel narrative={narrative} />
              )}

              <FeedbackPanel claimId={trimmedClaimId} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
