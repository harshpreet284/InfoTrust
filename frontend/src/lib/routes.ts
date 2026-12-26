/**
 * Centralized application route paths for InfoTrust.
 * Shared across routing, auth guards, and post-login redirects.
 */
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  SUBMIT_CLAIM: '/submit',
  LEGACY_SUBMIT_CLAIM: '/claims/submit',
  HISTORY: '/history',
  CLAIM_DETAIL: '/claims/:claimId',
  PROFILE: '/profile',
  SETTINGS: '/settings',
  ADMIN: '/admin'
} as const;

export function getClaimDetailPath(claimId: string): string {
  return `/claims/${encodeURIComponent(claimId)}`;
}

interface RedirectLocationState {
  from?: {
    pathname?: unknown;
    search?: unknown;
    hash?: unknown;
  };
}

const SENTINEL_ORIGIN = 'https://infotrust.local';
// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_REGEX = /[\u0000-\u001f\u007f]/;
const GUEST_AUTH_PATHS = new Set<string>([ROUTES.LOGIN, ROUTES.REGISTER]);

function normalizePathnameForCheck(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return (trimmed || '/').toLowerCase();
}

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

/**
 * Resolves a safe post-authentication redirect path from router location state.
 * - Accepts only same-origin relative internal paths starting with a single '/'.
 * - Rejects external URLs, protocol-relative URLs, backslashes, control chars,
 *   unexpected schemes, malformed encodings, and guest auth routes (/login, /register).
 * - Preserves valid pathname, query string, and hash.
 * - Falls back to ROUTES.DASHBOARD on any invalid or unsafe input.
 */
export function resolvePostAuthRedirect(state: unknown): string {
  if (!state || typeof state !== 'object') {
    return ROUTES.DASHBOARD;
  }

  const from = (state as RedirectLocationState).from;
  if (!from || typeof from !== 'object') {
    return ROUTES.DASHBOARD;
  }

  const rawPathname = from.pathname;
  if (typeof rawPathname !== 'string' || rawPathname.length === 0) {
    return ROUTES.DASHBOARD;
  }

  // Must start with a single forward slash (rejects external URLs, schemes, '//', whitespace)
  if (!rawPathname.startsWith('/') || rawPathname.startsWith('//')) {
    return ROUTES.DASHBOARD;
  }

  // Reject backslashes (browsers normalize '\' to '/') and ASCII control characters
  if (rawPathname.includes('\\') || CONTROL_CHAR_REGEX.test(rawPathname)) {
    return ROUTES.DASHBOARD;
  }

  // Reject malformed percent-encoding or encoded slash/backslash/scheme tricks in pathname
  const decodedPathname = safeDecode(rawPathname);
  if (
    decodedPathname === null ||
    !decodedPathname.startsWith('/') ||
    decodedPathname.startsWith('//') ||
    decodedPathname.includes('\\') ||
    CONTROL_CHAR_REGEX.test(decodedPathname)
  ) {
    return ROUTES.DASHBOARD;
  }

  // Validate optional search component
  let search = '';
  if (from.search !== undefined && from.search !== null && from.search !== '') {
    if (
      typeof from.search !== 'string' ||
      !from.search.startsWith('?') ||
      CONTROL_CHAR_REGEX.test(from.search)
    ) {
      return ROUTES.DASHBOARD;
    }
    search = from.search;
  }

  // Validate optional hash component
  let hash = '';
  if (from.hash !== undefined && from.hash !== null && from.hash !== '') {
    if (
      typeof from.hash !== 'string' ||
      !from.hash.startsWith('#') ||
      CONTROL_CHAR_REGEX.test(from.hash)
    ) {
      return ROUTES.DASHBOARD;
    }
    hash = from.hash;
  }

  // Canonicalize against a sentinel origin to verify same-origin relative resolution
  let parsed: URL;
  try {
    parsed = new URL(`${rawPathname}${search}${hash}`, SENTINEL_ORIGIN);
  } catch {
    return ROUTES.DASHBOARD;
  }

  if (parsed.origin !== SENTINEL_ORIGIN) {
    return ROUTES.DASHBOARD;
  }

  if (!parsed.pathname.startsWith('/') || parsed.pathname.startsWith('//')) {
    return ROUTES.DASHBOARD;
  }

  // Prevent redirect loops back to guest auth routes (raw or decoded)
  const normalizedPath = normalizePathnameForCheck(parsed.pathname);
  const decodedParsedPath = safeDecode(parsed.pathname);
  if (decodedParsedPath === null) {
    return ROUTES.DASHBOARD;
  }
  const normalizedDecodedPath = normalizePathnameForCheck(decodedParsedPath);
  if (
    GUEST_AUTH_PATHS.has(normalizedPath) ||
    GUEST_AUTH_PATHS.has(normalizedDecodedPath)
  ) {
    return ROUTES.DASHBOARD;
  }

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
