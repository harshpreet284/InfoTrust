import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export type SkeletonProps = HTMLAttributes<HTMLDivElement>;

/**
 * Lightweight, decorative skeleton placeholder using Evidence & Ink surface tokens.
 * Respects reduced-motion preferences and is hidden from assistive technology;
 * wrap async regions in a container with role="status" and an accessible label.
 */
export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'rounded-md border border-border/50 bg-surface motion-safe:animate-pulse motion-reduce:animate-none',
        className
      )}
      {...props}
    />
  );
}
