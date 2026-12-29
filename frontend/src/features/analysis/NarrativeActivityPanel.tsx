import { Activity, CalendarClock, CircleDot, Info, SearchX } from 'lucide-react';
import { Alert, AlertDescription } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import type {
  NarrativeActivityData,
  NarrativeActivityLevel
} from '../../services/analysis.service';

export interface NarrativeActivityPanelProps {
  narrative: NarrativeActivityData;
  className?: string;
}

interface ParsedTimestamp {
  formatted: string;
  epoch: number;
}

const VALID_ACTIVITY_LEVELS: ReadonlySet<string> = new Set<NarrativeActivityLevel>([
  'LOW',
  'MEDIUM',
  'HIGH'
]);

const ACTIVITY_LEVEL_LABELS: Record<NarrativeActivityLevel, string> = {
  LOW: 'Low activity',
  MEDIUM: 'Medium activity',
  HIGH: 'High activity'
};

const CONTEXTUAL_NOTICE =
  'Narrative similarity is contextual information about related historical claims and does not establish whether a claim is true or false.';

function isValidMatchCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isValidSimilarity(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
}

function parseActivityLevel(value: unknown): NarrativeActivityLevel | null {
  if (typeof value === 'string' && VALID_ACTIVITY_LEVELS.has(value)) {
    return value as NarrativeActivityLevel;
  }
  return null;
}

function parseTimestamp(rawValue: string | null | undefined): ParsedTimestamp | null {
  if (typeof rawValue !== 'string') return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const parsed = new Date(trimmed);
  const epoch = parsed.getTime();
  if (Number.isNaN(epoch)) return null;

  const formatted = new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(parsed);

  return { formatted, epoch };
}

export function NarrativeActivityPanelSkeleton() {
  return (
    <Card role="status" aria-label="Loading narrative activity...">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-5 w-24" />
        </div>
        <Skeleton className="h-4 w-72 max-w-full" />
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-background p-4 space-y-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-7 w-36" />
          </div>
          <div className="rounded-lg border border-border bg-background p-4 space-y-2">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-2.5 w-full rounded-full" />
          </div>
        </div>
        <div className="rounded-lg border border-border bg-background p-4 space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
      </CardContent>
    </Card>
  );
}

