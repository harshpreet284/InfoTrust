/**
 * Centralized API & network error normalization utility (FE-018).
 * Matches actual InfoTrust backend contracts (Django Ninja global exception handlers,
 * AuthErrorOut, RegistrationConflictOut, RateLimitErrorOut, and ServiceUnavailableErrorOut).
 *
 * Pure and framework-agnostic — performs no retries and does not alter Axios behavior.
 */

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'rate_limited'
  | 'server'
  | 'unknown';

export interface NormalizedApiError {
  kind: ApiErrorKind;
  status: number | null;
  code: string | null;
  message: string;
  fieldErrors?: Record<string, string[]>;
  retryAfterSeconds?: number;
  isRetryable: boolean;
}

interface AxiosLikeError {
  isAxiosError: true;
  code?: string;
  response?: {
    status?: number;
    data?: unknown;
    headers?: Record<string, unknown>;
  };
}

const DEFAULT_MESSAGES: Record<ApiErrorKind, string> = {
  network: 'Unable to reach the server. Please check your connection and try again.',
  timeout: 'The request timed out. Please check your connection and try again.',
  validation: 'Please review the highlighted fields and try again.',
  unauthorized: 'Your session is invalid or expired. Please sign in again.',
  forbidden: 'You do not have permission to perform this action.',
  not_found: 'The requested resource could not be found.',
  conflict: 'The request could not be completed due to a conflict.',
  rate_limited: 'Too many requests. Please wait a moment and try again.',
  server: 'A server error occurred. Please try again later.',
  unknown: 'An unexpected error occurred. Please try again.'
};

function isAxiosLikeError(error: unknown): error is AxiosLikeError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'isAxiosError' in error &&
    (error as { isAxiosError?: unknown }).isAxiosError === true
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const STACK_TRACE_PATTERNS: readonly RegExp[] = [
  // Python traceback header & chained-exception markers
  /Traceback \(most recent call last\):/i,
  /During handling of the above exception, another exception occurred:/i,
  /The above exception was the direct cause of the following exception:/i,
  // Python file/frame line (with or without traceback header)
  /^\s*File\s+"[^"\n]+",\s+line\s+\d+(?:,\s+in\s+[^\s\n]+)?/m,
  // JavaScript / Node stack frames (parenthesized or bare location with :line:col)
  /^\s*at\s+(?:async\s+)?(?:[^\n()]+\s+)?\([^\s()\n]+:\d+:\d+\)\s*$/m,
  /^\s*at\s+(?:async\s+)?(?:https?:\/\/|file:\/\/|node:|\/|[A-Za-z]:\\)[^\s\n]+:\d+:\d+\s*$/m,
  /^\s*at\s+(?:async\s+)?[^\s\n]+\.(?:[cm]?js|tsx?):\d+:\d+\s*$/m
];

function containsStackTrace(value: string): boolean {
  return STACK_TRACE_PATTERNS.some((pattern) => pattern.test(value));
}

function sanitizeMessage(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (containsStackTrace(trimmed)) {
    return fallback;
  }
  return trimmed;
}

function parseRetryAfter(headers: Record<string, unknown> | undefined): number | undefined {
  if (!headers || typeof headers !== 'object') return undefined;

  let rawValue: unknown;
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === 'retry-after') {
      rawValue = value;
      break;
    }
  }

  if (typeof rawValue === 'number' && Number.isFinite(rawValue) && rawValue > 0) {
    return Math.ceil(rawValue);
  }
  if (typeof rawValue === 'string') {
    const parsed = Number(rawValue.trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.ceil(parsed);
    }
  }

  return undefined;
}

function extractFieldErrorsFromRecord(rawErrors: unknown): Record<string, string[]> | undefined {
  if (!isRecord(rawErrors)) return undefined;

  const result: Record<string, string[]> = {};
  for (const [field, value] of Object.entries(rawErrors)) {
    if (!field.trim()) continue;
    if (Array.isArray(value)) {
      const messages = value
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim());
      if (messages.length > 0) {
        result[field] = messages;
      }
    } else if (typeof value === 'string' && value.trim().length > 0) {
      result[field] = [value.trim()];
    }
  }

  return Object.keys(result).length > 0 ? result : undefined;
}

function extractLegacyDetailErrors(detail: unknown[]): {
  message: string;
  fieldErrors?: Record<string, string[]>;
} {
  const fieldErrors: Record<string, string[]> = {};
  const messages: string[] = [];

  for (const entry of detail) {
    if (!isRecord(entry)) continue;
    const msg = sanitizeMessage(entry.msg, '');
    if (!msg) continue;

    messages.push(msg);

    if (Array.isArray(entry.loc) && entry.loc.length > 0) {
      const lastLoc = entry.loc[entry.loc.length - 1];
      if (typeof lastLoc === 'string' && lastLoc.trim() && lastLoc !== 'body') {
        const field = lastLoc.trim();
        if (!fieldErrors[field]) {
          fieldErrors[field] = [];
        }
        fieldErrors[field].push(msg);
      }
    }
  }

  return {
    message: messages.length > 0 ? messages.join(' | ') : DEFAULT_MESSAGES.validation,
    fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined
  };
}

