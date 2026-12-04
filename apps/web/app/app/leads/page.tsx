import React from 'react';
import { engineCall } from '../../../lib/engine-server';
import { engineTokenForSession } from '../../../lib/engine-token';
import { LeadsView, type LeadRow, type RunRow } from '../../../components/leads/leads-view';

export const dynamic = 'force-dynamic';

async function load<T>(path: string, token: string): Promise<T | null> {
  try {
    const res = await engineCall(path, { headers: { Authorization: `Bearer ${token}` } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch { return null; }
}

export default async function LeadsPage() {
  const token = await engineTokenForSession();
  if (!token) return <p role="alert" className="p-6 text-sm text-text-secondary">Please sign in again. No leads were loaded.</p>;
  const [runs, leads] = await Promise.all([
    load<{ runs: RunRow[] }>('/lead-runs', token),
    load<{ leads: LeadRow[] }>('/lead-runs/leads', token),
  ]);
  if (!runs || !leads) return <p role="alert" className="p-6 text-sm text-text-secondary">The lead service is unavailable. Nothing is shown rather than placeholder data.</p>;
  return <LeadsView runs={runs.runs} leads={leads.leads} />;
}
