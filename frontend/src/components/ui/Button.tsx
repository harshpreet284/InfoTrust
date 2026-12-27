import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'outline'
  | 'ghost'
  | 'destructive';

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary-700 border border-transparent',
  secondary: 'bg-secondary text-secondary-foreground hover:opacity-92 border border-transparent',
  accent: 'bg-accent text-accent-foreground hover:opacity-92 border border-transparent',
  outline: 'bg-card text-foreground border border-border hover:bg-surface',
  ghost: 'bg-transparent text-foreground border border-transparent hover:bg-surface',
  destructive:
    'bg-destructive text-destructive-foreground hover:opacity-92 border border-transparent'
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-md',
  md: 'h-10 px-4 text-sm gap-2 rounded-lg',
  lg: 'h-11 px-6 text-base gap-2 rounded-lg',
  icon: 'h-10 w-10 p-0 rounded-lg'
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  isLoading = false,
  loadingText,
  disabled,
  leftIcon,
  rightIcon,
  children,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-colors shadow-xs',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        'disabled:opacity-60 disabled:cursor-not-allowed',
        'whitespace-nowrap cursor-pointer',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2
            className="h-4 w-4 shrink-0 motion-safe:animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          {loadingText ?? children}
        </>
      ) : (
        <>
          {leftIcon && <span className="inline-flex shrink-0" aria-hidden="true">{leftIcon}</span>}
          {children}
          {rightIcon && <span className="inline-flex shrink-0" aria-hidden="true">{rightIcon}</span>}
        </>
      )}
    </button>
  );
}
