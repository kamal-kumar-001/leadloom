'use client';

import React, { useEffect } from 'react';
import { SmoothScrollProvider } from '../../components/marketing/smooth-scroll-provider';
import { SiteNav } from '../../components/marketing/site-nav';
import { ExampleSection } from '../../components/marketing/example-section';
import { TodaySection } from '../../components/marketing/today-section';
import { HeroSection } from '../../components/marketing/hero-section';
import { StepsSection } from '../../components/marketing/steps-section';
import { FaqSection } from '../../components/marketing/faq-section';
import { FinalCta } from '../../components/marketing/final-cta';
import { SiteFooter } from '../../components/marketing/site-footer';

/**
 * LeadLoom landing page: composition only. Sections live in reusable
 * components under components/marketing/ (Kamal, 2026-11-12: reusable
 * components, no oversized pages).
 *
 * Structure and visual system follow the landing-page-design skill
 * (elayadesign/ai-design-skills, MIT) that Kamal shared on 2026-11-12,
 * within his own rules: light theme, dark purple + butter yellow accents
 * from shared tokens, hero email CTA that only prefills /signup, links only
 * to things that exist, no invented numbers, logos, testimonials or prices.
 *
 * Capability claims follow the deployed product (94fa7ab), confirmed against
 * the integrator's live-vs-local list on 2026-11-12. Sending is off
 * everywhere; nothing here claims live discovery or outreach.
 */
export default function MarketingPage() {
  // The landing is light by default (Kamal, 2026-11-10). Force light while
  // this page is mounted, then restore the user's stored theme on unmount.
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme-lock', 'marketing');
    root.setAttribute('data-theme', 'dark');
    root.classList.add('dark');
    return () => {
      let stored = 'dark';
      try {
        stored = localStorage.getItem('leadloom_theme') === 'light' ? 'light' : 'dark';
      } catch {}
      root.removeAttribute('data-theme-lock');
      root.setAttribute('data-theme', stored);
      root.classList.toggle('dark', stored === 'dark');
      window.dispatchEvent(new Event('leadloom-theme-sync'));
    };
  }, []);

  return (
    <SmoothScrollProvider>
      <div className="page-bg min-h-screen bg-canvas text-text-primary selection:bg-brand-loom/30">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteNav />

        <main id="main">
          <HeroSection />
          <StepsSection />
          <ExampleSection />
          <TodaySection />
          <FaqSection />
          <FinalCta />
        </main>

        <SiteFooter />
      </div>
    </SmoothScrollProvider>
  );
}
