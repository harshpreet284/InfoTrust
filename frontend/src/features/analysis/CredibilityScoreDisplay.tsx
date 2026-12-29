import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '../../components/ui/Card';
import { cn } from '../../lib/utils';
import type { AnalysisSummaryData, VerdictType } from '../../services/analysis.service';
import { VerdictBadge } from './VerdictBadge';

export interface CredibilityScoreDisplayProps {
  summary: AnalysisSummaryData;
  className?: string;
}

const SVG_SIZE = 136;
const STROKE_WIDTH = 11;
const RADIUS = (SVG_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface VerdictBarColors {
  stroke: string;
  barClass: string;
}

const VERDICT_COLORS: Record<VerdictType, VerdictBarColors> = {
  CREDIBLE: {
    stroke: 'var(--verdict-credible)',
    barClass: 'bg-verdict-credible'
  },
  UNCERTAIN: {
    stroke: 'var(--verdict-uncertain)',
    barClass: 'bg-verdict-uncertain'
  },
  MISINFORMATION: {
    stroke: 'var(--verdict-misinformation)',
    barClass: 'bg-verdict-misinformation'
  }
};

const NEUTRAL_COLORS: VerdictBarColors = {
  stroke: 'var(--muted-foreground)',
  barClass: 'bg-muted-foreground'
};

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

export function CredibilityScoreDisplay({ summary, className }: CredibilityScoreDisplayProps) {
  const score = summary.credibility_score;
  const hasValidScore = typeof score === 'number' && Number.isFinite(score);
  const clampedScore = hasValidScore ? Math.min(100, Math.max(0, score)) : 0;
  const dashOffset = CIRCUMFERENCE * (1 - clampedScore / 100);
  const formattedScore = hasValidScore ? score.toFixed(1) : null;
  const colors = summary.verdict ? (VERDICT_COLORS[summary.verdict] ?? NEUTRAL_COLORS) : NEUTRAL_COLORS;
  const formattedTimestamp = formatTimestamp(summary.created_at);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-base">Assessment summary</CardTitle>
        <CardDescription>Completed {formattedTimestamp}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
          {/* Circular score meter — single accessible meter region when a numeric score exists */}
          {hasValidScore && formattedScore !== null ? (
            <div
              role="meter"
              aria-label="Credibility score"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={score}
              aria-valuetext={`${formattedScore} out of 100`}
              className="relative flex h-[136px] w-[136px] shrink-0 items-center justify-center"
            >
              <svg
                viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
                className="h-full w-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx={SVG_SIZE / 2}
                  cy={SVG_SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke="var(--surface)"
                  strokeWidth={STROKE_WIDTH}
                />
                {clampedScore > 0 && (
                  <circle
                    cx={SVG_SIZE / 2}
                    cy={SVG_SIZE / 2}
                    r={RADIUS}
                    fill="none"
                    stroke={colors.stroke}
                    strokeWidth={STROKE_WIDTH}
                    strokeLinecap="round"
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={dashOffset}
                    className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-500 motion-reduce:transition-none"
                  />
                )}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-bold leading-none tracking-tight text-foreground tabular-nums">
                  {formattedScore}
                </span>
                <span className="mt-1 text-xs font-medium text-muted-foreground tabular-nums">
                  / 100
                </span>
              </div>
            </div>
          ) : (
            <div className="relative flex h-[136px] w-[136px] shrink-0 items-center justify-center">
              <svg
                viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
                className="h-full w-full"
                aria-hidden="true"
              >
                <circle
                  cx={SVG_SIZE / 2}
                  cy={SVG_SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth={STROKE_WIDTH}
                  strokeDasharray="6 5"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-semibold leading-none text-foreground" aria-hidden="true">
                  —
                </span>
                <span className="mt-1 text-xs font-medium text-muted-foreground">
                  No score
                </span>
              </div>
            </div>
          )}

          {/* Verdict, numeric summary, and timestamp */}
          <div className="flex w-full min-w-0 flex-1 flex-col items-center gap-4 text-center sm:items-start sm:text-left">
            <div className="flex flex-col items-center gap-1.5 sm:items-start">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Final verdict
              </span>
              <VerdictBadge verdict={summary.verdict} />
            </div>

            <div className="w-full space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Credibility score
              </p>
              {hasValidScore && formattedScore !== null ? (
                <p className="text-lg font-semibold text-foreground tabular-nums">
                  {formattedScore} / 100
                </p>
              ) : (
                <p className="text-sm font-medium text-foreground">
                  Not available (insufficient evidence)
                </p>
              )}
            </div>

            <div className="w-full space-y-0.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Analysis timestamp
              </p>
              <p className="text-sm font-medium text-foreground">{formattedTimestamp}</p>
            </div>
          </div>
        </div>

        {/* Secondary horizontal scale indicator (decorative to avoid duplicate meter announcements) */}
        <div className="space-y-2 border-t border-border pt-4" aria-hidden="true">
          {hasValidScore ? (
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface">
              {clampedScore > 0 && (
                <div
                  className={cn(
                    'h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500 motion-reduce:transition-none',
                    colors.barClass
                  )}
                  style={{ width: `${clampedScore}%` }}
                />
              )}
            </div>
          ) : (
            <div className="h-2.5 w-full rounded-full border border-dashed border-border bg-background" />
          )}

          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground tabular-nums">
            <span>0</span>
            <span>50</span>
            <span>100</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
