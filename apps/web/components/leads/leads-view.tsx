'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export interface RunRow { id: string; product_id: string; sources: string[]; queries: string[]; threads_scanned: number; qualified: number; status: string; started_at: string; finished_at: string | null }
export interface LeadRow { id: string; run_id: string; source: string; url: string; title: string; author: string; posted_at: string | null; score: string | number; matched_terms: string[]; fit_reason: string; status: string; draftable: boolean; draft_blocked_reason: string | null; draft_id: string | null; draft_body: string | null; draft_status: string | null }

const PRODUCTS = [{ id: 'dmpilot', name: 'DMPilot' }];

export function LeadsView({ runs, leads }: { runs: RunRow[]; leads: LeadRow[] }) {
  const router = useRouter();
  const [queries, setQueries] = useState('instagram dm automation\ncomment to dm\ninstagram auto reply');
  const [product, setProduct] = useState('dmpilot');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function startRun() {
    setBusy(true); setMsg(null);
    const list = queries.split('\n').map((q) => q.trim()).filter(Boolean);
    const res = await fetch('/api/lead-runs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: product, queries: list }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? `Run finished: ${data.threadsScanned} threads scanned, ${data.qualified} qualified.` : data.error || 'Run failed.');
    if (res.ok) router.refresh();
  }

  const [importText, setImportText] = useState('');
  async function importPosts() {
    setBusy(true); setMsg(null);
    let parsed: any;
    try { parsed = JSON.parse(importText); } catch { setBusy(false); setMsg('That is not valid JSON.'); return; }
    const res = await fetch('/api/lead-runs/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: product, ...parsed }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? `Import finished: ${data.submitted} submitted, ${data.rejectedUrls} rejected URLs, ${data.threadsScanned} scanned, ${data.qualified} qualified.` : data.error || 'Import failed.');
    if (res.ok) router.refresh();
  }

  async function decide(draftId: string, decision: 'approved' | 'rejected') {
    const res = await fetch(`/api/lead-runs/drafts/${draftId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decision }) });
    const data = await res.json().catch(() => ({}));
    setMsg(res.ok ? `Draft ${decision}. Nothing was sent or posted.` : data.error || 'Could not record the decision.');
    if (res.ok) router.refresh();
  }

  const latest = runs[0];
  return (
    <div className="space-y-6 p-6">
      <h1 className="text-xl font-semibold">Leads</h1>
      <section className="space-y-2 rounded border border-border-subtle p-4">
        <p className="text-sm text-text-secondary">Searches public Hacker News and Stack Overflow posts from the last 90 days. Reddit and X are not searched automatically. Drafts are for your review only and are never sent from here.</p>
        <select aria-label="Product" value={product} onChange={(e) => setProduct(e.target.value)} className="rounded border px-2 py-1 text-sm">
          {PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <textarea aria-label="Search queries, one per line (max 6)" value={queries} onChange={(e) => setQueries(e.target.value)} rows={4} className="w-full rounded border p-2 text-sm" />
        <button onClick={startRun} disabled={busy} className="rounded bg-accent-loom px-3 py-1 text-sm text-white disabled:opacity-50">{busy ? 'Running...' : 'Start run'}</button>
        {msg && <p role="status" className="text-sm">{msg}</p>}
      </section>
      <details className="rounded border border-border-subtle p-4">
        <summary className="cursor-pointer text-sm font-medium">Import posts you collected from Reddit or X</summary>
        <p className="py-2 text-xs text-text-secondary">{'Paste JSON: {"collectedFrom":"what you searched","posts":[{"url":"https://www.reddit.com/...","title":"...","text":"...","author":"...","postedAt":"2026-12-01T00:00:00Z","fitNote":"optional: why it fits, required for posts that do not match a product phrase","draft":"optional hand-written reply, stored for review only"}]}. Only reddit.com and x.com links. Each post goes through the same fit check; nothing is padded.'}</p>
        <textarea aria-label="Collected posts JSON" value={importText} onChange={(e) => setImportText(e.target.value)} rows={6} className="w-full rounded border p-2 font-mono text-xs" />
        <button onClick={importPosts} disabled={busy || !importText.trim()} className="mt-2 rounded border px-3 py-1 text-sm disabled:opacity-50">Import</button>
      </details>
      {latest && (
        <section aria-label="Latest run" className="text-sm text-text-secondary">
          Latest run: {latest.status}, {latest.threads_scanned} threads scanned, {latest.qualified} qualified, started {new Date(latest.started_at).toLocaleString()}.
        </section>
      )}
      {leads.length === 0 ? <p className="text-sm text-text-secondary">No leads yet. Start a run to find real posts.</p> : (
        <ul className="space-y-3">
          {leads.map((l) => (
            <li key={l.id} className="space-y-1 rounded border border-border-subtle p-4">
              <div className="flex items-center gap-2 text-xs text-text-muted"><span>{l.source}</span><span>score {Number(l.score).toFixed(2)}</span><span>{l.status}</span></div>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="font-medium underline">{l.title || l.url}</a>
              <p className="text-sm">{l.fit_reason}</p>
              {l.draft_body ? (
                <div className="space-y-1 rounded bg-canvas-elevated p-2">
                  <p className="whitespace-pre-wrap text-sm">{l.draft_body}</p>
                  {l.draft_status === 'pending' ? (
                    <div className="flex gap-2">
                      <button onClick={() => decide(l.draft_id!, 'approved')} className="rounded border px-2 py-1 text-xs">Approve draft</button>
                      <button onClick={() => decide(l.draft_id!, 'rejected')} className="rounded border px-2 py-1 text-xs">Reject</button>
                    </div>
                  ) : <p className="text-xs text-text-muted">Draft {l.draft_status}. Not sent.</p>}
                </div>
              ) : !l.draftable ? <p className="text-xs text-text-muted">No draft: {l.draft_blocked_reason}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
