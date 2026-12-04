import { describe, expect, it } from 'vitest';
import Fastify from 'fastify';
import { registerLeadRunRoutes } from '../routes';

const WS = '11111111-1111-4111-8111-111111111111';
function app(prisma: any, fetchImpl?: any, allow = true) {
  const f = Fastify();
  registerLeadRunRoutes(f, { authorize: async (_q: any, reply: any) => (allow ? { workspaceId: WS } : (reply.code(401).send({ error: 'no' }), null)), prisma, fetchImpl });
  return f;
}

describe('lead-run routes', () => {
  it('requires auth', async () => {
    const r = await app({ $queryRawUnsafe: async () => [] }, undefined, false).inject({ method: 'GET', url: '/lead-runs' });
    expect(r.statusCode).toBe(401);
  });
  it('rejects invalid run bodies without any upstream call', async () => {
    let called = 0;
    const r = await app({ $queryRawUnsafe: async () => [] }, async () => { called++; return { ok: true, status: 200, json: async () => ({}) }; })
      .inject({ method: 'POST', url: '/lead-runs', payload: { productId: 'dmpilot', queries: [] } });
    expect(r.statusCode).toBe(400);
    expect(called).toBe(0);
  });
  it('approving only records a decision and reports sent:false', async () => {
    const sqls: string[] = [];
    const prisma = { $queryRawUnsafe: async (sql: string) => { sqls.push(sql); return sql.startsWith('UPDATE lead_drafts') ? [{ lead_id: 'l' }] : []; } };
    const r = await app(prisma).inject({ method: 'POST', url: '/lead-runs/drafts/22222222-2222-4222-8222-222222222222/decision', payload: { decision: 'approved' } });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual({ status: 'approved', sent: false });
  });
  it('runs against fake public APIs and records counts', async () => {
    const sqls: string[] = [];
    const prisma = { $queryRawUnsafe: async (sql: string) => { sqls.push(sql); return sql.includes('RETURNING id') ? [{ id: 'x' }] : []; } };
    const fetchImpl = async (url: string) => ({ ok: true, status: 200, json: async () => (url.includes('hn.algolia') ? { hits: [] } : { items: [] }) });
    const r = await app(prisma, fetchImpl).inject({ method: 'POST', url: '/lead-runs', payload: { productId: 'dmpilot', queries: ['instagram dm automation'] } });
    expect(r.statusCode).toBe(200);
    expect(r.json().threadsScanned).toBe(0);
    expect(sqls.some((s) => s.startsWith('UPDATE lead_runs'))).toBe(true);
  });
  it('imports browser-collected posts, rejects other hosts, and keeps real counts', async () => {
    const prisma = { $queryRawUnsafe: async (sql: string) => (sql.includes('RETURNING id') ? [{ id: 'x' }] : []) };
    const r = await app(prisma).inject({ method: 'POST', url: '/lead-runs/import', payload: { productId: 'dmpilot', collectedFrom: 'reddit search test', posts: [
      { url: 'https://www.reddit.com/r/Instagram/comments/abc/t/', title: 'Best instagram dm automation for creators?', text: '' },
      { url: 'https://x.com/a/status/1', title: 'unrelated', text: 'nothing' },
      { url: 'https://evil.example/p', title: 'instagram dm automation', text: '' },
    ] } });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ submitted: 3, rejectedUrls: 1, threadsScanned: 2, qualified: 1 });
  });
});
