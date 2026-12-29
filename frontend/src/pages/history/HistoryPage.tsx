import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  FilePlus2,
  Search,
  X
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import {
  NoClaimsEmptyState,
  NoSearchResultsEmptyState
} from '../../components/ui/EmptyStatePresets';
import { ErrorState } from '../../components/ui/ErrorState';
import { Input } from '../../components/ui/Input';
import { Skeleton } from '../../components/ui/Skeleton';
import { VerdictBadge } from '../../features/analysis/VerdictBadge';
import { normalizeApiError } from '../../lib/errors';
import type { NormalizedApiError } from '../../lib/errors';
import { getClaimDetailPath, ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';
import type { VerdictType } from '../../services/analysis.service';
import { claimsService } from '../../services/claims.service';
import type {
  ClaimHistoryItem,
  ClaimHistoryOrdering,
  ClaimHistoryResponse,
  ClaimStatus
} from '../../services/claims.service';

const PAGE_SIZE = 10;

const STATUS_BADGE_CLASSES: Record<ClaimStatus, string> = {
  PENDING: 'bg-status-pending-bg text-status-pending-foreground border-status-pending-border',
  PROCESSING:
    'bg-status-processing-bg text-status-processing-foreground border-status-processing-border',
  COMPLETED:
    'bg-status-completed-bg text-status-completed-foreground border-status-completed-border',
  FAILED: 'bg-status-failed-bg text-status-failed-foreground border-status-failed-border'
};

const STATUS_LABELS: Record<ClaimStatus, string> = {
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  COMPLETED: 'Completed',
  FAILED: 'Failed'
};

const ORDERING_OPTIONS: readonly { value: ClaimHistoryOrdering; label: string }[] = [
  { value: '-created_at', label: 'Newest first' },
  { value: 'created_at', label: 'Oldest first' },
  { value: '-credibility_score', label: 'Highest score' },
  { value: 'credibility_score', label: 'Lowest score' },
  { value: '-status', label: 'Status (Z–A)' },
  { value: 'status', label: 'Status (A–Z)' }
];

const SELECT_CLASSES = cn(
  'flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs',
  'transition-colors hover:border-foreground/40',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  'disabled:cursor-not-allowed disabled:opacity-50'
);

const PRIMARY_LINK_CLASSES = cn(
  'inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-transparent bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs',
  'transition-colors hover:bg-primary-700',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
);

const DETAIL_LINK_CLASSES = cn(
  'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground shadow-xs',
  'transition-colors hover:bg-surface',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
);

function formatTimestamp(isoValue: string | null | undefined): string {
  if (!isoValue) return 'Unavailable';
  const parsed = new Date(isoValue);
  if (Number.isNaN(parsed.getTime())) return 'Unavailable';

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(parsed);
}

function formatScore(score: number | null | undefined): string {
  if (typeof score !== 'number' || !Number.isFinite(score)) {
    return 'Unavailable';
  }
  return `${score.toFixed(1)} / 100`;
}

function HistoryListSkeleton() {
  return (
    <div role="status" aria-label="Loading claim history..." className="space-y-3">
      {[0, 1, 2].map((index) => (
        <Card key={index}>
          <CardContent className="p-5 space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-6 w-28" />
                <Skeleton className="h-5 w-24" />
              </div>
              <Skeleton className="h-9 w-32" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ClaimHistoryRow({ item }: { item: ClaimHistoryItem }) {
  const statusClasses = STATUS_BADGE_CLASSES[item.status] ?? 'bg-surface text-foreground border-border';
  const statusLabel = STATUS_LABELS[item.status] ?? item.status;
  const hasScore = typeof item.credibility_score === 'number' && Number.isFinite(item.credibility_score);

  return (
    <article className="rounded-xl border border-border bg-card p-4 shadow-xs transition-colors hover:border-foreground/25 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-3">
          <p className="line-clamp-2 break-words text-sm font-medium leading-relaxed text-foreground sm:text-base">
            {item.claim_text}
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
            <Badge className={statusClasses}>{statusLabel}</Badge>
            <VerdictBadge verdict={item.verdict} />
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className="text-foreground/75">Score:</span>
              <span
                className={
                  hasScore
                    ? 'font-semibold text-foreground tabular-nums'
                    : 'font-medium text-foreground/75'
                }
              >
                {formatScore(item.credibility_score)}
              </span>
            </span>
          </div>

          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Submitted {formatTimestamp(item.created_at)}</span>
          </p>
        </div>

        <Link
          to={getClaimDetailPath(item.id)}
          className={cn(DETAIL_LINK_CLASSES, 'self-start')}
        >
          <span>View analysis</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function HistoryPage() {
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ClaimStatus | ''>('');
  const [verdictFilter, setVerdictFilter] = useState<VerdictType | ''>('');
  const [ordering, setOrdering] = useState<ClaimHistoryOrdering>('-created_at');
  const [page, setPage] = useState(1);
  const [retryNonce, setRetryNonce] = useState(0);

  const [data, setData] = useState<ClaimHistoryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<NormalizedApiError | null>(null);

  const activeRequestIdRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const requestId = activeRequestIdRef.current + 1;
    activeRequestIdRef.current = requestId;

    const isStale = () => !isMountedRef.current || activeRequestIdRef.current !== requestId;

    const fetchHistory = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await claimsService.getClaimHistory({
          page,
          page_size: PAGE_SIZE,
          ordering,
          search: appliedSearch || undefined,
          status: statusFilter || undefined,
          verdict: verdictFilter || undefined
        });

        if (isStale()) return;
        setData(response);
        setError(null);
      } catch (err) {
        if (isStale()) return;
        const normalized = normalizeApiError(err);
        if (normalized.kind === 'unauthorized') {
          // Handled centrally by Axios refresh interceptor and AuthProvider redirect
          return;
        }
        setData(null);
        setError(normalized);
      } finally {
        if (!isStale()) {
          setIsLoading(false);
        }
      }
    };

    void fetchHistory();
  }, [page, appliedSearch, statusFilter, verdictFilter, ordering, retryNonce]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextSearch = searchInput.trim();
    if (nextSearch === appliedSearch && page === 1) {
      return;
    }
    setAppliedSearch(nextSearch);
    setPage(1);
  };

  const handleClearSearchInput = () => {
    setSearchInput('');
    if (appliedSearch !== '') {
      setAppliedSearch('');
      setPage(1);
    }
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value as ClaimStatus | '');
    setPage(1);
  };

  const handleVerdictChange = (value: string) => {
    setVerdictFilter(value as VerdictType | '');
    setPage(1);
  };

  const handleOrderingChange = (value: string) => {
    setOrdering(value as ClaimHistoryOrdering);
    setPage(1);
  };

  const handleClearFilters = useCallback(() => {
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('');
    setVerdictFilter('');
    setOrdering('-created_at');
    setPage(1);
  }, []);

  const handleRetry = useCallback(() => {
    setRetryNonce((prev) => prev + 1);
  }, []);

  const handlePreviousPage = () => {
    if (!data || data.previous === null || page <= 1) return;
    setPage((prev) => Math.max(1, prev - 1));
  };

  const handleNextPage = () => {
    if (!data || data.next === null) return;
    setPage((prev) => prev + 1);
  };

  const hasActiveFilters = Boolean(appliedSearch || statusFilter || verdictFilter);
  const results = data?.results ?? [];
  const totalCount = data?.count ?? 0;
  const startIndex = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endIndex = totalCount === 0 ? 0 : Math.min(startIndex + results.length - 1, totalCount);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Claim History
          </h1>
          <p className="text-sm text-foreground/75">
            Browse your previously submitted claims and open any completed analysis.
          </p>
        </div>

        <Link to={ROUTES.SUBMIT_CLAIM} className={PRIMARY_LINK_CLASSES}>
          <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Submit a claim</span>
        </Link>
      </div>

      {/* Search, filter, and sort controls */}
      <Card>
        <CardContent className="p-4 sm:p-5 space-y-4">
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="history-search" className="sr-only">
                Search submitted claims
              </label>
              <Input
                id="history-search"
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by claim text or date (YYYY-MM-DD)..."
                className="pr-9"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearchInput}
                  aria-label="Clear search text"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <Button
              type="submit"
              variant="secondary"
              leftIcon={<Search className="h-4 w-4" />}
              className="shrink-0"
            >
              Search
            </Button>
          </form>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="history-status-filter"
                className="block text-xs font-medium text-foreground/75"
              >
                Status
              </label>
              <select
                id="history-status-filter"
                value={statusFilter}
                onChange={(event) => handleStatusChange(event.target.value)}
                className={SELECT_CLASSES}
              >
                <option value="">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="PROCESSING">Processing</option>
                <option value="COMPLETED">Completed</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="history-verdict-filter"
                className="block text-xs font-medium text-foreground/75"
              >
                Verdict
              </label>
              <select
                id="history-verdict-filter"
                value={verdictFilter}
                onChange={(event) => handleVerdictChange(event.target.value)}
                className={SELECT_CLASSES}
              >
                <option value="">All verdicts</option>
                <option value="CREDIBLE">Likely Credible</option>
                <option value="UNCERTAIN">Uncertain</option>
                <option value="MISINFORMATION">Likely Misinformation</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="history-sort"
                className="block text-xs font-medium text-foreground/75"
              >
                Sort by
              </label>
              <select
                id="history-sort"
                value={ordering}
                onChange={(event) => handleOrderingChange(event.target.value)}
                className={SELECT_CLASSES}
              >
                {ORDERING_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(hasActiveFilters || verdictFilter) && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              {verdictFilter ? (
                <p className="text-muted-foreground">
                  Claims without a verdict are excluded while a verdict filter is active.
                </p>
              ) : (
                <span />
              )}

              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={handleClearFilters}>
                  Clear filters
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results region */}
      {isLoading && <HistoryListSkeleton />}

      {!isLoading && error && (
        <ErrorState
          variant="card"
          kind={error.kind}
          title="Could not load claim history"
          message={error.message}
          onRetry={error.isRetryable ? handleRetry : undefined}
        />
      )}

      {!isLoading && !error && results.length === 0 && (
        hasActiveFilters ? (
          <NoSearchResultsEmptyState
            searchQuery={appliedSearch || undefined}
            onClearFilters={handleClearFilters}
          />
        ) : (
          <NoClaimsEmptyState />
        )
      )}

      {!isLoading && !error && results.length > 0 && (
        <div className="space-y-4">
          <ul className="space-y-3" aria-label="Submitted claims">
            {results.map((item) => (
              <li key={item.id}>
                <ClaimHistoryRow item={item} />
              </li>
            ))}
          </ul>

          {/* Pagination bar */}
          <nav
            aria-label="Claim history pagination"
            className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:flex-row"
          >
            <p className="text-xs font-medium text-muted-foreground tabular-nums sm:text-sm">
              Showing {startIndex}–{endIndex} of {totalCount}
            </p>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePreviousPage}
                disabled={data?.previous === null || page <= 1}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleNextPage}
                disabled={data?.next === null}
                rightIcon={<ChevronRight className="h-4 w-4" />}
              >
                Next
              </Button>
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
