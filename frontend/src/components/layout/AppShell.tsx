import { useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { Footer } from './Footer';

interface AppShellProps {
  children: ReactNode;
}

/**
 * Shared authenticated application layout (FE-001).
 * Composes desktop sidebar, sticky header, mobile drawer navigation,
 * main content region, and footer using Evidence & Ink semantic tokens.
 */
export function AppShell({ children }: AppShellProps) {
  const { currentUser } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isAdmin = currentUser?.role === 'ADMIN';
  const userDisplayName = currentUser?.full_name || currentUser?.email || null;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-md"
      >
        Skip to main content
      </a>

      <Sidebar isAdmin={isAdmin} />

      <MobileNav
        isOpen={isMobileMenuOpen}
        isAdmin={isAdmin}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          userDisplayName={userDisplayName}
          isMobileMenuOpen={isMobileMenuOpen}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 focus:outline-none"
        >
          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
}
