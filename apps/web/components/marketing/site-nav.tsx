'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BrandMark } from '@leadloom/ui';
import { ArrowRight } from 'lucide-react';

/** Simple floating nav. Every link points to a section or page that exists. */
const LINKS = [
  { label: 'How it works', href: '#how' },
  { label: 'Real example', href: '#example' },
  { label: 'What works today', href: '#today' },
  { label: 'FAQ', href: '#faq' },
];

export function SiteNav() {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed inset-x-0 top-4 z-50 px-4">
      <div className="relative mx-auto w-fit max-w-full">
        <header className="flex h-14 items-center gap-1 rounded-full border border-border-subtle bg-canvas-overlay pl-4 pr-2 shadow-md backdrop-blur-xl">
          <Link href="/" className="mr-2 flex items-center gap-2" aria-label="LeadLoom home">
            <BrandMark className="h-5 w-5" />
            <span className="title-3">LeadLoom</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="button-sm rounded-full px-3 py-2 text-text-secondary transition-colors duration-300 hover:text-text-primary"
              >
                {l.label}
              </a>
            ))}
          </nav>
          <div className="ml-2 hidden items-center gap-2 md:flex">
            <Link href="/login" className="button-sm rounded-full px-3 py-2 text-text-secondary hover:text-text-primary">
              Sign in
            </Link>
            <Link
              href="/signup"
              className="button-sm flex items-center gap-1.5 rounded-full bg-brand-loom px-4 py-2 text-text-onAccent transition-all duration-300 hover:bg-brand-loomHover active:scale-[0.98]"
            >
              Get early access
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <button
            type="button"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="ml-1 flex h-10 w-10 flex-col items-center justify-center gap-1.5 rounded-full md:hidden"
          >
            <span className="menu-line" style={open ? { transform: 'translateY(3.5px) rotate(45deg)' } : undefined} />
            <span className="menu-line" style={open ? { transform: 'translateY(-3.5px) rotate(-45deg)' } : undefined} />
          </button>
        </header>
      </div>
      {open && (
        <div className="fixed inset-0 top-0 -z-10 h-screen overflow-y-auto bg-canvas-overlay backdrop-blur-2xl md:hidden">
          <div className="px-6 pb-16 pt-24">
            <nav aria-label="Mobile" className="flex flex-col gap-6">
              {[...LINKS, { label: 'Sign in', href: '/login' }].map((l, i) => (
                <a
                  key={l.label}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="menu-link heading-4"
                  style={{ animationDelay: `${Math.min(i * 60, 400)}ms` }}
                >
                  {l.label}
                </a>
              ))}
              <Link
                href="/signup"
                onClick={() => setOpen(false)}
                className="menu-link button-md mt-4 flex w-fit items-center gap-2 rounded-full bg-brand-loom px-6 py-3 text-text-onAccent active:scale-[0.98]"
                style={{ animationDelay: '240ms' }}
              >
                Get early access
                <ArrowRight className="h-5 w-5" />
              </Link>
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
