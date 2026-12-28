import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { LANDING_FEATURES } from './landing-content';

export function FeaturesSection() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="border-b border-border bg-surface/45 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Capabilities
          </p>
          <h2
            id="features-heading"
            className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Built around independent signals and transparent reasoning
          </h2>
          <p className="mt-3 text-base leading-relaxed text-foreground/85">
            Each component in InfoTrust serves a distinct analytical role so assessments remain
            auditable rather than opaque.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {LANDING_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.id} className="h-full transition-colors hover:border-secondary/50">
                <CardHeader>
                  <div
                    aria-hidden="true"
                    className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-primary"
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-base">{feature.title}</CardTitle>
                  <CardDescription className="mt-1">{feature.description}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
