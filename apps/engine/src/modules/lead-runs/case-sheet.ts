/** Builds the one-page case sheet and sample pack from stored rows only. Nothing is invented or padded. */
export interface SheetRun { id: string; product_id: string; sources: string[]; queries: string[]; threads_scanned: number; qualified: number; status: string; started_at: string | Date; finished_at: string | Date | null }
export interface SheetLead { source: string; url: string; title: string; score: string | number; matched_terms: string[]; fit_reason: string; draftable: boolean; draft_body?: string | null; draft_status?: string | null }

const iso = (d: string | Date | null) => (d ? new Date(d).toISOString() : 'n/a');

export function buildCaseSheet(run: SheetRun, leads: SheetLead[], opts: { productName: string; hoursSpent?: number }): string {
  const minutes = run.finished_at ? Math.max(0, Math.round((new Date(run.finished_at).getTime() - new Date(run.started_at).getTime()) / 60000)) : null;
  const bySource = new Map<string, number>();
  for (const l of leads) bySource.set(l.source, (bySource.get(l.source) ?? 0) + 1);
  const lines = [
    `# Case sheet: ${opts.productName} lead run`,
    '',
    `- Run status: ${run.status}`,
    `- Started: ${iso(run.started_at)}; finished: ${iso(run.finished_at)}${minutes === null ? '' : ` (${minutes} min of machine time)`}`,
    `- Sources searched: ${run.sources.join(', ')}`,
    `- Queries: ${run.queries.join('; ')}`,
    `- Threads scanned: ${run.threads_scanned}`,
    `- Qualified leads: ${run.qualified}`,
    `- Qualified by source: ${bySource.size ? [...bySource].map(([s, n]) => `${s} ${n}`).join(', ') : 'none'}`,
    `- Human hours: ${opts.hoursSpent === undefined ? 'not recorded' : opts.hoursSpent}`,
    '',
    'A lead is a public post that matched the product\'s problem phrases. Each one links to its source thread and carries a plain-language fit reason. No post was sent, replied to or liked by this run.',
  ];
  if (run.qualified === 0) lines.push('', 'This run found no qualified leads. That is the real result for these sources and queries.');
  return lines.join('\n') + '\n';
}

export function buildSamplePack(leads: SheetLead[]): string {
  const top = [...leads].sort((a, b) => Number(b.score) - Number(a.score)).slice(0, 5);
  const out = ['# Sample pack', '', `Lead cards shown: ${top.length} of ${leads.length} qualified.`, ''];
  top.forEach((l, i) => {
    out.push(`## Lead ${i + 1}: ${l.title || l.url}`, `- Source: ${l.source}`, `- Link: ${l.url}`, `- Matched: ${l.matched_terms.join(', ')}`, `- Fit: ${l.fit_reason}`, '');
  });
  const drafts = leads.filter((l) => l.draftable && l.draft_body).slice(0, 2);
  out.push(`## Drafted replies (${drafts.length} shown, review-only, not sent)`, '');
  drafts.forEach((l, i) => out.push(`### Draft ${i + 1} for ${l.url}`, `Status: ${l.draft_status ?? 'pending'}`, '', l.draft_body!, ''));
  if (!drafts.length) out.push('No draftable lead yet.', '');
  return out.join('\n');
}
