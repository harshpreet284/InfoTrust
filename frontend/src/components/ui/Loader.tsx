import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export type LoaderSize = 'sm' | 'md' | 'lg';

export interface LoaderProps {
  size?: LoaderSize;
  label?: string;
  showLabel?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<LoaderSize, string> = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8'
};

export function Loader({
  size = 'md',
  label = 'Loading',
  showLabel = false,
  className
}: LoaderProps) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-2 text-secondary', className)}
    >
      <Loader2
        className={cn(
          'shrink-0 motion-safe:animate-spin motion-reduce:animate-none',
          SIZE_CLASSES[size]
        )}
        aria-hidden="true"
      />
      {showLabel ? (
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  );
}
