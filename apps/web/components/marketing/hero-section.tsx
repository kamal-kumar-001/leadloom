'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Reveal } from './reveal';
import { FloatHero } from './float-hero';

/**
 * Hero: who it is for, the one result, one button. Everything below it backs
 * the promise with a real run or says plainly what is manual or not built.
 */
export function HeroSection() {
  return (
    <section className="relative overflow-hidden px-4 pb-20 pt-36 sm:px-6 sm:pb-28 sm:pt-44">
      <div className="relative mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-center lg:gap-12">
        <div>
          <Reveal>
            <p className="caption-3 mb-6 tracking-[0.18em] text-text-muted">FOR FOUNDERS WITH A WORKING PRODUCT</p>
          </Reveal>
          <Reveal delay={90}>
            <h1 className="hero-serif max-w-[560px] text-text-primary">
              Find the people already asking for <span className="hero-title">what you built.</span>
            </h1>
          </Reveal>
          <Reveal delay={180}>
            <p className="body-2 mt-6 max-w-[520px]">
              Give LeadLoom your product page. It reads public posts, shows who is asking for something
              like it and why they fit, and writes a reply for each one. You approve every reply. Nothing
              goes out without you.
            </p>
          </Reveal>
          <Reveal delay={270}>
            <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <Link
                href="/signup"
                className="button-md flex h-12 items-center gap-2 rounded-md bg-brand-loom px-6 text-text-onAccent transition-all duration-300 hover:bg-brand-loomHover active:scale-[0.98]"
              >
                Get early access
                <ArrowRight className="h-5 w-5" />
              </Link>
              <a href="#example" className="button-sm px-2 py-3 text-text-secondary underline underline-offset-4 hover:text-text-primary">
                See a real run
              </a>
            </div>
            <p className="caption-2 mt-3 text-text-muted">Free during early access.</p>
          </Reveal>
        </div>
        <Reveal delay={200}>
          <FloatHero />
          <p className="caption-2 mt-10 text-center text-text-muted">
            A real public post and a reply written for it. Nothing was sent.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
