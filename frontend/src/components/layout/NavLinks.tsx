import { NavLink } from 'react-router-dom';
import { cn } from '../../lib/utils';
import {
  ACCOUNT_NAV_ITEMS,
  ADMIN_NAV_ITEMS,
  PRIMARY_NAV_ITEMS
} from './navigation';
import type { NavItem } from './navigation';

interface NavLinksProps {
  isAdmin: boolean;
  onNavigate?: () => void;
}

function NavSection({
  heading,
  items,
  onNavigate
}: {
  heading: string;
  items: readonly NavItem[];
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {heading}
      </p>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    isActive
                      ? 'bg-surface text-primary font-semibold'
                      : 'text-foreground/85 hover:bg-surface/65 hover:text-foreground'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function NavLinks({ isAdmin, onNavigate }: NavLinksProps) {
  return (
    <div className="flex flex-col gap-6">
      <NavSection heading="Workspace" items={PRIMARY_NAV_ITEMS} onNavigate={onNavigate} />
      <NavSection heading="Account" items={ACCOUNT_NAV_ITEMS} onNavigate={onNavigate} />
      {isAdmin && (
        <NavSection heading="Administration" items={ADMIN_NAV_ITEMS} onNavigate={onNavigate} />
      )}
    </div>
  );
}
