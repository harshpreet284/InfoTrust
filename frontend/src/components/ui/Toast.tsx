import { useRef } from 'react';
import type { FocusEvent } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../lib/utils';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
  duration: number;
}

export interface ToastProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
}

const VARIANT_CLASSES: Record<ToastVariant, string> = {
  success: 'border-success-border bg-success-subtle text-foreground',
  error: 'border-destructive-border bg-destructive-subtle text-foreground',
  warning: 'border-warning-border bg-warning-subtle text-foreground',
  info: 'border-info-border bg-info-subtle text-foreground'
};

const ICON_COLOR_CLASSES: Record<ToastVariant, string> = {
  success: 'text-success',
  error: 'text-destructive',
  warning: 'text-warning-foreground',
  info: 'text-info'
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  const iconClass = cn('h-4 w-4 shrink-0', ICON_COLOR_CLASSES[variant]);
  switch (variant) {
    case 'success':
      return <CheckCircle2 className={iconClass} aria-hidden="true" />;
    case 'error':
      return <AlertCircle className={iconClass} aria-hidden="true" />;
    case 'warning':
      return <AlertTriangle className={iconClass} aria-hidden="true" />;
    case 'info':
    default:
      return <Info className={iconClass} aria-hidden="true" />;
  }
}

/**
 * Presentational toast notification component using Evidence & Ink semantic tokens.
 * Uses role="alert" for errors and role="status" for success, info, and warning notices.
 * Pauses auto-dismiss while hovered or focused and respects prefers-reduced-motion.
 */
export function Toast({ toast, onDismiss, onPause, onResume }: ToastProps) {
  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);
  const isPausedRef = useRef(false);

  const role = toast.variant === 'error' ? 'alert' : 'status';
  const ariaLive = toast.variant === 'error' ? 'assertive' : 'polite';

  const syncPauseState = () => {
    const shouldPause = isHoveredRef.current || isFocusedRef.current;
    if (shouldPause && !isPausedRef.current) {
      isPausedRef.current = true;
      onPause(toast.id);
    } else if (!shouldPause && isPausedRef.current) {
      isPausedRef.current = false;
      onResume(toast.id);
    }
  };

  const handleMouseEnter = () => {
    isHoveredRef.current = true;
    syncPauseState();
  };

  const handleMouseLeave = () => {
    isHoveredRef.current = false;
    syncPauseState();
  };

  const handleFocus = () => {
    isFocusedRef.current = true;
    syncPauseState();
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const nextFocused = event.relatedTarget as Node | null;
    if (!nextFocused || !event.currentTarget.contains(nextFocused)) {
      isFocusedRef.current = false;
      syncPauseState();
    }
  };

  return (
    <div
      role={role}
      aria-live={ariaLive}
      aria-atomic="true"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className={cn(
        'pointer-events-auto flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-md',
        'motion-safe:transition-opacity motion-safe:duration-150 motion-reduce:transition-none',
        VARIANT_CLASSES[toast.variant]
      )}
    >
      <span className="mt-0.5 shrink-0" aria-hidden="true">
        <ToastIcon variant={toast.variant} />
      </span>

      <p className="min-w-0 flex-1 leading-relaxed text-foreground">{toast.message}</p>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className={cn(
          '-my-1 -mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground',
          'hover:bg-card/70 hover:text-foreground cursor-pointer',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
        )}
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
