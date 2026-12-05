'use client';

import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';
import { REAL_LEADS } from './real-leads';

/**
 * Hero object: the approval queue with its amber key, showing one real public
 * post from a real run and a hand-written reply that waits for a person.
 * Nothing on it is invented; the post link is public. Motion honors
 * reduced-motion.
 */
const LEAD = REAL_LEADS[0];

export function ApprovalSlab() {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 60, damping: 18, mass: 0.9 });
  const sry = useSpring(ry, { stiffness: 60, damping: 18, mass: 0.9 });

  const onMove = (e: React.PointerEvent) => {
    if (reduceMotion || !ref.current || e.pointerType === 'touch') return;
    const r = ref.current.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 7);
    rx.set(((e.clientY - r.top) / r.height - 0.5) * -6);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <div className="slab-stage" onPointerMove={onMove} onPointerLeave={onLeave}>
      <motion.div
        ref={ref}
        className="slab-card"
        style={reduceMotion ? undefined : { rotateX: srx, rotateY: sry, transformPerspective: 1400 }}
      >
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3.5">
          <span className="title-4 text-text-primary">Waiting for your approval</span>
          <span className="caption-4 rounded-full border border-border-muted px-2 py-0.5 text-text-muted">
            Real post, nothing sent
          </span>
        </div>
        <div className="space-y-3 px-5 py-4">
          <div>
            <p className="caption-4 text-text-muted">
              {LEAD.community} · {LEAD.posted}
            </p>
            <a
              href={LEAD.url}
              target="_blank"
              rel="noopener noreferrer"
              className="body-5 text-text-primary underline decoration-border-muted underline-offset-4 hover:decoration-brand-loom"
            >
              {LEAD.title}
            </a>
          </div>
          <div>
            <p className="caption-4 text-text-muted">Why it fits</p>
            <p className="body-6 text-text-secondary">{LEAD.fit}</p>
          </div>
          <div>
            <p className="caption-4 text-text-muted">Drafted reply</p>
            <p className="body-6 text-text-secondary">
              Check each free plan&apos;s cap against your 400 DMs a month before you build anything.
              Free tiers usually limit contacts or messages, and a flow that works at 50 DMs can stall
              at 400. &hellip;
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 border-t border-border-subtle px-5 py-4">
          <span aria-hidden="true" className="button-sm rounded-lg border border-border-muted px-4 py-2 text-text-secondary">
            Edit
          </span>
          <span aria-hidden="true" className="approve-key button-sm flex-1 rounded-xl px-4 py-2.5 text-center font-semibold">
            Approve
          </span>
        </div>
      </motion.div>
    </div>
  );
}
