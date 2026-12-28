import { CtaSection } from '../../features/landing/CtaSection';
import { FeaturesSection } from '../../features/landing/FeaturesSection';
import { HeroSection } from '../../features/landing/HeroSection';
import { HowItWorksSection } from '../../features/landing/HowItWorksSection';
import { LandingFooter } from '../../features/landing/LandingFooter';
import { LandingHeader } from '../../features/landing/LandingHeader';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-md"
      >
        Skip to main content
      </a>

      <LandingHeader />

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <CtaSection />
      </main>

      <LandingFooter />
    </div>
  );
}
