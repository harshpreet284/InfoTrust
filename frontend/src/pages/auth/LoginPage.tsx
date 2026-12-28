import { useState } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { FormContainer } from '../../components/ui/FormContainer';
import { ValidationMessage } from '../../components/ui/ValidationMessage';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { LoginSchema } from '../../schemas/auth.schema';
import type { LoginFormValues } from '../../schemas/auth.schema';
import { authService } from '../../services/auth.service';
import { tokenStorage } from '../../lib/token-storage';
import { useAuth } from '../../components/auth/AuthProvider';
import { resolvePostAuthRedirect } from '../../lib/routes';
import { normalizeApiError } from '../../lib/errors';
import { useToast } from '../../components/ui/ToastProvider';

export function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setAuthenticatedUser } = useAuth();
  const toast = useToast();

  const [rootError, setRootError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<LoginFormValues>({
    resolver: zodResolver(LoginSchema)
  });

  const onSubmit = async (data: LoginFormValues) => {
    setRootError(null);
    try {
      const response = await authService.login(data);
      // Success: store tokens and explicitly start a new session epoch
      tokenStorage.setTokens(response.data.access_token, response.data.refresh_token, true);

      // Tell context about the new user session
      setAuthenticatedUser(response.data.user);

      // Notify user immediately before navigating
      toast.success('Signed in successfully.');

      // Redirect to the originally requested URL or dashboard
      const from = resolvePostAuthRedirect(location.state);
      navigate(from, { replace: true });
    } catch (error) {
      const normalized = normalizeApiError(error);

      if (normalized.kind === 'validation' && normalized.fieldErrors) {
        let mappedField = false;
        for (const [field, messages] of Object.entries(normalized.fieldErrors)) {
          if (field === 'email' || field === 'password') {
            setError(field, { type: 'server', message: messages[0] });
            mappedField = true;
          }
        }
        if (mappedField) {
          return;
        }
      }

      setRootError(normalized.message);
    }
  };

  return (
    <FormContainer
      title="Welcome back"
      description="Enter your credentials to access your account."
    >
      {rootError && (
        <Alert variant="destructive" className="mb-6">
          {rootError}
        </Alert>
      )}

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="email">
            Email address
          </label>
          <input
            id="email"
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            required
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            className={`w-full px-4 py-2 border rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 ${
              errors.email
                ? 'border-destructive focus-visible:outline-destructive'
                : 'border-input focus-visible:outline-ring'
            }`}
            disabled={isSubmitting}
            {...register('email')}
          />
          <ValidationMessage id="login-email-error" message={errors.email?.message} />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            required
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
            className={`w-full px-4 py-2 border rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 ${
              errors.password
                ? 'border-destructive focus-visible:outline-destructive'
                : 'border-input focus-visible:outline-ring'
            }`}
            disabled={isSubmitting}
            {...register('password')}
          />
          <ValidationMessage id="login-password-error" message={errors.password?.message} />
        </div>

        <Button
          type="submit"
          isLoading={isSubmitting}
          loadingText="Signing in..."
          className="w-full mt-2"
        >
          Sign in
        </Button>

        <p className="text-center text-sm text-slate-600 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="font-medium text-primary-600 hover:text-primary-500">
            Register now
          </Link>
        </p>
      </form>
    </FormContainer>
  );
}
