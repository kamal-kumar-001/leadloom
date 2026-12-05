'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Reveal } from './reveal';

/** FAQ (skill A2 objection handling, 6 to 12 questions). Answers are honest
 * about live vs coming soon and never invent prices, dates or capabilities. */
const FAQS = [
  {
    q: 'What does LeadLoom do?',
    a: 'It finds public posts from people asking for something like your product, shows why each one fits with a link to the post, and drafts a reply you can edit and approve.',
  },
  {
    q: 'Does it post or send anything for me?',
    a: 'No. Nothing is posted or sent. You approve a reply and post it yourself. Posting for you is not built.',
  },
  {
    q: 'Is a person involved?',
    a: 'Yes, for now. Picking the best posts and writing the replies is done by hand. That is how we keep the leads real and the replies honest.',
  },
  {
    q: 'How many leads will I get?',
    a: 'A run today finds roughly 10 to 20 good fits from public communities. We would rather show you few real ones than many weak ones.',
  },
  {
    q: 'How do replies stay honest?',
    a: 'Each reply answers the question first, says who you are, and mentions your product as one option. If your product is not a fit, the reply says so.',
  },
  {
    q: 'Who is it for?',
    a: 'Founders with a working product who need their first customers and would rather talk to people who are already asking.',
  },
  {
    q: 'What does it cost?',
    a: 'Early access is free. Pricing has not been announced.',
  },
];

export function FaqSection() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <section id="faq" className="border-t border-border-subtle px-4 py-24 sm:px-6 scroll-mt-24">
      <div className="mx-auto max-w-4xl">
        <Reveal className="mb-12 text-center">
          <h2 className="heading-2">Questions, answered straight</h2>
        </Reveal>
        <div className="space-y-4">
          {FAQS.map((faq, index) => (
            <Reveal key={faq.q} delay={Math.min(index * 40, 200)}>
              <div className="overflow-hidden rounded-lg border border-border-subtle bg-canvas-surface">
                <button
                  type="button"
                  aria-expanded={openFaq === index}
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  className="flex w-full items-center justify-between p-4 text-left transition-colors duration-300 motion-base hover:bg-canvas-elevated"
                >
                  <span className="title-3">{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-text-muted transition-transform duration-500 motion-base ${
                      openFaq === index ? 'rotate-180 text-brand-loom' : ''
                    }`}
                  />
                </button>
                {openFaq === index && (
                  <div className="border-t border-border-subtle p-4 pt-3">
                    <p className="body-6">{faq.a}</p>
                  </div>
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
