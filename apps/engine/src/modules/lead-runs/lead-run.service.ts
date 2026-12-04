import { generatedReplyPolicy } from '@leadloom/contracts';
import {
  MatchingService,
  SOURCED_PRODUCT_CLAIMS,
  composeReplyBody,
  type IncomingPost,
  type MatchedSignal,
  type ProductProfile,
} from '../signals-ingest';
import { createHash } from 'node:crypto';

/**
 * One discovery run: fetch posts from bounded public sources, match them to a
 * product, persist real matches with exact source URLs and explainable fit
 * reasons, and stage review-only drafts where the destination allows generated
 * text. Nothing here posts anywhere.
 */

export interface RunSource {
  id: string;
  search(query: string): Promise<IncomingPost[]>;
}

export interface StoredLead {
  id: string;
  runId: string;
  source: string;
  externalId: string;
  productId: string;
  url: string;
  title: string;
  excerpt: string;
  author: string;
  postedAt: string | null;
  score: number;
  matchedTerms: string[];
  fitReason: string;
  status: 'new' | 'drafted' | 'approved' | 'rejected' | 'contacted' | 'replied';
  draftable: boolean;
  draftBlockedReason: string | null;
}

export interface StoredDraft {
  id: string;
  leadId: string;
  body: string;
  claimsUsed: string[];
  fingerprint: string;
  status: 'pending' | 'approved' | 'rejected';
  statusNote: string;
}

export interface RunRecord {
  id: string;
  workspaceId: string;
  productId: string;
  sources: string[];
  queries: string[];
  threadsScanned: number;
  qualified: number;
  status: 'running' | 'completed' | 'failed';
  startedAt: string;
  finishedAt: string | null;
}

export interface LeadRunRepository {
  createRun(run: Omit<RunRecord, 'id'>): Promise<RunRecord>;
  finishRun(id: string, patch: Pick<RunRecord, 'threadsScanned' | 'qualified' | 'status' | 'finishedAt'>): Promise<void>;
  upsertLead(workspaceId: string, lead: Omit<StoredLead, 'id'>): Promise<{ lead: StoredLead; created: boolean }>;
  createDraft(workspaceId: string, draft: Omit<StoredDraft, 'id'>): Promise<StoredDraft>;
}

export function fitReason(post: IncomingPost, signal: MatchedSignal, displayName: string): string {
  const terms = signal.matchedTerms.map((t) => `"${t}"`).join(', ');
  const subject = (post.title || post.text).replace(/\s+/g, ' ').trim().slice(0, 90);
  return `Mentions ${terms}, which maps to ${displayName}. Thread: "${subject}"`.slice(0, 400);
}

export interface RunOptions {
  workspaceId: string;
  profile: ProductProfile;
  queries: string[];
  sources: RunSource[];
  /** Collector-written notes keyed `${source}:${externalId}`. A post without a phrase match but with a note qualifies as a curated lead. */
  curatedNotes?: Record<string, string>;
  /** When false, no template draft is generated. Default true. */
  autoDrafts?: boolean;
  /** Hand-written drafts keyed `${source}:${externalId}`; stored as pending review text, never sent. */
  handDrafts?: Record<string, string>;
  minScore?: number;
  maxLeads?: number;
  now?: () => Date;
}

export async function runDiscovery(repo: LeadRunRepository, opts: RunOptions) {
  const now = opts.now ?? (() => new Date());
  const matching = new MatchingService();
  const minScore = opts.minScore ?? 0.35;
  const maxLeads = opts.maxLeads ?? 50;
  const run = await repo.createRun({
    workspaceId: opts.workspaceId,
    productId: opts.profile.productId,
    sources: opts.sources.map((s) => s.id),
    queries: opts.queries,
    threadsScanned: 0,
    qualified: 0,
    status: 'running',
    startedAt: now().toISOString(),
    finishedAt: null,
  });
  const seen = new Set<string>();
  let scanned = 0;
  const leads: StoredLead[] = [];
  try {
    outer: for (const query of opts.queries) {
      for (const source of opts.sources) {
        const posts = await source.search(query);
        for (const post of posts) {
          const key = `${post.source}:${post.externalId}`;
          if (seen.has(key)) continue;
          seen.add(key);
          scanned += 1;
          if (/^\s*\[(dead|flagged|deleted|removed)\]\s*$/i.test(post.title) || !(post.title + post.text).trim()) continue;
          let best = matching.matchPost(post, [opts.profile])[0];
          const note = opts.curatedNotes?.[key];
          let curated = false;
          if ((!best || best.score < minScore) && note) {
            best = { post, productId: opts.profile.productId, score: 0.3, matchedTerms: ['curated'] } as MatchedSignal;
            curated = true;
          }
          if (!best || best.score < minScore && !curated) continue;
          const policy = generatedReplyPolicy(post);
          const draftable = policy.generation !== 'withheld';
          const { lead, created } = await repo.upsertLead(opts.workspaceId, {
            runId: run.id,
            source: post.source,
            externalId: post.externalId,
            productId: opts.profile.productId,
            url: post.url,
            title: post.title.slice(0, 300),
            excerpt: post.text.slice(0, 2000),
            author: post.author,
            postedAt: post.postedAt || null,
            score: best.score,
            matchedTerms: best.matchedTerms,
            fitReason: curated ? `Selected by the collector, not by phrase match: ${note}. Thread: "${(post.title || post.text).replace(/\s+/g, ' ').trim().slice(0, 90)}"`.slice(0, 400) : fitReason(post, best, opts.profile.displayName),
            status: 'new',
            draftable,
            draftBlockedReason: draftable ? null : policy.reason,
          });
          if (!created) {
            // Already stored: still attach a newly supplied hand-written draft (one per lead; the store ignores a second).
            const late = opts.handDrafts?.[key];
            if (draftable && late) {
              await repo.createDraft(opts.workspaceId, {
                leadId: lead.id, body: late, claimsUsed: [],
                fingerprint: createHash('sha256').update(`${late}${post.url}`).digest('hex'),
                status: 'pending', statusNote: 'hand-written, awaiting review',
              });
            }
            continue;
          }
          const hand = opts.handDrafts?.[key];
          if (draftable && hand) {
            await repo.createDraft(opts.workspaceId, {
              leadId: lead.id, body: hand, claimsUsed: [],
              fingerprint: createHash('sha256').update(`${hand}${post.url}`).digest('hex'),
              status: 'pending', statusNote: 'hand-written, awaiting review',
            });
            lead.status = 'drafted';
          } else if (draftable && opts.autoDrafts !== false) {
            const facts = SOURCED_PRODUCT_CLAIMS[opts.profile.productId];
            if (facts) {
              const { body, claimsUsed } = composeReplyBody(post, facts);
              await repo.createDraft(opts.workspaceId, {
                leadId: lead.id,
                body,
                claimsUsed,
                fingerprint: createHash('sha256').update(`${body}${post.url}`).digest('hex'),
                status: 'pending',
                statusNote: 'awaiting review',
              });
              lead.status = 'drafted';
            }
          }
          leads.push(lead);
          if (leads.length >= maxLeads) break outer;
        }
      }
    }
  } catch (err) {
    await repo.finishRun(run.id, { threadsScanned: scanned, qualified: leads.length, status: 'failed', finishedAt: now().toISOString() });
    throw err;
  }
  await repo.finishRun(run.id, { threadsScanned: scanned, qualified: leads.length, status: 'completed', finishedAt: now().toISOString() });
  return { runId: run.id, threadsScanned: scanned, qualified: leads.length, leads };
}
