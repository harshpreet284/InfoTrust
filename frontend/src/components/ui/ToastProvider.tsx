import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Toast } from './Toast';
import type { ToastItem, ToastVariant } from './Toast';

export interface ToastOptions {
  duration?: number;
}

export interface ToastContextValue {
  success: (message: string, options?: ToastOptions) => string | null;
  error: (message: string, options?: ToastOptions) => string | null;
  warning: (message: string, options?: ToastOptions) => string | null;
  info: (message: string, options?: ToastOptions) => string | null;
  dismiss: (id: string) => void;
  clearAll: () => void;
}

const DEFAULT_DURATIONS: Record<ToastVariant, number> = {
  success: 4000,
  info: 4000,
  warning: 5000,
  error: 6000
};

const MAX_VISIBLE_TOASTS = 4;

interface TimerEntry {
  timeoutId: ReturnType<typeof window.setTimeout> | null;
  startedAt: number;
  remainingMs: number;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

let nextToastSequence = 0;

function createToastId(): string {
  nextToastSequence += 1;
  return `toast-${Date.now()}-${nextToastSequence}`;
}

/**
 * Application-wide toast notification provider (FE-019).
 * Manages queue length (max 4), duplicate suppression, pause/resume timers,
 * cleanup on dismissal/unmount, and portal rendering into document.body.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastsRef = useRef<ToastItem[]>([]);
  const timersRef = useRef<Map<string, TimerEntry>>(new Map());
  const isMountedRef = useRef(true);

  const clearTimer = useCallback((id: string) => {
    const entry = timersRef.current.get(id);
    if (!entry) return;
    if (entry.timeoutId !== null) {
      window.clearTimeout(entry.timeoutId);
    }
    timersRef.current.delete(id);
  }, []);

  const dismiss = useCallback(
    (id: string) => {
      clearTimer(id);
      const next = toastsRef.current.filter((item) => item.id !== id);
      toastsRef.current = next;
      if (isMountedRef.current) {
        setToasts(next);
      }
    },
    [clearTimer]
  );

  const scheduleTimer = useCallback(
    (id: string, durationMs: number) => {
      clearTimer(id);
      if (!Number.isFinite(durationMs) || durationMs <= 0) return;

      const timeoutId = window.setTimeout(() => {
        dismiss(id);
      }, durationMs);

      timersRef.current.set(id, {
        timeoutId,
        startedAt: Date.now(),
        remainingMs: durationMs
      });
    },
    [clearTimer, dismiss]
  );

  const pauseToast = useCallback((id: string) => {
    const entry = timersRef.current.get(id);
    if (!entry || entry.timeoutId === null) return;

    window.clearTimeout(entry.timeoutId);
    const elapsed = Date.now() - entry.startedAt;
    const remainingMs = Math.max(0, entry.remainingMs - elapsed);

    timersRef.current.set(id, {
      timeoutId: null,
      startedAt: entry.startedAt,
      remainingMs
    });
  }, []);

  const resumeToast = useCallback(
    (id: string) => {
      const entry = timersRef.current.get(id);
      if (!entry || entry.timeoutId !== null) return;

      if (entry.remainingMs <= 0) {
        dismiss(id);
        return;
      }

      const timeoutId = window.setTimeout(() => {
        dismiss(id);
      }, entry.remainingMs);

      timersRef.current.set(id, {
        timeoutId,
        startedAt: Date.now(),
        remainingMs: entry.remainingMs
      });
    },
    [dismiss]
  );

  const clearAll = useCallback(() => {
    for (const entry of timersRef.current.values()) {
      if (entry.timeoutId !== null) {
        window.clearTimeout(entry.timeoutId);
      }
    }
    timersRef.current.clear();
    toastsRef.current = [];
    if (isMountedRef.current) {
      setToasts([]);
    }
  }, []);

  const addToast = useCallback(
    (variant: ToastVariant, message: string, options?: ToastOptions): string | null => {
      const trimmedMessage = message.trim();
      if (!trimmedMessage) return null;

      // Suppress duplicate active notifications with the same variant and message
      const isDuplicate = toastsRef.current.some(
        (item) => item.variant === variant && item.message === trimmedMessage
      );
      if (isDuplicate) return null;

      const duration = options?.duration ?? DEFAULT_DURATIONS[variant];
      const newToast: ToastItem = {
        id: createToastId(),
        variant,
        message: trimmedMessage,
        duration
      };

      const next = [...toastsRef.current, newToast];
      while (next.length > MAX_VISIBLE_TOASTS) {
        const evicted = next.shift();
        if (evicted) {
          clearTimer(evicted.id);
        }
      }

      toastsRef.current = next;
      if (isMountedRef.current) {
        setToasts(next);
      }

      scheduleTimer(newToast.id, duration);
      return newToast.id;
    },
    [clearTimer, scheduleTimer]
  );

  // StrictMode-safe mount tracking & complete timer cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    const timers = timersRef.current;

    return () => {
      isMountedRef.current = false;
      for (const entry of timers.values()) {
        if (entry.timeoutId !== null) {
          window.clearTimeout(entry.timeoutId);
        }
      }
      timers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      success: (message, options) => addToast('success', message, options),
      error: (message, options) => addToast('error', message, options),
      warning: (message, options) => addToast('warning', message, options),
      info: (message, options) => addToast('info', message, options),
      dismiss,
      clearAll
    }),
    [addToast, dismiss, clearAll]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-label="Notifications"
            className="pointer-events-none fixed bottom-4 left-4 right-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-full sm:max-w-sm"
          >
            {toasts.map((item) => (
              <Toast
                key={item.id}
                toast={item}
                onDismiss={dismiss}
                onPause={pauseToast}
                onResume={resumeToast}
              />
            ))}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
