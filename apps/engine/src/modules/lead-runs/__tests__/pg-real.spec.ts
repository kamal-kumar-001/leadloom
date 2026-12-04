import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { PgLeadRunRepository } from '../pg-repository';
import { runDiscovery } from '../lead-run.service';
import { PRODUCT_PROFILES } from '../../signals-ingest';

const W = '11111111-1111-4111-8111-111111111111';
describe('lead runs on a real Postgres engine (PGlite)', () => {
  it('applies the migration and persists a run, dedupes, and records decisions', async () => {
    const pg = new PGlite();
    await pg.exec('CREATE TABLE workspaces(id uuid PRIMARY KEY)');
    await pg.query('INSERT INTO workspaces VALUES($1)', [W]);
    await pg.exec(readFileSync(new URL('../../../../../../packages/database/prisma/migrations/20261219_lead_runs/migration.sql', import.meta.url), 'utf8'));
    const db = { query: async (sql: string, p: unknown[] = []) => (await pg.query(sql, p as any[])).rows as any[] };
    const repo = new PgLeadRunRepository(db);
    const dm = PRODUCT_PROFILES.find((p) => p.productId === 'dmpilot')!;
    const posts = [
      { source: 'reddit', externalId: 'a', title: 'Best instagram dm automation for comment to dm?', text: '', url: 'https://www.reddit.com/r/x/comments/a/', author: 'u', postedAt: '2026-12-01T00:00:00.000Z' },
      { source: 'hackernews', externalId: 'b', title: 'instagram auto reply to comments', text: '', url: 'https://news.ycombinator.com/item?id=1', author: 'u', postedAt: '' },
    ] as any[];
    const res = await runDiscovery(repo, { workspaceId: W, profile: dm, queries: ['q'], sources: [{ id: 't', search: async () => posts }] });
    expect(res.qualified).toBe(2);
    const again = await runDiscovery(repo, { workspaceId: W, profile: dm, queries: ['q'], sources: [{ id: 't', search: async () => posts }] });
    expect(again.qualified).toBe(0);
    const runs: any[] = await repo.listRuns(W);
    expect(runs[1]).toMatchObject({ threads_scanned: 2, qualified: 2, status: 'completed' });
    const leads: any[] = await repo.listLeads(W);
    expect(leads).toHaveLength(2);
    const reddit = leads.find((l) => l.source === 'reddit');
    expect(reddit.draft_status).toBe('pending');
    expect(leads.find((l) => l.source === 'hackernews').draft_id).toBeNull();
    expect(await repo.decideDraft(W, reddit.draft_id, 'approved', 'ok')).toBe(true);
    expect(await repo.decideDraft(W, reddit.draft_id, 'rejected', '')).toBe(false);
    expect((await repo.listLeads(W)).find((l: any) => l.source === 'reddit')).toMatchObject({ status: 'approved', draft_status: 'approved' });
    expect(await repo.decideDraft('22222222-2222-4222-8222-222222222222', reddit.draft_id, 'approved', '')).toBe(false);
  }, 60000);
});
