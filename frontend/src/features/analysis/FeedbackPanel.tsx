import { useCallback, useEffect, useRef, useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { Alert, AlertDescription } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { normalizeApiError } from '../../lib/errors';
import type { NormalizedApiError } from '../../lib/errors';
import { feedbackService } from '../../services/feedback.service';
import type { FeedbackRecord, FeedbackType } from '../../services/feedback.service';

export interface FeedbackPanelProps {
  claimId: string;
  className?: string;
}

function formatTimestamp(isoValue: string | null | undefined): string | null {
  if (typeof isoValue !== 'string' || isoValue.trim().length === 0) return null;
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(parsed);
}

export function FeedbackPanel({ claimId, className }: FeedbackPanelProps) {
  const { success: showSuccessToast } = useToast();

  const [feedback, setFeedback] = useState<FeedbackRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<NormalizedApiError | null>(null);
  const [submitError, setSubmitError] = useState<NormalizedApiError | null>(null);
  const [submittingType, setSubmittingType] = useState<FeedbackType | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const isMountedRef = useRef(true);
  const loadRequestIdRef = useRef(0);
  const submitRequestIdRef = useRef(0);
  const submittingRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const requestId = loadRequestIdRef.current + 1;
    loadRequestIdRef.current = requestId;
    submitRequestIdRef.current += 1;
    submittingRef.current = false;

    const isStale = () => !isMountedRef.current || loadRequestIdRef.current !== requestId;

    const loadFeedback = async () => {
      setIsLoading(true);
      setLoadError(null);
      setSubmitError(null);
      setConfirmationMessage(null);
      setSubmittingType(null);
      setFeedback(null);

      try {
        const response = await feedbackService.getFeedbackForClaim(claimId);
        if (isStale()) return;

        const matchingRecord =
          Array.isArray(response.data)
            ? (response.data.find((item) => item.claim_id === claimId) ?? null)
            : null;
        setFeedback(matchingRecord);
        setLoadError(null);
      } catch (err) {
        if (isStale()) return;
        const normalized = normalizeApiError(err);
        if (normalized.kind === 'unauthorized') {
          // Handled centrally by Axios refresh interceptor and AuthProvider redirect
          return;
        }
        setLoadError(normalized);
      } finally {
        if (!isStale()) {
          setIsLoading(false);
        }
      }
    };

    void loadFeedback();
  }, [claimId, retryNonce]);

  const handleRetryLoad = useCallback(() => {
    setRetryNonce((prev) => prev + 1);
  }, []);

  const handleSubmit = useCallback(
    async (selectedType: FeedbackType) => {
      if (submittingRef.current) return;
      submittingRef.current = true;

      const requestId = submitRequestIdRef.current + 1;
      submitRequestIdRef.current = requestId;
      const isStale = () => !isMountedRef.current || submitRequestIdRef.current !== requestId;

      const hadExistingFeedback = feedback !== null;
      setSubmittingType(selectedType);
      setSubmitError(null);
      setConfirmationMessage(null);

      try {
        const response = await feedbackService.submitFeedback({
          claim_id: claimId,
          feedback_type: selectedType
        });

        if (isStale()) return;

        setFeedback(response.data);
        const message =
          response.message ||
          (hadExistingFeedback
            ? 'Feedback updated successfully.'
            : 'Feedback submitted successfully.');
        setConfirmationMessage(message);
        showSuccessToast(message);
      } catch (err) {
        if (isStale()) return;
        const normalized = normalizeApiError(err);
        if (normalized.kind === 'unauthorized') {
          // Handled centrally by Axios refresh interceptor and AuthProvider redirect
          return;
        }
        // Preserve existing selected feedback when submission fails
        setSubmitError(normalized);
      } finally {
        if (!isStale()) {
          submittingRef.current = false;
          setSubmittingType(null);
        }
      }
    },
    [claimId, feedback, showSuccessToast]
  );

  const selectedType = feedback?.feedback_type ?? null;
  const isSubmitting = submittingType !== null;
  const submittedTimestamp = formatTimestamp(feedback?.submitted_at);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-base">Was this analysis helpful?</CardTitle>
        <CardDescription>
          Share feedback on this completed assessment. You can update your selection at any time.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading && (
          <div role="status" aria-label="Loading your feedback..." className="flex flex-wrap gap-3">
            <Skeleton className="h-10 w-28" />
            <Skeleton className="h-10 w-32" />
          </div>
        )}

        {!isLoading && loadError && (
          <ErrorState
            variant="inline"
            kind={loadError.kind}
            title="Could not load feedback"
            message={loadError.message}
            onRetry={loadError.isRetryable ? handleRetryLoad : undefined}
          />
        )}

        {!isLoading && !loadError && (
          <>
            <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Analysis feedback options">
              <Button
                type="button"
                variant={selectedType === 'HELPFUL' ? 'primary' : 'outline'}
                aria-pressed={selectedType === 'HELPFUL'}
                aria-label="Mark this analysis as helpful"
                isLoading={submittingType === 'HELPFUL'}
                loadingText="Saving..."
                disabled={isSubmitting}
                onClick={() => void handleSubmit('HELPFUL')}
                leftIcon={<ThumbsUp className="h-4 w-4" />}
              >
                Helpful
              </Button>

              <Button
                type="button"
                variant={selectedType === 'NOT_HELPFUL' ? 'primary' : 'outline'}
                aria-pressed={selectedType === 'NOT_HELPFUL'}
                aria-label="Mark this analysis as not helpful"
                isLoading={submittingType === 'NOT_HELPFUL'}
                loadingText="Saving..."
                disabled={isSubmitting}
                onClick={() => void handleSubmit('NOT_HELPFUL')}
                leftIcon={<ThumbsDown className="h-4 w-4" />}
              >
                Not Helpful
              </Button>
            </div>

            {selectedType !== null && (
              <p className="text-xs text-foreground/75">
                Current selection:{' '}
                <span className="font-semibold text-foreground">
                  {selectedType === 'HELPFUL' ? 'Helpful' : 'Not Helpful'}
                </span>
                {submittedTimestamp ? ` — Last updated ${submittedTimestamp}` : ''}
              </p>
            )}

            {confirmationMessage && (
              <Alert variant="success">
                <AlertDescription>{confirmationMessage}</AlertDescription>
              </Alert>
            )}

            {submitError && (
              <Alert variant="destructive">
                <AlertDescription>{submitError.message}</AlertDescription>
              </Alert>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
