import type { HTMLAttributes, ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../../lib/utils';

export type AlertVariant = 'default' | 'info' | 'success' | 'warning' | 'destructive';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  icon?: ReactNode;
  hideIcon?: boolean;
}

const VARIANT_CLASSES: Record<AlertVariant, string> = {
  default: 'bg-card text-foreground border-border',
  info: 'bg-info-subtle text-foreground border-info-border',
  success: 'bg-success-subtle text-foreground border-success-border',
  warning: 'bg-warning-subtle text-foreground border-warning-border',
  destructive: 'bg-destructive-subtle text-foreground border-destructive-border'
};

const ICON_COLOR_CLASSES: Record<AlertVariant, string> = {
  default: 'text-muted-foreground',
  info: 'text-info',
  success: 'text-success',
  warning: 'text-warning-foreground',
  destructive: 'text-destructive'
};

function DefaultAlertIcon({ variant }: { variant: AlertVariant }) {
  const iconClass = cn('h-4 w-4 shrink-0', ICON_COLOR_CLASSES[variant]);
  switch (variant) {
    case 'success':
      return <CheckCircle2 className={iconClass} aria-hidden="true" />;
    case 'warning':
      return <AlertTriangle className={iconClass} aria-hidden="true" />;
    case 'destructive':
      return <AlertCircle className={iconClass} aria-hidden="true" />;
    case 'info':
    case 'default':
    default:
      return <Info className={iconClass} aria-hidden="true" />;
  }
}

export function Alert({
  className,
  variant = 'default',
  icon,
  hideIcon = false,
  role,
  children,
  ...props
}: AlertProps) {
  const computedRole = role ?? (variant === 'destructive' || variant === 'warning' ? 'alert' : 'status');

  return (
    <div
      role={computedRole}
      className={cn(
        'flex w-full items-start gap-3 rounded-lg border p-4 text-sm leading-relaxed',
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    >
      {!hideIcon && (
        <span className="mt-0.5 shrink-0" aria-hidden="true">
          {icon ?? <DefaultAlertIcon variant={variant} />}
        </span>
      )}
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

export function AlertTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h5
      className={cn('mb-1 font-semibold leading-none tracking-tight text-foreground', className)}
      {...props}
    />
  );
}

export function AlertDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <div className={cn('text-sm leading-relaxed text-foreground/90', className)} {...props} />;
}
