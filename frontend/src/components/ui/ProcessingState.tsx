import { Clock, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export type ProcessingStatus = 'PENDING' | 'PROCESSING';

export interface ProcessingStateProps {
  status: ProcessingStatus;
  title?: string;
  description?: string;
  className?: string;
}

const STATUS_CONFIG: Record<
  ProcessingStatus,
  {
    defaultTitle: string;
    defaultDescription: string;
    containerClass: string;
    iconWrapperClass: string;
    badgeClass: string;
    badgeLabel: string;
  }
> = {
  PENDING: {
    defaultTitle: 'Queued for analysis',
    defaultDescription:
      'Your claim has been received and is waiting to be processed by the Hybrid Credibility Engine.',
    containerClass: 'border-status-pending-border bg-status-pending-bg',
    iconWrapperClass: 'bg-card text-status-pending-foreground border border-status-pending-border',
    badgeClass: 'bg-card text-status-pending-foreground border-status-pending-border',
    badgeLabel: 'Pending'
  },
  PROCESSING: {
    defaultTitle: 'Analyzing claim',
    defaultDescription:
      'The Hybrid Credibility Engine is currently evaluating this claim. Results will appear here once processing completes.',
    containerClass: 'border-status-processing-border bg-status-processing-bg',
    iconWrapperClass:
      'bg-card text-status-processing-foreground border border-status-processing-border',
    badgeClass: 'bg-card text-status-processing-foreground border-status-processing-border',
    badgeLabel: 'Processing'
  }
};

/**
 * Presentation-only status indicator for active backend analysis lifecycle states.
 * Supports PENDING and PROCESSING exclusively — COMPLETED and FAILED are not loading states.
 * Does not perform API calls, polling, or render fabricated progress/ETA estimates.
 */
export function ProcessingState({
  status,
  title,
  description,
  className
}: ProcessingStateProps) {
  const config = STATUS_CONFIG[status];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        'flex w-full items-start gap-4 rounded-xl border p-5 sm:p-6',
        config.containerClass,
        className
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg shadow-xs',
          config.iconWrapperClass
        )}
      >
        {status === 'PENDING' ? (
          <Clock className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Loader2
            className="h-5 w-5 motion-safe:animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold leading-snug text-foreground">
            {title ?? config.defaultTitle}
          </h3>
          <span
            className={cn(
              'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium leading-tight',
              config.badgeClass
            )}
          >
            {config.badgeLabel}
          </span>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-foreground/85">
          {description ?? config.defaultDescription}
        </p>
      </div>
    </div>
  );
}
