import { Link } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { LogoutButton } from '../auth/LogoutButton';
import { ROUTES } from '../../lib/routes';

interface HeaderProps {
  userDisplayName: string | null;
  isMobileMenuOpen: boolean;
  onOpenMobileMenu: () => void;
}

export function Header({
  userDisplayName,
  isMobileMenuOpen,
  onOpenMobileMenu
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-border bg-card px-3 sm:gap-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-surface lg:hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <Link
          to={ROUTES.DASHBOARD}
          aria-label="InfoTrust dashboard"
          className="min-w-0 rounded-md text-foreground lg:hidden [&_span]:hidden min-[360px]:[&_span]:inline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Logo />
        </Link>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {userDisplayName && (
          <span className="hidden sm:inline-block max-w-48 truncate text-sm font-medium text-muted-foreground">
            {userDisplayName}
          </span>
        )}
        <LogoutButton />
      </div>
    </header>
  );
}
