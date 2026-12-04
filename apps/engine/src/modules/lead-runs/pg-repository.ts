import { randomUUID } from 'node:crypto';
import type { SqlConnection } from '../outbound/atomic-dispatch.repository';
import type { LeadRunRepository, RunRecord, StoredDraft, StoredLead } from './lead-run.service';

/** SQL strings are fixed constants; every value is a bound parameter. */
export class PgLeadRunRepository implements LeadRunRepository {
  constructor(private readonly db: SqlConnection) {}

  async createRun(run: Omit<RunRecord, 'id'>): Promise<RunRecord> {
    const id = randomUUID();
    await this.db.query(
      'INSERT INTO lead_runs(id,workspace_id,product_id,sources,queries,status,started_at) VALUES($1::uuid,$2::uuid,$3,$4::text[],$5::text[],$6,$7::timestamptz)',
      [id, run.workspaceId, run.productId, run.sources, run.queries, run.status, run.startedAt],
    );
    return { ...run, id };
  }

  async finishRun(id: string, patch: Pick<RunRecord, 'threadsScanned' | 'qualified' | 'status' | 'finishedAt'>): Promise<void> {
    await this.db.query(
      'UPDATE lead_runs SET threads_scanned=$2, qualified=$3, status=$4, finished_at=$5::timestamptz WHERE id=$1::uuid',
      [id, patch.threadsScanned, patch.qualified, patch.status, patch.finishedAt],
    );
  }

  async upsertLead(workspaceId: string, lead: Omit<StoredLead, 'id'>): Promise<{ lead: StoredLead; created: boolean }> {
    const id = randomUUID();
    const rows = await this.db.query<{ id: string }>(
      `INSERT INTO leads(id,workspace_id,run_id,source,external_id,product_id,url,title,excerpt,author,posted_at,score,matched_terms,fit_reason,status,draftable,draft_blocked_reason)
       VALUES($1::uuid,$2::uuid,$3::uuid,$4,$5,$6,$7,$8,$9,$10,$11::timestamptz,$12::numeric,$13::text[],$14,$15,$16,$17)
       ON CONFLICT(workspace_id,source,external_id,product_id) DO NOTHING RETURNING id`,
      [id, workspaceId, lead.runId, lead.source, lead.externalId, lead.productId, lead.url, lead.title, lead.excerpt, lead.author,
        lead.postedAt, lead.score, lead.matchedTerms, lead.fitReason, lead.status, lead.draftable, lead.draftBlockedReason],
    );
    if (rows.length) return { lead: { ...lead, id }, created: true };
    const existing = await this.db.query<{ id: string }>(
      'SELECT id FROM leads WHERE workspace_id=$1::uuid AND source=$2 AND external_id=$3 AND product_id=$4',
      [workspaceId, lead.source, lead.externalId, lead.productId],
    );
    return { lead: { ...lead, id: existing[0].id }, created: false };
  }

  async createDraft(workspaceId: string, draft: Omit<StoredDraft, 'id'>): Promise<StoredDraft> {
    const id = randomUUID();
    await this.db.query(
      `INSERT INTO lead_drafts(id,workspace_id,lead_id,body,claims_used,fingerprint,status,status_note) VALUES($1::uuid,$2::uuid,$3::uuid,$4,$5::text[],$6,$7,$8)
       ON CONFLICT(lead_id) DO NOTHING`,
      [id, workspaceId, draft.leadId, draft.body, draft.claimsUsed, draft.fingerprint, draft.status, draft.statusNote],
    );
    await this.db.query("UPDATE leads SET status='drafted', updated_at=clock_timestamp() WHERE id=$1::uuid AND workspace_id=$2::uuid AND status='new'", [draft.leadId, workspaceId]);
    return { ...draft, id };
  }

  listRuns(workspaceId: string) {
    return this.db.query(
      'SELECT id,product_id,sources,queries,threads_scanned,qualified,status,started_at,finished_at FROM lead_runs WHERE workspace_id=$1::uuid ORDER BY started_at DESC LIMIT 20',
      [workspaceId],
    );
  }

  listLeads(workspaceId: string, runId?: string) {
    return this.db.query(
      `SELECT l.id,l.run_id,l.source,l.url,l.title,l.author,l.posted_at,l.score,l.matched_terms,l.fit_reason,l.status,l.draftable,l.draft_blocked_reason,
              d.id AS draft_id,d.body AS draft_body,d.status AS draft_status
       FROM leads l LEFT JOIN lead_drafts d ON d.lead_id=l.id AND d.workspace_id=l.workspace_id
       WHERE l.workspace_id=$1::uuid AND ($2::uuid IS NULL OR l.run_id=$2::uuid)
       ORDER BY l.score DESC, l.created_at DESC LIMIT 200`,
      [workspaceId, runId ?? null],
    );
  }

  /** Records a human decision only. Approving does not send or post anything. */
  async decideDraft(workspaceId: string, draftId: string, decision: 'approved' | 'rejected', note: string): Promise<boolean> {
    const rows = await this.db.query<{ lead_id: string }>(
      "UPDATE lead_drafts SET status=$3, status_note=$4, decided_at=clock_timestamp() WHERE id=$1::uuid AND workspace_id=$2::uuid AND status='pending' RETURNING lead_id",
      [draftId, workspaceId, decision, note.slice(0, 500)],
    );
    if (!rows.length) return false;
    await this.db.query('UPDATE leads SET status=$3, updated_at=clock_timestamp() WHERE id=$1::uuid AND workspace_id=$2::uuid', [rows[0].lead_id, workspaceId, decision]);
    return true;
  }
}