function extractDelimitedValidationFields(
  message: string
): Record<string, string[]> | undefined {
  // Matches backend format: "field: msg | field2: msg2"
  const fieldErrors: Record<string, string[]> = {};
  const parts = message.split(' | ');

  for (const part of parts) {
    const match = part.match(/^([a-zA-Z_][a-zA-Z0-9_.]*):\s+(.+)$/);
    if (!match) continue;
    const [, field, msg] = match;
    const trimmedMsg = msg.trim();
    if (!trimmedMsg) continue;
    if (!fieldErrors[field]) {
      fieldErrors[field] = [];
    }
    fieldErrors[field].push(trimmedMsg);
  }

  return Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined;
}

/**
 * Normalizes Axios, API, network, timeout, and unknown errors into a safe,
 * predictable structure suitable for user-facing display.
 */
export function normalizeApiError(error: unknown): NormalizedApiError {
  if (!isAxiosLikeError(error)) {
    return {
      kind: 'unknown',
      status: null,
      code: null,
      message: DEFAULT_MESSAGES.unknown,
      isRetryable: false
    };
  }

  const response = error.response;

  // No HTTP response received → timeout or network failure
  if (!response) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return {
        kind: 'timeout',
        status: null,
        code: error.code,
        message: DEFAULT_MESSAGES.timeout,
        isRetryable: true
      };
    }

    return {
      kind: 'network',
      status: null,
      code: typeof error.code === 'string' ? error.code : null,
      message: DEFAULT_MESSAGES.network,
      isRetryable: true
    };
  }

  const status = typeof response.status === 'number' ? response.status : null;
  const data = isRecord(response.data) ? response.data : {};
  const code = typeof data.error_code === 'string' && data.error_code.trim() ? data.error_code.trim() : null;

  if (status === 422) {
    if (Array.isArray(data.detail)) {
      const legacy = extractLegacyDetailErrors(data.detail);
      return {
        kind: 'validation',
        status,
        code: code ?? 'VALIDATION_ERROR',
        message: legacy.message,
        fieldErrors: legacy.fieldErrors,
        isRetryable: false
      };
    }

    const message = sanitizeMessage(data.message, DEFAULT_MESSAGES.validation);
    const fieldErrors =
      extractFieldErrorsFromRecord(data.errors) ?? extractDelimitedValidationFields(message);

    return {
      kind: 'validation',
      status,
      code: code ?? 'VALIDATION_ERROR',
      message,
      fieldErrors,
      isRetryable: false
    };
  }

  if (status === 401) {
    return {
      kind: 'unauthorized',
      status,
      code: code ?? 'AUTHENTICATION_ERROR',
      message: sanitizeMessage(data.message, DEFAULT_MESSAGES.unauthorized),
      isRetryable: false
    };
  }

  if (status === 403) {
    return {
      kind: 'forbidden',
      status,
      code: code ?? 'PERMISSION_DENIED',
      message: sanitizeMessage(data.message, DEFAULT_MESSAGES.forbidden),
      isRetryable: false
    };
  }

  if (status === 404) {
    return {
      kind: 'not_found',
      status,
      code: code ?? 'NOT_FOUND',
      message: sanitizeMessage(data.message, DEFAULT_MESSAGES.not_found),
      isRetryable: false
    };
  }

  if (status === 409) {
    const fieldErrors = extractFieldErrorsFromRecord(data.errors);
    return {
      kind: 'conflict',
      status,
      code,
      message: sanitizeMessage(data.message, DEFAULT_MESSAGES.conflict),
      fieldErrors,
      isRetryable: false
    };
  }

  if (status === 429) {
    const retryAfterSeconds = parseRetryAfter(response.headers);
    const message = retryAfterSeconds
      ? `Too many requests. Please wait ${retryAfterSeconds} seconds and try again.`
      : sanitizeMessage(data.message, DEFAULT_MESSAGES.rate_limited);

    return {
      kind: 'rate_limited',
      status,
      code,
      message,
      retryAfterSeconds,
      isRetryable: true
    };
  }

  if (status !== null && status >= 500) {
    const safeServerMessage =
      status === 503
        ? 'Service temporarily unavailable. Please try again later.'
        : DEFAULT_MESSAGES.server;

    return {
      kind: 'server',
      status,
      code: code ?? (status === 503 ? 'SERVICE_UNAVAILABLE' : 'INTERNAL_ERROR'),
      message: safeServerMessage,
      isRetryable: true
    };
  }

  return {
    kind: 'unknown',
    status,
    code,
    message: sanitizeMessage(data.message, DEFAULT_MESSAGES.unknown),
    isRetryable: false
  };
}
