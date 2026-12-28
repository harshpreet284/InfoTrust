import { Info } from 'lucide-react';
import { ASSESSMENT_LIMITATIONS, WORKFLOW_STEPS } from './landing-content';

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-b border-border bg-background py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Methodology
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            How InfoTrust evaluates a claim
          </h2>
          <p className="mt-3 text-base leading-relaxed text-foreground/85">
            Every submitted claim follows a structured, deterministic pipeline that keeps individual
            evidence sources distinct.
          </p>
        </div>

        <ol className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.step}
                className="flex items-start gap-4 rounded-xl border border-border bg-card p-5 shadow-xs"
              >
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground"
                  >
                    {item.step}
                  </span>
                  <Icon className="h-4 w-4 text-secondary" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold leading-snug text-foreground sm:text-base">
                      {item.title}
                    </h3>
                    {item.sourceLabel && (
                      <span className="inline-flex items-center rounded-md border border-border bg-background px-2 py-0.5 text-xs font-medium text-foreground">
                        {item.sourceLabel}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        <aside
          aria-labelledby="limitations-heading"
          className="mt-8 rounded-xl border border-info-border bg-info-subtle p-5 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-info" aria-hidden="true" />
            <div className="min-w-0">
              <h3 id="limitations-heading" className="text-sm font-semibold text-foreground">
                Important assessment principles
              </h3>
              <ul className="mt-2 grid grid-cols-1 gap-1.5 text-sm leading-relaxed text-foreground/90 sm:grid-cols-2">
                {ASSESSMENT_LIMITATIONS.map((note) => (
                  <li key={note} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary"
                    />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
