import { Link } from 'react-router-dom';
import { Logo } from '../ui/Logo';
import { NavLinks } from './NavLinks';
import { ROUTES } from '../../lib/routes';

interface SidebarProps {
  isAdmin: boolean;
}

export function Sidebar({ isAdmin }: SidebarProps) {
  return (
    <aside
      aria-label="Sidebar"
      className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-border bg-card"
    >
      <div className="flex h-16 items-center border-b border-border px-5">
        <Link
          to={ROUTES.DASHBOARD}
          className="rounded-md text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Logo />
        </Link>
      </div>
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-5">
        <NavLinks isAdmin={isAdmin} />
      </nav>
    </aside>
  );
}
