import type { ComponentType } from 'react';
import { HelpCircle, MinusCircle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { VerdictType } from '../../services/analysis.service';

export interface VerdictBadgeProps {
  verdict: VerdictType | null;
  className?: string;
}

interface VerdictPresentation {
  label: string;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  classes: string;
}

const VERDICT_PRESENTATION: Record<VerdictType, VerdictPresentation> = {
  CREDIBLE: {
    label: 'Likely Credible',
    icon: ShieldCheck,
    classes:
      'bg-verdict-credible-bg text-verdict-credible-foreground border-verdict-credible-border'
  },
  UNCERTAIN: {
    label: 'Uncertain',
    icon: HelpCircle,
    classes:
      'bg-verdict-uncertain-bg text-verdict-uncertain-foreground border-verdict-uncertain-border'
  },
  MISINFORMATION: {
    label: 'Likely Misinformation',
    icon: ShieldAlert,
    classes:
      'bg-verdict-misinformation-bg text-verdict-misinformation-foreground border-verdict-misinformation-border'
  }
};

const UNAVAILABLE_PRESENTATION: VerdictPresentation = {
  label: 'Unavailable',
  icon: MinusCircle,
  classes: 'bg-surface text-foreground border-border'
};

export function VerdictBadge({ verdict, className }: VerdictBadgeProps) {
  const presentation = verdict ? (VERDICT_PRESENTATION[verdict] ?? UNAVAILABLE_PRESENTATION) : UNAVAILABLE_PRESENTATION;
  const Icon = presentation.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm font-semibold leading-none whitespace-nowrap',
        presentation.classes,
        className
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
      <span>{presentation.label}</span>
    </span>
  );
}
