import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { PageLoader } from '../ui/PageLoader';
import { resolvePostAuthRedirect } from '../../lib/routes';

/**
 * Route guard for guest-only authentication screens (/login, /register).
 * Redirects already-authenticated users to their intended destination or dashboard.
 */
export function GuestRoute() {
  const location = useLocation();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <PageLoader variant="fullscreen" label="Checking session..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={resolvePostAuthRedirect(location.state)} replace />;
  }

  return <Outlet />;
}
