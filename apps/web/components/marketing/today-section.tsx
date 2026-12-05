import React from 'react';
import { CheckCircle, Hand, Clock } from 'lucide-react';
import { Reveal } from './reveal';

const COLUMNS = [
  {
    icon: CheckCircle,
    title: 'Works today',
    items: [
      'Leads from public posts, saved with the link, date and why they fit',
      'A review queue where each drafted reply waits to be approved or rejected',
      'No duplicate leads across runs',
    ],
  },
  {
    icon: Hand,
    title: 'Done by hand for now',
    items: [
      'Picking the best posts: a person reads the communities and chooses',
      'Writing each reply',
      'Posting an approved reply yourself',
    ],
  },
  {
    icon: Clock,
    title: 'Not built yet',
    items: ['Posting or sending for you', 'Reply and result tracking', 'Automatic discovery at volume'],
  },
];

export function TodaySection() {
  return (
    <section id="today" className="border-t border-border-subtle bg-canvas-surface px-4 py-24 sm:px-6 scroll-mt-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto mb-12 max-w-[680px] text-center">
          <h2 className="heading-2">What works today, said plainly</h2>
          <p className="body-2 mt-4">This is early access. Here is where the line sits.</p>
        </Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {COLUMNS.map((c, i) => (
            <Reveal key={c.title} delay={i * 100}>
              <div className="mcard h-full border border-border-subtle bg-canvas p-6">
                <h3 className="title-2 flex items-center gap-2">
                  <c.icon className="h-5 w-5 text-brand-loom" />
                  {c.title}
                </h3>
                <ul className="mt-4 space-y-3">
                  {c.items.map((t) => (
                    <li key={t} className="body-6 flex items-start gap-3 text-text-secondary">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-text-muted" aria-hidden="true" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
