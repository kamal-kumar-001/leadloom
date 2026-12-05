'use client';

import React from 'react';
import { ApprovalSlab } from './approval-slab';

/** Hero visual: the approval card on its glow. Pure DOM and CSS. */
export function FloatHero() {
  return (
    <div className="float-hero relative">
      <div className="float-hero-glow" aria-hidden="true" />
      <ApprovalSlab />
    </div>
  );
}
