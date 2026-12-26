import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/utils';

export type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'accent'
  | 'outline'
  | 'muted'
  | 'success'
  | 'warning'
  | 'destructive'
  | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-primary text-primary-foreground border-transparent',
  secondary: 'bg-secondary text-secondary-foreground border-transparent',
  accent: 'bg-accent text-accent-foreground border-transparent',
  outline: 'bg-transparent text-foreground border-border',
  muted: 'bg-surface text-foreground border-border',
  success: 'bg-success-subtle text-verdict-credible-foreground border-success-border',
  warning: 'bg-warning-subtle text-warning-foreground border-warning-border',
  destructive: 'bg-destructive-subtle text-verdict-misinformation-foreground border-destructive-border',
  info: 'bg-info-subtle text-status-processing-foreground border-info-border'
};

/**
 * Generic visual badge primitive.
 * Credibility verdict semantics should live in a dedicated feature component
 * so colour is always paired with canonical verdict text and icons.
 */
export function Badge({ className, variant = 'default', icon, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium leading-tight',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {icon && (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}
