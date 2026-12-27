import { cn } from '../../lib/utils';
import { Loader } from './Loader';

export type PageLoaderVariant = 'fullscreen' | 'section';

export interface PageLoaderProps {
  variant?: PageLoaderVariant;
  label?: string;
  showLabel?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<PageLoaderVariant, string> = {
  fullscreen: 'min-h-screen w-full bg-background px-4',
  section: 'min-h-[40vh] w-full px-4 py-12'
};

/**
 * Reusable page- and section-level loading container.
 * Composes the accessible Loader primitive without timers or artificial delays.
 */
export function PageLoader({
  variant = 'section',
  label = 'Loading page...',
  showLabel = false,
  className
}: PageLoaderProps) {
  return (
    <div
      aria-busy="true"
      className={cn(
        'flex flex-col items-center justify-center',
        VARIANT_CLASSES[variant],
        className
      )}
    >
      <Loader size="lg" label={label} showLabel={showLabel} />
    </div>
  );
}
