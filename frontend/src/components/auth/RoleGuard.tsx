import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { PageLoader } from '../ui/PageLoader';
import { ROUTES } from '../../lib/routes';

interface RoleGuardProps {
  allowedRoles: string[];
}

export function RoleGuard({ allowedRoles }: RoleGuardProps) {
  const { currentUser, isLoading } = useAuth();

  if (isLoading) {
    return <PageLoader variant="section" label="Checking permissions..." />;
  }

  if (!currentUser || !allowedRoles.includes(currentUser.role)) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
}
