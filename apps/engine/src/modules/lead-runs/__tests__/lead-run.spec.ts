import { describe, expect, it } from 'vitest';
import { runDiscovery, MemoryLeadRunRepository } from '..';
import { PRODUCT_PROFILES, StackExchangeAdapter, type IncomingPost } from '../../signals-ingest';

const dm = PRODUCT_PROFILES.find((p) => p.productId === 'dmpilot')!;
const post = (source: IncomingPost['source'], id: string, title: string, url: string): IncomingPost => ({
  source, externalId: id, title, text: '', url, author: 'a', postedAt: '2026-12-01T00:00:00.000Z',
});

describe('runDiscovery', () => {
  it('stores matched leads with real counts, dedupes, and withholds drafts for HN/SE', async () => {
    const repo = new MemoryLeadRunRepository();
    const reddit = post('manual', 'r1', 'Best instagram dm automation for comment to dm?', 'https://www.reddit.com/r/x/comments/abc/t/');
    const hn = post('hackernews', '42', 'Ask HN: instagram auto reply to comments tool?', 'https://news.ycombinator.com/item?id=42');
    const so = post('stackexchange', '7', 'How to do instagram auto reply to comments', 'https://stackoverflow.com/questions/7/x');
    const dead = post('hackernews', '44', '[dead]', 'https://news.ycombinator.com/item?id=44');
    const noise = post('hackernews', '43', 'Rust 2.0 released', 'https://news.ycombinator.com/item?id=43');
    const res = await runDiscovery(repo, {
      workspaceId: 'w1', profile: dm, queries: ['q1', 'q2'],
      sources: [{ id: 'fake', search: async () => [reddit, hn, so, noise, dead] }],
    });
    expect(res.threadsScanned).toBe(5);
    expect(res.qualified).toBe(3);
    const run = Array.from(repo.runs.values())[0];
    expect(run.status).toBe('completed');
    expect(run.threadsScanned).toBe(5);
    const leads = Array.from(repo.leads.values());
    expect(leads.every((l) => l.url.startsWith('https://') && l.fitReason.length > 0)).toBe(true);
    const byId = Object.fromEntries(leads.map((l) => [l.externalId, l]));
    expect(byId['r1'].draftable).toBe(true);
    expect(byId['42'].draftable).toBe(false);
    expect(byId['7'].draftable).toBe(false);
    expect(repo.drafts.size).toBe(1);
    const again = await runDiscovery(repo, { workspaceId: 'w1', profile: dm, queries: ['q'], sources: [{ id: 'fake', search: async () => [reddit] }] });
    expect(again.qualified).toBe(0);
    expect(repo.leads.size).toBe(3);
  });
  it('marks the run failed when a source throws', async () => {
    const repo = new MemoryLeadRunRepository();
    await expect(runDiscovery(repo, { workspaceId: 'w1', profile: dm, queries: ['q'], sources: [{ id: 'x', search: async () => { throw new Error('boom'); } }] })).rejects.toThrow('boom');
    expect(Array.from(repo.runs.values())[0].status).toBe('failed');
  });
});

describe('curated notes', () => {
  it('qualifies a non-matching post only when the collector wrote a note, and labels it', async () => {
    const repo = new MemoryLeadRunRepository();
    const a = post('reddit', 'c1', 'Manychat limit', 'https://www.reddit.com/r/Manychat/comments/1/x/');
    const b = post('reddit', 'c2', 'Totally unrelated', 'https://www.reddit.com/r/x/comments/2/y/');
    const res = await runDiscovery(repo, { workspaceId: 'w', profile: dm, queries: ['q'], curatedNotes: { 'reddit:c1': 'Asks about ManyChat plan limits for welcome DMs' }, sources: [{ id: 's', search: async () => [a, b] }] });
    expect(res.qualified).toBe(1);
    const l = Array.from(repo.leads.values())[0];
    expect(l.fitReason).toContain('Selected by the collector, not by phrase match');
    expect(l.matchedTerms).toEqual(['curated']);
  });
});

describe('hand-written drafts', () => {
  it('stores a hand draft as pending, and makes no template draft when autoDrafts is false', async () => {
    const repo = new MemoryLeadRunRepository();
    const a = post('reddit', 'h1', 'Best instagram dm automation for comment to dm?', 'https://www.reddit.com/r/x/comments/1/x/');
    const b = post('reddit', 'h2', 'Another instagram dm automation question', 'https://www.reddit.com/r/x/comments/2/y/');
    await runDiscovery(repo, { workspaceId: 'w', profile: dm, queries: ['q'], autoDrafts: false, handDrafts: { 'reddit:h1': 'A hand written reply that is long enough.' }, sources: [{ id: 's', search: async () => [a, b] }] });
    const drafts = Array.from(repo.drafts.values());
    expect(drafts).toHaveLength(1);
    expect(drafts[0].body).toBe('A hand written reply that is long enough.');
    expect(drafts[0].statusNote).toContain('hand-written');
  });
});

describe('StackExchangeAdapter', () => {
  const a = new StackExchangeAdapter();
  it('normalizes and rejects bad links', () => {
    const out = a.normalizeItems([
      { question_id: 1, title: 'A &amp; B', body: '<p>hi</p>', link: 'https://stackoverflow.com/q/1', creation_date: 1760000000, owner: { display_name: 'x' } },
      { question_id: 2, title: 'bad', link: 'http://stackoverflow.com/q/2' },
      { question_id: 3, title: 'evil', link: 'https://evil.example/q/3' },
      { question_id: 1, title: 'dup', link: 'https://stackoverflow.com/q/1' },
    ]);
    expect(out).toHaveLength(1);
    expect(out[0].title).toBe('A & B');
    expect(out[0].text).toBe('hi');
    expect(out[0].source).toBe('stackexchange');
  });
  it('rejects unlisted sites and bad queries', async () => {
    const b = new StackExchangeAdapter(async () => ({ ok: true, status: 200, json: async () => ({ items: [] }) }));
    await expect(b.search('ok', { site: 'example' })).rejects.toThrow('Site not allowed');
    await expect(b.search('')).rejects.toThrow('Invalid query');
  });
});
