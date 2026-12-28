import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './components/auth/AuthProvider';
import { AuthLayout } from './components/auth/AuthLayout';
import { GuestRoute } from './components/auth/GuestRoute';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { RoleGuard } from './components/auth/RoleGuard';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { PageLoader } from './components/ui/PageLoader';
import { ToastProvider } from './components/ui/ToastProvider';
import { ROUTES } from './lib/routes';

// Route-level code splitting (FE-022): all 11 pages are loaded on demand
const LandingPage = lazy(() =>
  import('./pages/landing/LandingPage').then((module) => ({ default: module.LandingPage }))
);
const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((module) => ({ default: module.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/auth/RegisterPage').then((module) => ({ default: module.RegisterPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/dashboard/DashboardPage').then((module) => ({ default: module.DashboardPage }))
);
const SubmitClaimPage = lazy(() =>
  import('./pages/claims/SubmitClaimPage').then((module) => ({ default: module.SubmitClaimPage }))
);
const ClaimDetailPage = lazy(() =>
  import('./pages/claims/ClaimDetailPage').then((module) => ({ default: module.ClaimDetailPage }))
);
const HistoryPage = lazy(() =>
  import('./pages/history/HistoryPage').then((module) => ({ default: module.HistoryPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/profile/ProfilePage').then((module) => ({ default: module.ProfilePage }))
);
const SettingsPage = lazy(() =>
  import('./pages/settings/SettingsPage').then((module) => ({ default: module.SettingsPage }))
);
const AdminAreaPage = lazy(() =>
  import('./pages/admin/AdminAreaPage').then((module) => ({ default: module.AdminAreaPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/not-found/NotFoundPage').then((module) => ({ default: module.NotFoundPage }))
);

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ErrorBoundary>
          <ToastProvider>
            <Routes>
              {/* Public routes */}
              <Route
                path={ROUTES.HOME}
                element={
                  <Suspense fallback={<PageLoader variant="fullscreen" label="Loading page..." />}>
                    <LandingPage />
                  </Suspense>
                }
              />

              {/* Guest-only authentication routes */}
              <Route element={<GuestRoute />}>
                <Route
                  element={
                    <Suspense fallback={<PageLoader variant="fullscreen" label="Loading page..." />}>
                      <Outlet />
                    </Suspense>
                  }
                >
                  <Route element={<AuthLayout />}>
                    <Route path={ROUTES.LOGIN} element={<LoginPage />} />
                    <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
                  </Route>
                </Route>
              </Route>

              {/* Authenticated application routes (AppShell stays mounted during chunk loads) */}
              <Route element={<ProtectedRoute />}>
                <Route
                  element={
                    <Suspense fallback={<PageLoader variant="section" label="Loading page..." />}>
                      <Outlet />
                    </Suspense>
                  }
                >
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
              </Route>

              {/* Not-found fallback */}
              <Route
                path="*"
                element={
                  <Suspense fallback={<PageLoader variant="fullscreen" label="Loading page..." />}>
                    <NotFoundPage />
                  </Suspense>
                }
              />
            </Routes>
          </ToastProvider>
        </ErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
