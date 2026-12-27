import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './components/auth/AuthProvider';
import { AuthLayout } from './components/auth/AuthLayout';
import { GuestRoute } from './components/auth/GuestRoute';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { RoleGuard } from './components/auth/RoleGuard';
import { LandingPage } from './pages/landing/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { SubmitClaimPage } from './pages/claims/SubmitClaimPage';
import { ClaimDetailPage } from './pages/claims/ClaimDetailPage';
import { HistoryPage } from './pages/history/HistoryPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { SettingsPage } from './pages/settings/SettingsPage';
import { AdminAreaPage } from './pages/admin/AdminAreaPage';
import { NotFoundPage } from './pages/not-found/NotFoundPage';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastProvider } from './components/ui/ToastProvider';
import { ROUTES } from './lib/routes';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ErrorBoundary>
          <ToastProvider>
            <Routes>
              {/* Public routes */}
              <Route path={ROUTES.HOME} element={<LandingPage />} />

              {/* Guest-only authentication routes */}
              <Route element={<GuestRoute />}>
                <Route element={<AuthLayout />}>
                  <Route path={ROUTES.LOGIN} element={<LoginPage />} />
                  <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
                </Route>
              </Route>

              {/* Authenticated application routes */}
              <Route element={<ProtectedRoute />}>
                <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
                <Route path={ROUTES.SUBMIT_CLAIM} element={<SubmitClaimPage />} />
                <Route
                  path={ROUTES.LEGACY_SUBMIT_CLAIM}
                  element={<Navigate to={ROUTES.SUBMIT_CLAIM} replace />}
                />
                <Route path={ROUTES.HISTORY} element={<HistoryPage />} />
                <Route path={ROUTES.CLAIM_DETAIL} element={<ClaimDetailPage />} />
                <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
                <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />

                {/* Admin-only routes (UI guard only; backend enforces authorization) */}
                <Route element={<RoleGuard allowedRoles={['ADMIN']} />}>
                  <Route path={ROUTES.ADMIN} element={<AdminAreaPage />} />
                </Route>
              </Route>

              {/* Not-found fallback */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </ToastProvider>
        </ErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
