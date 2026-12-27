import type { LucideIcon } from 'lucide-react';
import { FilePlus2, History, LayoutDashboard, Settings, ShieldCheck, User } from 'lucide-react';
import { ROUTES } from '../../lib/routes';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Dashboard', to: ROUTES.DASHBOARD, icon: LayoutDashboard, end: true },
  { label: 'Submit Claim', to: ROUTES.SUBMIT_CLAIM, icon: FilePlus2 },
  { label: 'Claim History', to: ROUTES.HISTORY, icon: History }
];

export const ACCOUNT_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Profile', to: ROUTES.PROFILE, icon: User },
  { label: 'Settings', to: ROUTES.SETTINGS, icon: Settings }
];

export const ADMIN_NAV_ITEMS: readonly NavItem[] = [
  { label: 'Admin Area', to: ROUTES.ADMIN, icon: ShieldCheck }
];
