import { Link } from 'react-router-dom';
import { Logo } from '../../components/ui/Logo';
import { ROUTES } from '../../lib/routes';

const FOOTER_LINK_CLASSES =
  'rounded-sm text-sm text-foreground/85 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export function LandingFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-start">
          <div className="max-w-sm">
            <Link
              to={ROUTES.HOME}
              className="inline-flex rounded-md text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Logo />
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Hybrid credibility assessment platform combining classification modeling, external
              fact-check evidence, narrative context, and deterministic rules.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-8 gap-y-3">
            <a href="#features" className={FOOTER_LINK_CLASSES}>
              Features
            </a>
            <a href="#how-it-works" className={FOOTER_LINK_CLASSES}>
              How it works
            </a>
            <Link to={ROUTES.LOGIN} className={FOOTER_LINK_CLASSES}>
              Log in
            </Link>
            <Link to={ROUTES.REGISTER} className={FOOTER_LINK_CLASSES}>
              Register
            </Link>
          </nav>
        </div>

        <div className="mt-8 border-t border-border pt-6 text-xs text-muted-foreground">
          &copy; {currentYear} InfoTrust — Credibility Assessment Platform.
        </div>
      </div>
    </footer>
  );
}
