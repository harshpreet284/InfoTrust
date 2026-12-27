import { useState } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { FormContainer } from '../../components/ui/FormContainer';
import { ValidationMessage } from '../../components/ui/ValidationMessage';
import { Button } from '../../components/ui/Button';
import { LoginSchema } from '../../schemas/auth.schema';
import type { LoginFormValues } from '../../schemas/auth.schema';
import { authService } from '../../services/auth.service';
import { tokenStorage } from '../../lib/token-storage';
import { useAuth } from '../../components/auth/AuthProvider';
import { resolvePostAuthRedirect } from '../../lib/routes';
import { normalizeApiError } from '../../lib/errors';

export function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setAuthenticatedUser } = useAuth();
  const successMessage = location.state?.message;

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
      {successMessage && !rootError && (
        <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm font-medium mb-6">
          {successMessage}
        </div>
      )}

      {rootError && (
        <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm font-medium mb-6">
          {rootError}
        </div>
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
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:outline-none transition-shadow ${
              errors.email
                ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
                : 'border-slate-300 focus:ring-primary-500 focus:border-primary-500'
            }`}
            disabled={isSubmitting}
            {...register('email')}
          />
          <ValidationMessage message={errors.email?.message} />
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
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:outline-none transition-shadow ${
              errors.password
                ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
                : 'border-slate-300 focus:ring-primary-500 focus:border-primary-500'
            }`}
            disabled={isSubmitting}
            {...register('password')}
          />
          <ValidationMessage message={errors.password?.message} />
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
