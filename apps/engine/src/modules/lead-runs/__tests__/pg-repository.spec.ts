import { describe, expect, it } from 'vitest';
import { PgLeadRunRepository } from '../pg-repository';

describe('PgLeadRunRepository', () => {
  it('binds values as parameters and detects duplicates', async () => {
    const calls: { sql: string; p: unknown[] }[] = [];
    const db = { query: async (sql: string, p: unknown[] = []) => { calls.push({ sql, p }); return sql.includes('RETURNING id') ? [] : [{ id: 'existing-id' }]; } } as any;
    const repo = new PgLeadRunRepository(db);
    const r = await repo.upsertLead('w', { runId: 'r', source: 's', externalId: 'e', productId: 'p', url: "https://x/'; DROP TABLE leads;--", title: '', excerpt: '', author: '', postedAt: null, score: 0.5, matchedTerms: ['a'], fitReason: 'f', status: 'new', draftable: true, draftBlockedReason: null } as any);
    expect(r.created).toBe(false);
    expect(r.lead.id).toBe('existing-id');
    expect(calls[0].sql).not.toContain('DROP');
    expect(calls[0].p).toContain("https://x/'; DROP TABLE leads;--");
  });
  it('decideDraft only touches pending drafts in the workspace', async () => {
    const calls: string[] = [];
    const db = { query: async (sql: string) => { calls.push(sql); return sql.startsWith('UPDATE lead_drafts') ? [] : []; } } as any;
    expect(await new PgLeadRunRepository(db).decideDraft('w', 'd', 'approved', 'ok')).toBe(false);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain("status='pending'");
    expect(calls[0]).toContain('workspace_id=$2');
  });
});
