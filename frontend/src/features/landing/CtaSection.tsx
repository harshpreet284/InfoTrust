import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';

export function CtaSection() {
  return (
    <section aria-labelledby="cta-heading" className="bg-primary py-14 text-primary-foreground sm:py-16">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
        <div className="max-w-2xl">
          <h2
            id="cta-heading"
            className="text-2xl font-bold tracking-tight text-primary-foreground sm:text-3xl"
          >
            Start evaluating claims with InfoTrust
          </h2>
          <p className="mt-3 text-base leading-relaxed text-primary-foreground/85">
            Create an account to submit claims and review structured, evidence-based credibility
            assessments inside your workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to={ROUTES.REGISTER}
            className={cn(
              'inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-transparent bg-background px-5 text-sm font-medium text-foreground shadow-xs',
              'transition-colors hover:bg-surface',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap'
            )}
          >
            Register
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
          <Link
            to={ROUTES.LOGIN}
            className={cn(
              'inline-flex h-11 items-center justify-center rounded-lg border border-primary-foreground/40 bg-transparent px-5 text-sm font-medium text-primary-foreground',
              'transition-colors hover:bg-primary-foreground/10',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent whitespace-nowrap'
            )}
          >
            Log in
          </Link>
        </div>
      </div>
    </section>
  );
}
