import React from 'react';
import { Reveal } from './reveal';

const STEPS = [
  { n: '1', title: 'Tell it your product', body: 'Share your product page and who it is for.' },
  {
    n: '2',
    title: 'See who is asking',
    body: 'It reads public posts and lists people asking for something like yours, each with the link and why they fit.',
  },
  {
    n: '3',
    title: 'Approve each reply',
    body: 'A reply is drafted for every lead. You edit it or approve it. Nothing is posted without you.',
  },
];

export function StepsSection() {
  return (
    <section id="how" className="px-4 py-24 sm:px-6 scroll-mt-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto mb-14 max-w-[680px] text-center">
          <h2 className="heading-2">How it works</h2>
        </Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <Reveal key={step.n} delay={i * 100}>
              <article className="mcard h-full border border-border-subtle bg-canvas-surface p-6">
                <p aria-hidden="true" className="select-none text-6xl font-semibold leading-none" style={{ color: 'color-mix(in srgb, var(--accent-loom) 18%, transparent)' }}>
                  {step.n}
                </p>
                <h3 className="title-1 mt-4">{step.title}</h3>
                <p className="body-6 mt-2">{step.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
