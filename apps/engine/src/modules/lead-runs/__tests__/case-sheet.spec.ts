import { describe, expect, it } from 'vitest';
import { buildCaseSheet, buildSamplePack } from '../case-sheet';

const run = { id: 'r', product_id: 'dmpilot', sources: ['hackernews'], queries: ['q'], threads_scanned: 36, qualified: 0, status: 'completed', started_at: '2026-12-04T10:00:00Z', finished_at: '2026-12-04T10:02:00Z' };
describe('case sheet', () => {
  it('states zero honestly and never pads', () => {
    const sheet = buildCaseSheet(run, [], { productName: 'DMPilot' });
    expect(sheet).toContain('Threads scanned: 36');
    expect(sheet).toContain('Qualified leads: 0');
    expect(sheet).toContain('no qualified leads');
    expect(sheet).toContain('Human hours: not recorded');
    expect(buildSamplePack([])).toContain('Lead cards shown: 0 of 0');
  });
  it('caps cards at 5 and drafts at 2, sorted by score', () => {
    const leads = Array.from({ length: 8 }, (_, i) => ({ source: 'reddit', url: `https://www.reddit.com/r/x/${i}`, title: `t${i}`, score: 0.4 + i / 100, matched_terms: ['a'], fit_reason: 'f', draftable: true, draft_body: `body${i}`, draft_status: 'pending' }));
    const pack = buildSamplePack(leads);
    expect((pack.match(/^## Lead /gm) ?? []).length).toBe(5);
    expect((pack.match(/^### Draft /gm) ?? []).length).toBe(2);
    expect(pack.indexOf('t7')).toBeLessThan(pack.indexOf('t3'));
  });
});
