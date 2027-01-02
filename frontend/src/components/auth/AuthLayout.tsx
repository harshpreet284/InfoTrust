import { Outlet } from 'react-router-dom';
import { Logo } from '../ui/Logo';

export function AuthLayout() {
  return (
    <div className="min-h-screen flex w-full">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-md"
      >
        Skip to main content
      </a>

      {/* Branding Side - Hidden on small screens */}
      <div className="hidden lg:flex lg:w-1/2 bg-brand-dark flex-col justify-between p-12 text-white">
        <div>
          <Logo />
        </div>
        <div className="max-w-md">
          <p className="text-4xl font-bold tracking-tight mb-4 text-white">
            Hybrid Credibility Assessment
          </p>
          <p className="text-slate-300 text-lg leading-relaxed">
            InfoTrust leverages advanced AI analysis, rule-based heuristics, and narrative tracking
            to accurately detect misinformation and establish trust.
          </p>
        </div>
        <div className="text-sm text-slate-400">
          &copy; {new Date().getFullYear()} InfoTrust Platform. All rights reserved.
        </div>
      </div>

      {/* Form Side */}
      <main
        id="main-content"
        tabIndex={-1}
        className="min-w-0 w-full flex-1 flex flex-col justify-center px-4 py-8 sm:px-6 sm:py-12 lg:px-20 xl:px-24 bg-slate-50 lg:bg-white focus:outline-none"
      >
        {/* Mobile Logo */}
        <div className="lg:hidden mb-8 flex justify-center">
          <Logo />
        </div>

        <Outlet />
      </main>
    </div>
  );
}
