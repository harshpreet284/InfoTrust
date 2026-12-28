import type { LucideIcon } from 'lucide-react';
import {
  Cpu,
  FileSearch,
  FileText,
  GitCompare,
  History,
  Layers,
  Scale,
  SearchCheck,
  ShieldCheck
} from 'lucide-react';

export interface SignalSourceItem {
  id: string;
  label: string;
  detail: string;
  icon: LucideIcon;
}

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

export interface WorkflowStepItem {
  step: number;
  title: string;
  description: string;
  sourceLabel?: string;
  icon: LucideIcon;
}

export const HERO_SIGNAL_SOURCES: readonly SignalSourceItem[] = [
  {
    id: 'model',
    label: 'DeBERTa AI prediction',
    detail: 'Classifier signal & confidence',
    icon: Cpu
  },
  {
    id: 'fact-check',
    label: 'External fact-check evidence',
    detail: 'Published reviews when available',
    icon: SearchCheck
  },
  {
    id: 'narrative',
    label: 'Narrative Activity',
    detail: 'Recurring claim context',
    icon: GitCompare
  },
  {
    id: 'rules',
    label: 'Rule-based observations',
    detail: 'Deterministic heuristic checks',
    icon: Scale
  }
];

export const LANDING_FEATURES: readonly FeatureItem[] = [
  {
    id: 'hybrid-engine',
    title: 'Hybrid Credibility Assessment',
    description:
      'Combines multiple independent evidence signals instead of relying on a single automated model output to assess a submitted claim.',
    icon: Layers
  },
  {
    id: 'ai-classification',
    title: 'AI-based Misinformation Classification',
    description:
      'Uses a fine-tuned DeBERTa classification model to contribute one weighted prediction signal alongside other evidence sources.',
    icon: Cpu
  },
  {
    id: 'fact-check',
    title: 'External Fact-check Evidence',
    description:
      'Retrieves published reviews from external fact-checking sources when matching coverage exists, and clearly notes when none is found.',
    icon: SearchCheck
  },
  {
    id: 'narrative-activity',
    title: 'Narrative Activity Detection',
    description:
      'Examines whether similar or recurring claims have appeared previously to provide historical context alongside the assessment.',
    icon: GitCompare
  },
  {
    id: 'explainability',
    title: 'Explainability Panel',
    description:
      'Presents how each available signal contributed to the assessment, separating model predictions, fact-check findings, narrative context, and rule observations.',
    icon: FileSearch
  },
  {
    id: 'claim-history',
    title: 'Claim History',
    description:
      'Allows signed-in users to keep track of previously submitted claims, review their processing status, and revisit completed assessments.',
    icon: History
  }
];

export const WORKFLOW_STEPS: readonly WorkflowStepItem[] = [
  {
    step: 1,
    title: 'User submits a textual claim',
    description:
      'A user enters a plain-text claim for review, which is stored and prepared for structured credibility evaluation.',
    icon: FileText
  },
  {
    step: 2,
    title: 'The fine-tuned DeBERTa model produces an AI prediction',
    description:
      'The classification service analyzes the claim text and outputs a prediction and confidence value as one independent signal.',
    sourceLabel: 'ML Signal',
    icon: Cpu
  },
  {
    step: 3,
    title: 'External fact-check evidence is retrieved where available',
    description:
      'The platform queries external fact-check records for matching reviews; if none exist or the service is unavailable, the gap is recorded explicitly.',
    sourceLabel: 'External Evidence',
    icon: SearchCheck
  },
  {
    step: 4,
    title: 'Narrative Activity examines similar or recurring claims',
    description:
      'Historical claim records are compared to surface recurrence context and similarity metrics without treating repetition as proof.',
    sourceLabel: 'Historical Context',
    icon: GitCompare
  },
  {
    step: 5,
    title: 'Rule-based observations contribute to the assessment',
    description:
      'Deterministic heuristics inspect textual characteristics and supply transparent, reproducible observations.',
    sourceLabel: 'Rule Checks',
    icon: Scale
  },
  {
    step: 6,
    title: 'The Hybrid Credibility Engine combines available signals',
    description:
      'Available evidence signals are aggregated under configured weights into a credibility assessment, or marked insufficient when primary signals are absent.',
    sourceLabel: 'Aggregation',
    icon: Layers
  },
  {
    step: 7,
    title: 'The user reviews the final assessment and its explanation',
    description:
      'The resulting verdict, score (when calculable), and structured breakdown are presented clearly so each contributing factor can be inspected.',
    icon: ShieldCheck
  }
];

export const ASSESSMENT_LIMITATIONS: readonly string[] = [
  'The AI model alone does not determine the final verdict.',
  'Narrative similarity is not proof of misinformation.',
  'External fact-check evidence may be unavailable for some claims.',
  'Not all submitted claims receive a definitive answer.'
];