export function NarrativeActivityPanel({ narrative, className }: NarrativeActivityPanelProps) {
  const hasValidCount = isValidMatchCount(narrative.similar_claims);
  const similarClaims = hasValidCount ? narrative.similar_claims : null;
  const hasValidSimilarity = isValidSimilarity(narrative.highest_similarity);
  const similarity = hasValidSimilarity ? narrative.highest_similarity : null;
  const clampedSimilarity = similarity !== null ? Math.min(100, Math.max(0, similarity)) : 0;
  const activityLevel = parseActivityLevel(narrative.activity_level);
  const firstSeen = parseTimestamp(narrative.first_seen);
  const latestOccurrence = parseTimestamp(narrative.latest_occurrence);
  const isSingleOccurrenceTimestamp =
    firstSeen !== null && latestOccurrence !== null && firstSeen.epoch === latestOccurrence.epoch;

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
            <CardTitle className="text-base">Narrative activity</CardTitle>
          </div>
          {activityLevel && (
            <Badge variant="muted">{ACTIVITY_LEVEL_LABELS[activityLevel]}</Badge>
          )}
        </div>
        <CardDescription>
          Reflects similarity against a bounded set of recent completed claims.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Unavailable state */}
        {!hasValidCount || similarClaims === null ? (
          <div className="flex items-start gap-3 rounded-lg border border-dashed border-border bg-background p-4">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-foreground/75" aria-hidden="true" />
            <div className="min-w-0 space-y-1 text-sm">
              <p className="font-medium text-foreground">Narrative activity unavailable</p>
              <p className="text-foreground/75">
                Narrative similarity information was unavailable or not performed for this claim.
              </p>
            </div>
          </div>
        ) : similarClaims === 0 ? (
          /* Zero-match state (successful lookup, not an error) */
          <div className="flex items-start gap-3 rounded-lg border border-dashed border-border bg-background p-4">
            <SearchX className="mt-0.5 h-4 w-4 shrink-0 text-foreground/75" aria-hidden="true" />
            <div className="min-w-0 space-y-1 text-sm">
              <p className="font-semibold text-foreground tabular-nums">0 similar claims</p>
              <p className="text-foreground/75">
                The historical narrative lookup completed without finding matching completed claims.
              </p>
            </div>
          </div>
        ) : (
          /* Positive-match visualization */
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Similar claim count KPI tile */}
              <div className="rounded-lg border border-border bg-background p-4 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground/75">
                  Similar claims
                </p>
                <p className="mt-2 flex flex-wrap items-baseline gap-1.5 text-foreground">
                  <span className="text-2xl font-bold leading-none tracking-tight tabular-nums">
                    {similarClaims}
                  </span>
                  <span className="text-sm font-medium text-foreground/75">
                    {similarClaims === 1 ? 'similar claim' : 'similar claims'}
                  </span>
                </p>
              </div>

              {/* Highest similarity visual meter (0–100 percentage scale, neutral brand colour) */}
              <div className="rounded-lg border border-border bg-background p-4 min-w-0 space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground/75">
                    Highest similarity
                  </p>
                  {similarity !== null ? (
                    <span className="text-lg font-bold leading-none text-foreground tabular-nums">
                      {similarity.toFixed(1)}%
                    </span>
                  ) : (
                    <span className="text-sm font-medium text-foreground/75">Unavailable</span>
                  )}
                </div>

                {similarity !== null ? (
                  <div className="space-y-1.5">
                    <div
                      role="meter"
                      aria-label="Highest similarity"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={similarity}
                      aria-valuetext={`${similarity.toFixed(1)}%`}
                      className="h-2.5 w-full overflow-hidden rounded-full bg-surface"
                    >
                      {clampedSimilarity > 0 && (
                        <div
                          className="h-full rounded-full bg-secondary motion-safe:transition-[width] motion-safe:duration-500 motion-reduce:transition-none"
                          style={{ width: `${clampedSimilarity}%` }}
                        />
                      )}
                    </div>
                    <div
                      className="flex items-center justify-between text-xs font-medium text-foreground/75 tabular-nums"
                      aria-hidden="true"
                    >
                      <span>0%</span>
                      <span>50%</span>
                      <span>100%</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-foreground/75">
                    Similarity score was not provided for this lookup.
                  </p>
                )}
              </div>
            </div>

            {/* Occurrence timeline */}
            <div className="rounded-lg border border-border bg-background p-4 space-y-3">
              <div className="flex items-center gap-2">
                <CalendarClock
                  className="h-4 w-4 shrink-0 text-foreground/75"
                  aria-hidden="true"
                />
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground/75">
                  Occurrence timeline
                </p>
              </div>

              {firstSeen === null && latestOccurrence === null ? (
                <p className="text-sm text-foreground/75">Occurrence dates unavailable.</p>
              ) : isSingleOccurrenceTimestamp && firstSeen !== null ? (
                <div className="flex items-center gap-2.5 text-sm text-foreground">
                  <CircleDot className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground/75">
                      First &amp; latest occurrence
                    </p>
                    <p className="font-medium break-words">{firstSeen.formatted}</p>
                  </div>
                </div>
              ) : firstSeen !== null && latestOccurrence !== null ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0 shrink-0">
                    <p className="text-xs font-medium text-foreground/75">First seen</p>
                    <p className="text-sm font-medium text-foreground break-words">
                      {firstSeen.formatted}
                    </p>
                  </div>

                  <div
                    aria-hidden="true"
                    className="hidden h-px flex-1 bg-border sm:block"
                  />

                  <div className="min-w-0 shrink-0 sm:text-right">
                    <p className="text-xs font-medium text-foreground/75">Latest occurrence</p>
                    <p className="text-sm font-medium text-foreground break-words">
                      {latestOccurrence.formatted}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground/75">First seen</p>
                    <p className="text-sm font-medium text-foreground break-words">
                      {firstSeen ? firstSeen.formatted : 'Unavailable'}
                    </p>
                  </div>
                  <div className="min-w-0 sm:text-right">
                    <p className="text-xs font-medium text-foreground/75">Latest occurrence</p>
                    <p className="text-sm font-medium text-foreground break-words">
                      {latestOccurrence ? latestOccurrence.formatted : 'Unavailable'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Neutral contextual notice */}
        <Alert variant="info">
          <AlertDescription>{CONTEXTUAL_NOTICE}</AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
