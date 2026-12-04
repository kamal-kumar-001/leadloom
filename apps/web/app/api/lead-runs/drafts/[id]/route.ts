import { NextResponse } from 'next/server';
import { engineCall } from '../../../../../lib/engine-server';
import { engineTokenForSession } from '../../../../../lib/engine-token';

/** Records approve/reject on a draft. Nothing is posted or sent. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try { if (new URL(req.headers.get('origin') || '').host !== req.headers.get('host')) throw new Error(); } catch { return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
  const token = await engineTokenForSession(req);
  if (!token) return NextResponse.json({ error: 'Please sign in again' }, { status: 401 });
  const { id } = await ctx.params;
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 }); }
  try {
    const res = await engineCall(`/lead-runs/drafts/${encodeURIComponent(id)}/decision`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({ error: 'Unexpected engine response' }));
    return NextResponse.json(data, { status: res.status, headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ error: 'Lead service unavailable' }, { status: 503 }); }
}
