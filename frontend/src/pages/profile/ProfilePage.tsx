import { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarClock, KeyRound, Mail, Shield, User, UserCog } from 'lucide-react';
import { useAuth } from '../../components/auth/AuthProvider';
import { Alert, AlertDescription } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '../../components/ui/Card';
import { ErrorState } from '../../components/ui/ErrorState';
import { Skeleton } from '../../components/ui/Skeleton';
import { normalizeApiError } from '../../lib/errors';
import type { NormalizedApiError } from '../../lib/errors';
import { authService } from '../../services/auth.service';

function formatMemberSince(isoValue: string | null | undefined): string {
  if (typeof isoValue !== 'string' || isoValue.trim().length === 0) {
    return 'Unavailable';
  }
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) {
    return 'Unavailable';
  }

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(parsed);
}

function getAccountStatus(isActive: boolean | undefined): {
  label: string;
  variant: 'success' | 'destructive' | 'outline';
} {
  if (isActive === true) {
    return { label: 'Active', variant: 'success' };
  }
  if (isActive === false) {
    return { label: 'Inactive', variant: 'destructive' };
  }
  return { label: 'Unavailable', variant: 'outline' };
}

function getRoleDisplay(role: string | null | undefined): string {
  if (typeof role !== 'string' || role.trim().length === 0) {
    return 'Unavailable';
  }
  return role.trim().toUpperCase();
}

function ProfileOverviewSkeleton() {
  return (
    <Card role="status" aria-label="Loading profile information...">
      <CardHeader>
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className="space-y-2 rounded-lg border border-border bg-background p-4">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-5 w-40 max-w-full" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function ProfilePage() {
  const { currentUser, setAuthenticatedUser } = useAuth();

  const [isLoading, setIsLoading] = useState<boolean>(currentUser === null);
  const [error, setError] = useState<NormalizedApiError | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const setAuthenticatedUserRef = useRef(setAuthenticatedUser);
  const currentUserRef = useRef(currentUser);

  useEffect(() => {
    setAuthenticatedUserRef.current = setAuthenticatedUser;
  }, [setAuthenticatedUser]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const isStale = () => !isMountedRef.current || requestIdRef.current !== requestId;

    const refreshProfile = async () => {
      if (currentUserRef.current === null) {
        setIsLoading(true);
      }
      setError(null);

      try {
        const response = await authService.getCurrentUser();
        if (isStale()) return;
        setAuthenticatedUserRef.current(response.data);
        setError(null);
      } catch (err) {
        if (isStale()) return;
        const normalized = normalizeApiError(err);
        if (normalized.kind === 'unauthorized') {
          // Handled centrally by Axios refresh interceptor and AuthProvider redirect
          return;
        }
        // Record normalized error; cached profile stays visible when present
        setError(normalized);
      } finally {
        if (!isStale()) {
          setIsLoading(false);
        }
      }
    };

    void refreshProfile();
  }, [retryNonce]);

  const handleRetry = useCallback(() => {
    setRetryNonce((prev) => prev + 1);
  }, []);

  const accountStatus = getAccountStatus(currentUser?.is_active);
  const roleLabel = getRoleDisplay(currentUser?.role);
  const memberSince = formatMemberSince(currentUser?.created_at);
  const fullName =
    typeof currentUser?.full_name === 'string' && currentUser.full_name.trim().length > 0
      ? currentUser.full_name.trim()
      : 'Unavailable';
  const email =
    typeof currentUser?.email === 'string' && currentUser.email.trim().length > 0
      ? currentUser.email.trim()
      : 'Unavailable';

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Profile</h1>
        <p className="text-sm text-foreground/75">
          View your InfoTrust account information and current account status.
        </p>
      </div>

      {/* Profile Overview */}
      {isLoading && currentUser === null && <ProfileOverviewSkeleton />}

      {!isLoading && error && currentUser === null && (
        <ErrorState
          variant="card"
          kind={error.kind}
          title="Could not load profile"
          message={error.message}
          onRetry={error.isRetryable ? handleRetry : undefined}
        />
      )}

      {currentUser !== null && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
              <CardTitle className="text-base">Account information</CardTitle>
            </div>
            <CardDescription>Details associated with your authenticated account.</CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {!isLoading && error !== null && (
              <Alert variant="warning">
                <AlertDescription>
                  Could not refresh the latest profile information. The details shown below may be
                  outdated.
                </AlertDescription>
              </Alert>
            )}

            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0 rounded-lg border border-border bg-background p-4">
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground/75">
                  <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Full name</span>
                </dt>
                <dd className="mt-1.5 break-words text-sm font-semibold text-foreground sm:text-base">
                  {fullName}
                </dd>
              </div>

              <div className="min-w-0 rounded-lg border border-border bg-background p-4">
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground/75">
                  <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Email address</span>
                </dt>
                <dd className="mt-1.5 break-all text-sm font-medium text-foreground sm:text-base">
                  {email}
                </dd>
              </div>

              <div className="min-w-0 rounded-lg border border-border bg-background p-4">
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground/75">
                  <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Role</span>
                </dt>
                <dd className="mt-2">
                  <Badge variant="muted">{roleLabel}</Badge>
                </dd>
              </div>

              <div className="min-w-0 rounded-lg border border-border bg-background p-4">
                <dt className="text-xs font-semibold uppercase tracking-wider text-foreground/75">
                  Account status
                </dt>
                <dd className="mt-2">
                  <Badge variant={accountStatus.variant}>{accountStatus.label}</Badge>
                </dd>
              </div>

              <div className="min-w-0 rounded-lg border border-border bg-background p-4 sm:col-span-2">
                <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground/75">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Member since</span>
                </dt>
                <dd className="mt-1.5 text-sm font-medium text-foreground">{memberSince}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      )}

      {/* Update Profile Placeholder */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserCog className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
            <CardTitle className="text-base">Update profile</CardTitle>
          </div>
          <CardDescription>Profile editing options for your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="info">
            <AlertDescription>Profile editing is not currently available.</AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Change Password Placeholder */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
            <CardTitle className="text-base">Change password</CardTitle>
          </div>
          <CardDescription>Account password management.</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="info">
            <AlertDescription>Password changes are not currently available.</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}
