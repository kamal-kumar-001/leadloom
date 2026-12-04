import { IncomingPost } from '../types';
import type { FetchLike } from './hn-algolia.adapter';

export interface SeItem {
  question_id: number;
  title?: string;
  body?: string;
  link?: string;
  creation_date?: number;
  owner?: { display_name?: string };
}

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Public Stack Exchange API (https://api.stackexchange.com/2.3, anonymous quota).
 * One request per search() call; never polls. Allow-listed sites only.
 */
export class StackExchangeAdapter {
  static readonly API_BASE = 'https://api.stackexchange.com/2.3';
  static readonly SITES = new Set(['stackoverflow', 'webmasters', 'startups', 'softwareengineering', 'money', 'ux']);

  constructor(private readonly fetchImpl?: FetchLike) {}

  normalizeItems(items: SeItem[]): IncomingPost[] {
    if (!Array.isArray(items)) return [];
    const seen = new Set<string>();
    const out: IncomingPost[] = [];
    for (const it of items) {
      if (!it || typeof it.question_id !== 'number' || typeof it.link !== 'string') continue;
      let url: URL;
      try { url = new URL(it.link); } catch { continue; }
      if (url.protocol !== 'https:' || url.username || url.password) continue;
      if (!/(^|\.)stackexchange\.com$|(^|\.)stackoverflow\.com$|(^|\.)superuser\.com$/.test(url.hostname)) continue;
      const id = String(it.question_id);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({
        source: 'stackexchange',
        externalId: id,
        title: stripHtml(it.title ?? '').slice(0, 300),
        text: stripHtml(it.body ?? '').slice(0, 2000),
        url: url.href,
        author: stripHtml(it.owner?.display_name ?? '').slice(0, 120),
        postedAt: typeof it.creation_date === 'number' ? new Date(it.creation_date * 1000).toISOString() : '',
      });
    }
    return out;
  }

  async search(query: string, opts: { site?: string; pageSize?: number; fromDate?: number } = {}): Promise<IncomingPost[]> {
    if (!this.fetchImpl) throw new Error('StackExchangeAdapter needs a fetch implementation to search.');
    const site = opts.site ?? 'stackoverflow';
    if (!StackExchangeAdapter.SITES.has(site)) throw new Error(`Site not allowed: ${site}`);
    const q = query.trim();
    if (!q || q.length > 120 || /[\u0000-\u001f\u007f]/.test(q)) throw new Error('Invalid query');
    const params = new URLSearchParams({
      order: 'desc', sort: 'creation', q, site, filter: 'withbody',
      pagesize: String(Math.min(Math.max(opts.pageSize ?? 30, 1), 50)),
    });
    if (opts.fromDate) params.set('fromdate', String(Math.floor(opts.fromDate)));
    const res = await this.fetchImpl(`${StackExchangeAdapter.API_BASE}/search/advanced?${params.toString()}`);
    if (!res.ok) throw new Error(`Stack Exchange request failed: ${res.status}`);
    const body = (await res.json()) as { items?: SeItem[] };
    return this.normalizeItems(body.items ?? []);
  }
}
