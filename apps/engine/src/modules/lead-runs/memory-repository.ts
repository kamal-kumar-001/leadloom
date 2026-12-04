import { randomUUID } from 'node:crypto';
import type { LeadRunRepository, RunRecord, StoredDraft, StoredLead } from './lead-run.service';

/** Test/dev repository. The Postgres repository implements the same interface. */
export class MemoryLeadRunRepository implements LeadRunRepository {
  runs = new Map<string, RunRecord>();
  leads = new Map<string, StoredLead>();
  drafts = new Map<string, StoredDraft>();
  async createRun(run: Omit<RunRecord, 'id'>) {
    const rec = { ...run, id: randomUUID() };
    this.runs.set(rec.id, rec);
    return rec;
  }
  async finishRun(id: string, patch: Pick<RunRecord, 'threadsScanned' | 'qualified' | 'status' | 'finishedAt'>) {
    const run = this.runs.get(id);
    if (run) Object.assign(run, patch);
  }
  async upsertLead(workspaceId: string, lead: Omit<StoredLead, 'id'>) {
    const key = `${workspaceId}|${lead.source}|${lead.externalId}|${lead.productId}`;
    const existing = Array.from(this.leads.entries()).find(([k]) => k.startsWith(key));
    if (existing) return { lead: existing[1], created: false };
    const stored = { ...lead, id: randomUUID() };
    this.leads.set(`${key}|${stored.id}`, stored);
    return { lead: stored, created: true };
  }
  async createDraft(_workspaceId: string, draft: Omit<StoredDraft, 'id'>) {
    const dup = Array.from(this.drafts.values()).find((d) => d.leadId === draft.leadId);
    if (dup) return dup;
    const stored = { ...draft, id: randomUUID() };
    this.drafts.set(stored.id, stored);
    return stored;
  }
}
