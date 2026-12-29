import { Calendar, ExternalLink, FileSearch, SearchX } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import type { FactCheckEvidenceData } from '../../services/analysis.service';

export interface FactCheckEvidencePanelProps {
  evidence: FactCheckEvidenceData;
  className?: string;
}

function getSafeExternalUrl(rawUrl: string | null | undefined): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function formatReviewDate(rawDate: string | null | undefined): string | null {
  if (typeof rawDate !== 'string') return null;
  const trimmed = rawDate.trim();
  if (!trimmed) return null;

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(parsed);
}

function getMatchCountBadge(matchesFound: number | null | undefined): {
  label: string;
  variant: 'muted' | 'info' | 'outline';
} {
  if (typeof matchesFound !== 'number' || !Number.isInteger(matchesFound) || matchesFound < 0) {
    return { label: 'Unavailable', variant: 'outline' };
  }
  if (matchesFound === 0) {
    return { label: '0 matches', variant: 'muted' };
  }
  if (matchesFound === 1) {
    return { label: '1 match', variant: 'info' };
  }
  return { label: `${matchesFound} matches`, variant: 'info' };
}

export function FactCheckEvidencePanelSkeleton() {
  return (
    <Card role="status" aria-label="Loading fact-check evidence...">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-5 w-24" />
        </div>
        <Skeleton className="h-4 w-64 max-w-full" />
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-lg border border-border bg-background p-4 space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="rounded-lg border border-border bg-background p-4 space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-24" />
        </div>
      </CardContent>
    </Card>
  );
}

export function FactCheckEvidencePanel({ evidence, className }: FactCheckEvidencePanelProps) {
  const matchesFound = evidence.matches_found;
  const isCountValid =
    typeof matchesFound === 'number' && Number.isInteger(matchesFound) && matchesFound >= 0;
  const badge = getMatchCountBadge(matchesFound);
  const summaryText =
    typeof evidence.summary === 'string' && evidence.summary.trim().length > 0
      ? evidence.summary.trim()
      : null;
  const sources = Array.isArray(evidence.sources) ? evidence.sources : [];

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileSearch className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
            <CardTitle className="text-base">External fact-check evidence</CardTitle>
          </div>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>
        <CardDescription>
          Independent third-party publisher reviews retrieved during analysis. Publisher ratings are
          shown verbatim and remain separate from the InfoTrust verdict.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {summaryText && (
          <p className="text-sm leading-relaxed text-foreground break-words">{summaryText}</p>
        )}

        {sources.length > 0 ? (
          <ul className="space-y-3">
            {sources.map((source, index) => {
              const safeUrl = getSafeExternalUrl(source.url);
              const formattedDate = formatReviewDate(source.review_date);

              return (
                <li
                  key={`${source.publisher}-${source.rating}-${index}`}
                  className="rounded-lg border border-border bg-background p-4 min-w-0"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="text-sm font-semibold text-foreground break-words">
                          {source.publisher}
                        </span>
                        <Badge variant="outline" className="max-w-full whitespace-normal break-words">
                          {source.rating}
                        </Badge>
                      </div>

                      {formattedDate && (
                        <p className="flex items-center gap-1.5 text-xs text-foreground/75">
                          <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Reviewed {formattedDate}</span>
                        </p>
                      )}
                    </div>

                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Read fact-check review by ${source.publisher} (opens in a new tab)`}
                        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap"
                      >
                        <span>View source</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex items-start gap-3 rounded-lg border border-dashed border-border bg-background p-4">
            <SearchX className="mt-0.5 h-4 w-4 shrink-0 text-foreground/75" aria-hidden="true" />
            <div className="min-w-0 space-y-1 text-sm">
              {!isCountValid ? (
                <p className="font-medium text-foreground">
                  Fact-check lookup was unavailable or not performed for this claim.
                </p>
              ) : matchesFound === 0 ? (
                <p className="font-medium text-foreground">
                  No matching external fact-check reviews were found for this claim.
                </p>
              ) : (
                <p className="font-medium text-foreground">
                  No external fact-check source entries are available to display.
                </p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
