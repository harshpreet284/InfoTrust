import { Link } from 'react-router-dom';
import { Logo } from '../../components/ui/Logo';
import { ROUTES } from '../../lib/routes';
import { cn } from '../../lib/utils';

const NAV_LINK_CLASSES = cn(
  'rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground/85 transition-colors',
  'hover:bg-surface hover:text-foreground',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
);

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          to={ROUTES.HOME}
          aria-label="InfoTrust home"
          className="min-w-0 shrink-0 rounded-md text-foreground [&_span]:hidden min-[360px]:[&_span]:inline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Logo />
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2">
          <a href="#features" className={cn(NAV_LINK_CLASSES, 'hidden md:inline-flex')}>
            Features
          </a>
          <a href="#how-it-works" className={cn(NAV_LINK_CLASSES, 'hidden md:inline-flex')}>
            How it works
          </a>

          <div className="ml-1 flex items-center gap-2">
            <Link
              to={ROUTES.LOGIN}
              className={cn(
                'inline-flex h-9 items-center justify-center rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground',
                'transition-colors hover:bg-surface',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
              )}
            >
              Log in
            </Link>
            <Link
              to={ROUTES.REGISTER}
              className={cn(
                'inline-flex h-9 items-center justify-center rounded-lg border border-transparent bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-xs',
                'transition-colors hover:bg-primary-700',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring whitespace-nowrap'
              )}
            >
              Register
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
