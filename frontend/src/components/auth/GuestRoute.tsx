import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { LoadingIndicator } from '../ui/LoadingIndicator';
import { resolvePostAuthRedirect } from '../../lib/routes';

/**
 * Route guard for guest-only authentication screens (/login, /register).
 * Redirects already-authenticated users to their intended destination or dashboard.
 */
export function GuestRoute() {
  const location = useLocation();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoadingIndicator className="w-8 h-8 text-primary-600" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={resolvePostAuthRedirect(location.state)} replace />;
  }

  return <Outlet />;
}
