import { TrendingUp } from 'lucide-react';
import type { DashboardTrendPoint } from '../../services/dashboard.service';

export interface CredibilityTrendChartProps {
  points: DashboardTrendPoint[];
  className?: string;
}

const CHART_WIDTH = 640;
const CHART_HEIGHT = 220;
const PADDING_LEFT = 42;
const PADDING_RIGHT = 20;
const PADDING_TOP = 18;
const PADDING_BOTTOM = 38;
const PLOT_WIDTH = CHART_WIDTH - PADDING_LEFT - PADDING_RIGHT;
const PLOT_HEIGHT = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;
const Y_TICKS = [0, 50, 100] as const;

function formatShortDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  }).format(parsed);
}

function getYCoordinate(score: number): number {
  const clamped = Math.min(100, Math.max(0, score));
  return PADDING_TOP + PLOT_HEIGHT * (1 - clamped / 100);
}

export function CredibilityTrendChart({ points, className }: CredibilityTrendChartProps) {
  const validPoints = Array.isArray(points)
    ? points.filter(
        (point) =>
          typeof point.date === 'string' &&
          point.date.trim().length > 0 &&
          typeof point.average_score === 'number' &&
          Number.isFinite(point.average_score) &&
          typeof point.count === 'number' &&
          Number.isInteger(point.count) &&
          point.count >= 0
      )
    : [];

  if (validPoints.length === 0) {
    return (
      <div
        className={
          className ??
          'flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background px-6 py-10 text-center'
        }
      >
        <div
          aria-hidden="true"
          className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-surface text-foreground/75"
        >
          <TrendingUp className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium text-foreground">No trend data available</p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-foreground/75">
          Completed analyses with credibility scores will appear here as daily UTC averages.
        </p>
      </div>
    );
  }

  const coords = validPoints.map((point, index) => {
    const x =
      validPoints.length === 1
        ? PADDING_LEFT + PLOT_WIDTH / 2
        : PADDING_LEFT + (index / (validPoints.length - 1)) * PLOT_WIDTH;
    const y = getYCoordinate(point.average_score);
    return { ...point, x, y };
  });

  const linePath = coords
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${(PADDING_TOP + PLOT_HEIGHT).toFixed(2)} L ${coords[0].x.toFixed(2)} ${(PADDING_TOP + PLOT_HEIGHT).toFixed(2)} Z`
      : '';

  const firstLabel = formatShortDate(coords[0].date);
  const lastLabel = formatShortDate(coords[coords.length - 1].date);
  const chartSummary =
    coords.length === 1
      ? `Daily average credibility score chart with 1 data point: ${coords[0].average_score.toFixed(1)} on ${firstLabel} UTC (${coords[0].count} ${coords[0].count === 1 ? 'analysis' : 'analyses'}).`
      : `Daily average credibility score chart with ${coords.length} days from ${firstLabel} to ${lastLabel} UTC.`;

  return (
    <div className={className}>
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          role="img"
          aria-label={chartSummary}
          className="h-auto w-full max-w-full"
        >
          {/* Horizontal gridlines & Y-axis ticks (0–100 scale) */}
          {Y_TICKS.map((tick) => {
            const y = getYCoordinate(tick);
            return (
              <g key={tick}>
                <line
                  x1={PADDING_LEFT}
                  y1={y}
                  x2={CHART_WIDTH - PADDING_RIGHT}
                  y2={y}
                  stroke="var(--border)"
                  strokeWidth={1}
                  strokeDasharray={tick === 50 ? '4 4' : undefined}
                />
                <text
                  x={PADDING_LEFT - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--muted-foreground)"
                  fontSize={11}
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Subtle area fill for multi-point line (neutral brand secondary colour) */}
          {areaPath && (
            <path d={areaPath} fill="var(--secondary)" fillOpacity={0.12} />
          )}

          {/* Trend line */}
          {coords.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="var(--secondary)"
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Data point markers */}
          {coords.map((point) => (
            <g key={point.date}>
              <circle
                cx={point.x}
                cy={point.y}
                r={coords.length === 1 ? 6 : 4}
                fill="var(--card)"
                stroke="var(--secondary)"
                strokeWidth={2.5}
              />
              {coords.length === 1 && (
                <text
                  x={point.x}
                  y={point.y < PADDING_TOP + 26 ? point.y + 22 : point.y - 14}
                  textAnchor="middle"
                  fill="var(--foreground)"
                  fontSize={12}
                  fontWeight={600}
                >
                  {point.average_score.toFixed(1)} ({point.count})
                </text>
              )}
            </g>
          ))}

          {/* X-axis date labels */}
          {coords.length === 1 ? (
            <text
              x={coords[0].x}
              y={CHART_HEIGHT - 12}
              textAnchor="middle"
              fill="var(--muted-foreground)"
              fontSize={11}
            >
              {firstLabel} (UTC)
            </text>
          ) : (
            <>
              <text
                x={coords[0].x}
                y={CHART_HEIGHT - 12}
                textAnchor="start"
                fill="var(--muted-foreground)"
                fontSize={11}
              >
                {firstLabel}
              </text>
              <text
                x={coords[coords.length - 1].x}
                y={CHART_HEIGHT - 12}
                textAnchor="end"
                fill="var(--muted-foreground)"
                fontSize={11}
              >
                {lastLabel}
              </text>
            </>
          )}
        </svg>
      </div>

      {/* Screen-reader-accessible data table */}
      <div className="sr-only">
        <table>
          <caption>Daily average credibility scores (UTC)</caption>
          <thead>
            <tr>
              <th scope="col">Date (UTC)</th>
              <th scope="col">Average score</th>
              <th scope="col">Completed analyses</th>
            </tr>
          </thead>
          <tbody>
            {validPoints.map((point) => (
              <tr key={point.date}>
                <td>{point.date}</td>
                <td>{point.average_score.toFixed(1)}</td>
                <td>{point.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
