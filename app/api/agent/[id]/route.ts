import { NextResponse } from 'next/server';
import { getCase } from '@/lib/seed';
import { createSharedJob, pollSharedJob, runSeeded, sharedUrl } from '@/lib/server-agent';

export const dynamic = 'force-dynamic';

/**
 * Server-side agent run for visitors without their own key.
 * - DEMO_LLM_URL set: queue a job on the author's shared endpoint, return its id (client polls GET).
 * - not set: the fallback is off; return the seeded result and tell the UI to show the BYOK hint.
 */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const c = getCase((await ctx.params).id);
  if (!c) return NextResponse.json({ error: 'unknown case' }, { status: 404 });
  if (!sharedUrl()) return NextResponse.json({ status: 'done', result: runSeeded(c), hint: true });
  const created = await createSharedJob(c);
  if (created.status === 'queued') return NextResponse.json(created);
  // Rate-limited or unreachable: still show a grounded result, and say why.
  return NextResponse.json({ status: 'done', result: runSeeded(c), hint: true, notice: created.status === 'rate_limited'
    ? 'The shared key is busy (rate-limited). Showing the seeded result; retry in a minute or add your own key.'
    : `The shared endpoint failed (${created.error}). Showing the seeded result.` });
}

/** One poll of a shared job. The client calls this every ~2 s and gives up after ~3 minutes. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const c = getCase((await ctx.params).id);
  const job = new URL(req.url).searchParams.get('job');
  if (!c || !job) return NextResponse.json({ error: 'unknown case or job' }, { status: 404 });
  return NextResponse.json(await pollSharedJob(c, job));
}
