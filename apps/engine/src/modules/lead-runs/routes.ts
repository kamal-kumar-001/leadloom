import { z } from 'zod';
import { createHash } from 'node:crypto';
import { HnAlgoliaAdapter, type IncomingPost, PRODUCT_PROFILES, StackExchangeAdapter, type FetchLike } from '../signals-ingest';
import { runDiscovery } from './lead-run.service';
import { buildCaseSheet, buildSamplePack } from './case-sheet';
import { PgLeadRunRepository } from './pg-repository';

const RunBody = z.object({
  productId: z.string().min(1).max(40),
  queries: z.array(z.string().trim().min(2).max(120)).min(1).max(6),
}).strict();
const ImportBody = z.object({
  productId: z.string().min(1).max(40),
  collectedFrom: z.string().trim().min(3).max(200),
  posts: z.array(z.object({
    url: z.string().url().max(2000),
    title: z.string().max(300).default(''),
    text: z.string().max(4000).default(''),
    author: z.string().max(120).default(''),
    postedAt: z.string().max(40).default(''),
    fitNote: z.string().trim().min(5).max(200).optional(),
    draft: z.string().trim().min(20).max(2000).optional(),
  }).strict()).min(1).max(100),
}).strict();
const IMPORT_HOSTS: Record<string, 'reddit' | 'x'> = { 'reddit.com': 'reddit', 'old.reddit.com': 'reddit', 'x.com': 'x', 'twitter.com': 'x' };
const DecideBody = z.object({ decision: z.enum(['approved', 'rejected']), note: z.string().max(500).optional() }).strict();
const Uuid = z.string().uuid();

/**
 * Lead-run API. A run only reads public HN and Stack Exchange search APIs, a
 * handful of requests, one run at a time per workspace. Approving a draft
 * records a decision; nothing is posted or sent from here.
 */
