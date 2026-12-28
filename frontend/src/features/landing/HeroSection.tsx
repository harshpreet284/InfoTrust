import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Layers, ShieldCheck } from 'lucide-react';
import { ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';
import { HERO_SIGNAL_SOURCES } from './landing-content';

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="border-b border-border bg-background py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Copy column */}
        <div className="lg:col-span-6">
          <p className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-1 text-xs font-semibold uppercase tracking-wider text-foreground">
            Evidence-based claim review
          </p>

          <h1
            id="hero-heading"
            className="mt-5 text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl"
          >
            Transparent credibility assessment for textual claims
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-foreground/85 sm:text-lg">
            InfoTrust evaluates submitted claims by combining a fine-tuned classification model,
            external fact-check evidence, narrative recurrence context, and deterministic rule
            checks into an explainable assessment.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to={ROUTES.REGISTER}
              className={cn(
                'inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-transparent bg-primary px-5 text-sm font-medium text-primary-foreground shadow-xs',
                'transition-colors hover:bg-primary-700',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
              )}
            >
              Create an account
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to={ROUTES.LOGIN}
              className={cn(
                'inline-flex h-11 items-center justify-center rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground shadow-xs',
                'transition-colors hover:bg-surface',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
              )}
            >
              Log in
            </Link>
          </div>
        </div>

        {/* Architectural workflow card */}
        <div className="lg:col-span-6">
          <div
            aria-label="Credibility assessment architecture flow"
            className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3">
              <h2 className="text-sm font-semibold text-foreground">
                Credibility Assessment Flow
              </h2>
              <span className="text-xs font-medium text-muted-foreground">
                Four independent signals
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {HERO_SIGNAL_SOURCES.map((source) => {
                const Icon = source.icon;
                return (
                  <div
                    key={source.id}
                    className="flex items-start gap-3 rounded-lg border border-border bg-background p-3"
                  >
                    <div
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-secondary"
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium leading-snug text-foreground">
                        {source.label}
                      </p>
                      <p className="mt-0.5 text-xs text-foreground/75">{source.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-center py-2.5 text-secondary" aria-hidden="true">
              <ArrowDown className="h-4 w-4" />
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-primary/25 bg-primary px-4 py-3 text-primary-foreground">
              <Layers className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-snug">Hybrid Credibility Engine</p>
                <p className="text-xs text-primary-foreground/85">
                  Combines available evidence signals without relying on a single source
                </p>
              </div>
            </div>

            <div className="flex justify-center py-2.5 text-secondary" aria-hidden="true">
              <ArrowDown className="h-4 w-4" />
            </div>

            <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3">
              <ShieldCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-snug text-foreground">
                  Credibility Assessment and Explanation
                </p>
                <p className="text-xs text-foreground/80">
                  Verdict and breakdown reflecting actual evidence availability
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
