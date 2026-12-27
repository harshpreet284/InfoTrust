import { Link } from 'react-router-dom';
import { BarChart3, FileText, SearchX } from 'lucide-react';
import { ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';
import { Button } from './Button';
import { EmptyState } from './EmptyState';

const LINK_BUTTON_CLASSES = cn(
  'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-transparent px-4 text-sm font-medium',
  'bg-primary text-primary-foreground shadow-xs transition-colors hover:bg-primary-700',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
);

export interface NoClaimsEmptyStateProps {
  title?: string;
  description?: string;
  actionLabel?: string;
  className?: string;
}

/**
 * Empty state shown when the authenticated user has not submitted any claims yet.
 */
export function NoClaimsEmptyState({
  title = 'No claims submitted yet',
  description = 'Submit a claim to begin an evidence-based credibility assessment.',
  actionLabel = 'Submit a claim',
  className
}: NoClaimsEmptyStateProps) {
  return (
    <EmptyState
      icon={<FileText className="h-6 w-6" aria-hidden="true" />}
      title={title}
      description={description}
      className={className}
      action={
        <Link to={ROUTES.SUBMIT_CLAIM} className={LINK_BUTTON_CLASSES}>
          {actionLabel}
        </Link>
      }
    />
  );
}

export interface NoSearchResultsEmptyStateProps {
  searchQuery?: string;
  onClearFilters?: () => void;
  title?: string;
  description?: string;
  clearLabel?: string;
  className?: string;
}

/**
 * Empty state shown when no items match the current search or filter criteria.
 * Renders the clear-filters button only when an `onClearFilters` callback is provided.
 */
export function NoSearchResultsEmptyState({
  searchQuery,
  onClearFilters,
  title = 'No matching claims found',
  description,
  clearLabel = 'Clear filters',
  className
}: NoSearchResultsEmptyStateProps) {
  const trimmedQuery = searchQuery?.trim();
  const resolvedDescription =
    description ??
    (trimmedQuery
      ? `No results match "${trimmedQuery}". Try a different search term or adjust your filters.`
      : 'No results match your current search or filter criteria. Try adjusting them.');

  return (
    <EmptyState
      icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
      title={title}
      description={resolvedDescription}
      className={className}
      action={
        onClearFilters ? (
          <Button variant="outline" onClick={onClearFilters}>
            {clearLabel}
          </Button>
        ) : undefined
      }
    />
  );
}

export type CompletedAnalysesActionTarget = 'history' | 'submit';

export interface NoCompletedAnalysesEmptyStateProps {
  actionTarget?: CompletedAnalysesActionTarget;
  title?: string;
  description?: string;
  actionLabel?: string;
  className?: string;
}

/**
 * Empty state shown when no completed analyses are available yet.
 * Does not treat pending, processing, or failed claims as completed analyses.
 */
export function NoCompletedAnalysesEmptyState({
  actionTarget,
  title = 'No completed analyses yet',
  description = 'Completed credibility assessments will appear here once claim analyses finish.',
  actionLabel,
  className
}: NoCompletedAnalysesEmptyStateProps) {
  const actionLink =
    actionTarget === 'history' ? (
      <Link to={ROUTES.HISTORY} className={LINK_BUTTON_CLASSES}>
        {actionLabel ?? 'View claim history'}
      </Link>
    ) : actionTarget === 'submit' ? (
      <Link to={ROUTES.SUBMIT_CLAIM} className={LINK_BUTTON_CLASSES}>
        {actionLabel ?? 'Submit a claim'}
      </Link>
    ) : undefined;

  return (
    <EmptyState
      icon={<BarChart3 className="h-6 w-6" aria-hidden="true" />}
      title={title}
      description={description}
      className={className}
      action={actionLink}
    />
  );
}
