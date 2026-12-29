import { Layers, ListChecks } from 'lucide-react';
import { Alert, AlertDescription } from '../../components/ui/Alert';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import type { AnalysisExplanationData, ScoreBreakdownData } from '../../services/analysis.service';

export interface ExplainabilityPanelProps {
  explanation: AnalysisExplanationData;
  className?: string;
}

interface ContributionRowConfig {
  key: keyof ScoreBreakdownData;
  label: string;
}

const CONTRIBUTION_ROWS: readonly ContributionRowConfig[] = [
  { key: 'classification_model', label: 'AI classification model' },
  { key: 'fact_check', label: 'External fact-check evidence' },
  { key: 'narrative', label: 'Narrative activity' },
  { key: 'rule_engine', label: 'Rule-based checks' }
];

const INTERPRETATION_NOTE =
  'Automated model predictions and rule checks assist assessment and do not establish factual certainty on their own.';

function formatContribution(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 'Unavailable';
  }
  return value.toFixed(2);
}

export function ExplainabilityPanelSkeleton() {
  return (
    <Card role="status" aria-label="Loading explanation details...">
      <CardHeader>
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CONTRIBUTION_ROWS.map((row) => (
            <div key={row.key} className="rounded-lg border border-border bg-background p-4">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="mt-2 h-6 w-20" />
            </div>
          ))}
        </div>
        <div className="space-y-2.5 border-t border-border pt-4">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </CardContent>
    </Card>
  );
}

export function ExplainabilityPanel({ explanation, className }: ExplainabilityPanelProps) {
  const breakdown = explanation.score_breakdown;
  const reasoningItems = Array.isArray(explanation.reasoning)
    ? explanation.reasoning.filter((item) => typeof item === 'string' && item.trim().length > 0)
    : [];

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
          <CardTitle className="text-base">Explainability breakdown</CardTitle>
        </div>
        <CardDescription>
          Weighted signal contributions and reasoning returned by the analysis engine.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Component score contributions */}
        <section aria-labelledby="explainability-contributions-heading" className="space-y-3">
          <h4
            id="explainability-contributions-heading"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Component score contributions
          </h4>

          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CONTRIBUTION_ROWS.map(({ key, label }) => {
              const rawValue = breakdown ? breakdown[key] : null;
              const isNumeric = typeof rawValue === 'number' && Number.isFinite(rawValue);

              return (
                <div
                  key={key}
                  className="rounded-lg border border-border bg-background p-4 min-w-0"
                >
                  <dt className="text-xs font-medium text-foreground/75 break-words">{label}</dt>
                  <dd
                    className={
                      isNumeric
                        ? 'mt-1.5 text-lg font-semibold text-foreground tabular-nums'
                        : 'mt-1.5 text-sm font-medium text-foreground/75'
                    }
                  >
                    {formatContribution(rawValue)}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>

        {/* Deterministic reasoning statements */}
        <section
          aria-labelledby="explainability-reasoning-heading"
          className="space-y-3 border-t border-border pt-5"
        >
          <div className="flex items-center gap-2">
            <ListChecks className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <h4
              id="explainability-reasoning-heading"
              className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Assessment reasoning
            </h4>
          </div>

          {reasoningItems.length > 0 ? (
            <ul className="space-y-2.5 pl-5 text-sm leading-relaxed text-foreground list-disc marker:text-secondary">
              {reasoningItems.map((statement, index) => (
                <li key={`${index}-${statement.slice(0, 24)}`} className="break-words">
                  {statement}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No reasoning statements were returned for this analysis.
            </p>
          )}
        </section>

        {/* Neutral interpretation notice */}
        <Alert variant="info">
          <AlertDescription>{INTERPRETATION_NOTE}</AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
