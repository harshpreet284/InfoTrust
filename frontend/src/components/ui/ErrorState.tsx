import type { ReactNode } from 'react';
import { AlertCircle, FileQuestion, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';
import type { ApiErrorKind } from '../../lib/errors';
import { cn } from '../../lib/utils';
import { Alert, AlertDescription, AlertTitle } from './Alert';
import { Button } from './Button';

export type ErrorStateVariant = 'inline' | 'card' | 'page';

export interface ErrorStateProps {
  variant?: ErrorStateVariant;
  kind?: ApiErrorKind;
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  action?: ReactNode;
  className?: string;
}

const DEFAULT_TITLES: Partial<Record<ApiErrorKind, string>> = {
  network: 'Connection problem',
  timeout: 'Request timed out',
  validation: 'Invalid input',
  unauthorized: 'Authentication required',
  forbidden: 'Access denied',
  not_found: 'Not found',
  conflict: 'Request conflict',
  rate_limited: 'Too many requests',
  server: 'Server error',
  unknown: 'Something went wrong'
};

function ErrorIcon({ kind, className }: { kind?: ApiErrorKind; className?: string }) {
  switch (kind) {
    case 'network':
    case 'timeout':
      return <WifiOff className={className} aria-hidden="true" />;
    case 'forbidden':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'not_found':
      return <FileQuestion className={className} aria-hidden="true" />;
    default:
      return <AlertCircle className={className} aria-hidden="true" />;
  }
}

/**
 * Reusable presentation-only error state for inline, card, and page contexts.
 * Never renders a retry button without a valid `onRetry` callback.
 */
export function ErrorState({
  variant = 'card',
  kind,
  title,
  message,
  onRetry,
  retryLabel = 'Try again',
  action,
  className
}: ErrorStateProps) {
  const resolvedTitle = title ?? (kind ? DEFAULT_TITLES[kind] : 'Something went wrong');
  const isWarningKind = kind === 'rate_limited' || kind === 'conflict';
  const alertVariant = isWarningKind ? 'warning' : 'destructive';

  if (variant === 'inline') {
    return (
      <Alert
        variant={alertVariant}
        icon={<ErrorIcon kind={kind} className="h-4 w-4 shrink-0" />}
        className={className}
      >
        {title && <AlertTitle>{title}</AlertTitle>}
        <AlertDescription>{message}</AlertDescription>
        {(onRetry || action) && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {onRetry && (
              <Button
                variant="outline"
                size="sm"
                onClick={onRetry}
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                {retryLabel}
              </Button>
            )}
            {action}
          </div>
        )}
      </Alert>
    );
  }

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-destructive-border bg-card px-6 py-10 text-center',
        variant === 'page' && 'min-h-[40vh] w-full',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-destructive-border bg-destructive-subtle text-destructive"
      >
        <ErrorIcon kind={kind} className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{resolvedTitle}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{message}</p>
      {(onRetry || action) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onRetry && (
            <Button
              variant="outline"
              onClick={onRetry}
              leftIcon={<RefreshCw className="h-4 w-4" />}
            >
              {retryLabel}
            </Button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
