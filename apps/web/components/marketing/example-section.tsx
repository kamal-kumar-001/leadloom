import React from 'react';
import { ExternalLink } from 'lucide-react';
import { Reveal } from './reveal';
import { REAL_LEADS } from './real-leads';

/** A real run for one product. Every card links to its public thread. */
export function ExampleSection() {
  return (
    <section id="example" className="border-t border-border-subtle bg-canvas-surface px-4 py-24 sm:px-6 scroll-mt-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto mb-12 max-w-[680px] text-center">
          <h2 className="heading-2">A real run, on public posts</h2>
          <p className="body-2 mt-4">
            We ran it for a comment-to-DM product for Instagram. These are three of the people it
            found. Each one is a real public thread you can open. We did not reply to any of them.
          </p>
        </Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {REAL_LEADS.map((lead, i) => (
            <Reveal key={lead.url} delay={i * 100}>
              <article className="mcard flex h-full flex-col border border-border-subtle bg-canvas p-6">
                <p className="caption-3 text-text-muted">
                  {lead.community} · {lead.posted}
                </p>
                <h3 className="title-1 mt-3">{lead.title}</h3>
                <p className="caption-4 mt-5 uppercase tracking-widest text-text-muted">Why it fits</p>
                <p className="body-6 mt-1 text-text-secondary">{lead.fit}</p>
                <a
                  href={lead.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="button-sm mt-auto inline-flex items-center gap-1.5 pt-6 text-brand-loom hover:underline"
                >
                  Open the public thread
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </article>
            </Reveal>
          ))}
        </div>
        <p className="caption-2 mx-auto mt-8 max-w-[680px] text-center text-text-muted">
          Collected by reading public communities with a person reviewing the picks. A run today finds
          roughly 10 to 20 good fits, not hundreds.
        </p>
      </div>
    </section>
  );
}