export function registerLeadRunRoutes(
  fastify: any,
  deps: { authorize: (req: any, reply: any, write?: boolean, scope?: string) => Promise<any>; prisma: any; fetchImpl?: FetchLike },
) {
  const db = { query: <T extends Record<string, unknown>>(sql: string, p: unknown[] = []) => deps.prisma.$queryRawUnsafe(sql, ...p) as Promise<T[]> };
  const repo = new PgLeadRunRepository(db);
  const fetchImpl: FetchLike = deps.fetchImpl ?? ((url) => fetch(url, { headers: { 'User-Agent': 'leadloom-research/1.0' } }) as any);
  const running = new Set<string>();

  fastify.get('/lead-runs', async (request: any, reply: any) => {
    const s = await deps.authorize(request, reply, false, 'research:read');
    if (!s) return;
    reply.header('Cache-Control', 'no-store');
    return { runs: await repo.listRuns(s.workspaceId) };
  });

  fastify.get('/lead-runs/leads', async (request: any, reply: any) => {
    const s = await deps.authorize(request, reply, false, 'research:read');
    if (!s) return;
    reply.header('Cache-Control', 'no-store');
    const q = z.object({ runId: Uuid.optional() }).strict().safeParse(request.query ?? {});
    if (!q.success) return reply.code(400).send({ error: 'Invalid query' });
    return { leads: await repo.listLeads(s.workspaceId, q.data.runId) };
  });

  fastify.get('/lead-runs/case-sheet', async (request: any, reply: any) => {
    const s = await deps.authorize(request, reply, false, 'research:read');
    if (!s) return;
    reply.header('Cache-Control', 'no-store');
    const q = z.object({ runId: Uuid }).strict().safeParse(request.query ?? {});
    if (!q.success) return reply.code(400).send({ error: 'runId required' });
    const run = (await repo.listRuns(s.workspaceId)).find((r: any) => r.id === q.data.runId) as any;
    if (!run) return reply.code(404).send({ error: 'Run not found' });
    const leads = (await repo.listLeads(s.workspaceId, q.data.runId)) as any[];
    const name = PRODUCT_PROFILES.find((p) => p.productId === run.product_id)?.displayName ?? run.product_id;
    return { caseSheet: buildCaseSheet(run, leads, { productName: name }), samplePack: buildSamplePack(leads) };
  });

  fastify.post('/lead-runs', async (request: any, reply: any) => {
    const s = await deps.authorize(request, reply, true, 'research:write');
    if (!s) return;
    const body = RunBody.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: 'Send productId and 1-6 queries of 2-120 characters.' });
    const profile = PRODUCT_PROFILES.find((p) => p.productId === body.data.productId);
    if (!profile) return reply.code(400).send({ error: 'Unknown product' });
    if (running.has(s.workspaceId)) return reply.code(429).header('Retry-After', '60').send({ error: 'A run is already in progress.' });
    running.add(s.workspaceId);
    try {
      const hn = new HnAlgoliaAdapter(fetchImpl);
      const se = new StackExchangeAdapter(fetchImpl);
      const after = Math.floor(Date.now() / 1000) - 90 * 86400;
      const result = await runDiscovery(repo, {
        workspaceId: s.workspaceId,
        profile,
        queries: body.data.queries,
        sources: [
          { id: 'hackernews', search: (q) => hn.search(q, { sort: 'recent', postedAfter: after, hitsPerPage: 30 }) },
          { id: 'stackexchange', search: (q) => se.search(q, { site: 'stackoverflow', pageSize: 30, fromDate: after }) },
        ],
      });
      return { runId: result.runId, threadsScanned: result.threadsScanned, qualified: result.qualified };
    } catch {
      return reply.code(502).send({ error: 'A public source request failed. The run is recorded as failed; nothing was posted.' });
    } finally {
      running.delete(s.workspaceId);
    }
  });

  // Posts a person collected from their own logged-in browser. Same qualifier, same tables; never fetched by the server.
  fastify.post('/lead-runs/import', async (request: any, reply: any) => {
    const s = await deps.authorize(request, reply, true, 'research:write');
    if (!s) return;
    const body = ImportBody.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: 'Send productId, collectedFrom and 1-100 posts with https reddit.com or x.com URLs.' });
    const profile = PRODUCT_PROFILES.find((p) => p.productId === body.data.productId);
    if (!profile) return reply.code(400).send({ error: 'Unknown product' });
    const posts: IncomingPost[] = [];
    const curatedNotes: Record<string, string> = {};
    const handDrafts: Record<string, string> = {};
    let rejected = 0;
    for (const p of body.data.posts) {
      let u: URL;
      try { u = new URL(p.url); } catch { rejected++; continue; }
      const source = IMPORT_HOSTS[u.hostname.toLowerCase().replace(/^www\./, '')];
      if (!source || u.protocol !== 'https:' || u.username || u.password) { rejected++; continue; }
      u.hash = '';
      const externalId = createHash('sha256').update(u.origin + u.pathname).digest('hex').slice(0, 24);
      if (p.fitNote) curatedNotes[`${source}:${externalId}`] = p.fitNote;
      if (p.draft) handDrafts[`${source}:${externalId}`] = p.draft;
      posts.push({ source, externalId, title: p.title, text: p.text, url: u.href, author: p.author, postedAt: p.postedAt });
    }
    if (!posts.length) return reply.code(400).send({ error: 'No valid reddit.com or x.com posts.' });
    const result = await runDiscovery(repo, {
      workspaceId: s.workspaceId, profile, curatedNotes, handDrafts, autoDrafts: false, queries: [`import: ${body.data.collectedFrom}`],
      sources: [{ id: 'import', search: async () => posts }],
    });
    return { runId: result.runId, submitted: body.data.posts.length, rejectedUrls: rejected, threadsScanned: result.threadsScanned, qualified: result.qualified };
  });

  fastify.post('/lead-runs/drafts/:id/decision', async (request: any, reply: any) => {
    const s = await deps.authorize(request, reply, true, 'research:write');
    if (!s) return;
    const id = Uuid.safeParse(request.params?.id);
    const body = DecideBody.safeParse(request.body);
    if (!id.success || !body.success) return reply.code(400).send({ error: 'Invalid decision' });
    const ok = await repo.decideDraft(s.workspaceId, id.data, body.data.decision, body.data.note ?? '');
    if (!ok) return reply.code(404).send({ error: 'No pending draft found' });
    return { status: body.data.decision, sent: false };
  });
}
