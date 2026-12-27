import { Link } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';
import { Button } from './Button';

export interface AnalysisFailureStateProps {
  errorMessage?: string | null;
  errorCode?: string | null;
  retryable?: boolean | null;
  onRetry?: () => void;
  className?: string;
}

const DEFAULT_FAILURE_MESSAGE =
  'This claim analysis could not be completed. No credibility score or verdict was generated.';

const SECONDARY_LINK_CLASSES = cn(
  'inline-flex h-10 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium',
  'text-foreground shadow-xs transition-colors hover:bg-surface',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
);

/**
 * Presentation-only component representing a backend analysis status of FAILED.
 * Distinct from HTTP/network errors. Renders Retry only when `retryable === true`
 * and an explicit `onRetry` callback is provided.
 */
export function AnalysisFailureState({
  errorMessage,
  errorCode,
  retryable,
  onRetry,
  className
}: AnalysisFailureStateProps) {
  const displayMessage =
    typeof errorMessage === 'string' && errorMessage.trim()
      ? errorMessage.trim()
      : DEFAULT_FAILURE_MESSAGE;
  const displayCode =
    typeof errorCode === 'string' && errorCode.trim() ? errorCode.trim() : null;
  const canRetry = retryable === true && Boolean(onRetry);

  return (
    <div
      role="alert"
      className={cn(
        'flex w-full items-start gap-4 rounded-xl border border-status-failed-border bg-status-failed-bg p-5 sm:p-6',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-status-failed-border bg-card text-status-failed-foreground shadow-xs"
      >
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold leading-snug text-foreground">
            Analysis failed
          </h3>
          <span className="inline-flex items-center rounded-md border border-status-failed-border bg-card px-2 py-0.5 text-xs font-medium leading-tight text-status-failed-foreground">
            Failed
          </span>
        </div>

        <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">{displayMessage}</p>

        {displayCode && (
          <p className="mt-2 font-mono text-xs text-muted-foreground">Code: {displayCode}</p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {canRetry && (
            <Button
              variant="primary"
              onClick={onRetry}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              Retry analysis
            </Button>
          )}
          <Link to={ROUTES.HISTORY} className={SECONDARY_LINK_CLASSES}>
            Return to claim history
          </Link>
        </div>
      </div>
    </div>
  );
}
