import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { FormContainer } from '../../components/ui/FormContainer';
import { ValidationMessage } from '../../components/ui/ValidationMessage';
import { Button } from '../../components/ui/Button';
import { RegistrationSchema } from '../../schemas/auth.schema';
import type { RegistrationFormValues } from '../../schemas/auth.schema';
import { authService } from '../../services/auth.service';
import { normalizeApiError } from '../../lib/errors';
import { useToast } from '../../components/ui/ToastProvider';

export function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [rootError, setRootError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<RegistrationFormValues>({
    resolver: zodResolver(RegistrationSchema)
  });

  const onSubmit = async (data: RegistrationFormValues) => {
    setRootError(null);
    try {
      await authService.register(data);
      // Success: notify user via toast and navigate to login
      toast.success('Account created. Please sign in.');
      navigate('/login');
    } catch (error) {
      const normalized = normalizeApiError(error);

      if (
        (normalized.kind === 'conflict' || normalized.kind === 'validation') &&
        normalized.fieldErrors
      ) {
        let mappedField = false;
        for (const [field, messages] of Object.entries(normalized.fieldErrors)) {
          if (
            field === 'full_name' ||
            field === 'email' ||
            field === 'password' ||
            field === 'confirm_password'
          ) {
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
      title="Create an account"
      description="Join InfoTrust to start analyzing claims."
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {rootError && (
          <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm font-medium mb-4">
            {rootError}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="full_name">
            Full Name
          </label>
          <input
            id="full_name"
            type="text"
            placeholder="Jane Doe"
            autoComplete="name"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:outline-none transition-shadow ${
              errors.full_name
                ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
                : 'border-slate-300 focus:ring-primary-500 focus:border-primary-500'
            }`}
            disabled={isSubmitting}
            {...register('full_name')}
          />
          <ValidationMessage message={errors.full_name?.message} />
        </div>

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
            autoComplete="new-password"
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

        <div>
          <label
            className="block text-sm font-medium text-slate-700 mb-1"
            htmlFor="confirm_password"
          >
            Confirm Password
          </label>
          <input
            id="confirm_password"
            type="password"
            placeholder="••••••••"
            autoComplete="new-password"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:outline-none transition-shadow ${
              errors.confirm_password
                ? 'border-red-300 focus:ring-red-500 focus:border-red-500'
                : 'border-slate-300 focus:ring-primary-500 focus:border-primary-500'
            }`}
            disabled={isSubmitting}
            {...register('confirm_password')}
          />
          <ValidationMessage message={errors.confirm_password?.message} />
        </div>

        <Button
          type="submit"
          isLoading={isSubmitting}
          loadingText="Creating account..."
          className="w-full mt-2"
        >
          Create account
        </Button>

        <p className="text-center text-sm text-slate-600 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">
            Sign in
          </Link>
        </p>
      </form>
    </FormContainer>
  );
}
