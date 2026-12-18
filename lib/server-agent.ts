import 'server-only';
import { applyGuard, scoreCase } from './guard';
import { decisionPromptWithEvidence, parseDecision, planToolCalls, type PlannedCall } from './agent';
import { SEEDED_DECISIONS } from './seeded';
import { CASES } from './seed';
import { runTool, isToolName } from './tools';
import type { AgentResult, CaseSeed, RawDecision, TraceStep } from './types';

export const ENGINE_SEEDED = 'Seeded fallback (no live model)';
export const ENGINE_SHARED = "Shared key · author's endpoint";

/** Execute tool calls server-side, in order, and record each as a trace step. */
export function executeCalls(calls: { tool: string; input: unknown }[]): TraceStep[] {
  return calls.slice(0, 12).flatMap((call, i): TraceStep[] => {
    if (!isToolName(call.tool)) return [];
    let output: unknown;
    try { output = runTool(call.tool, call.input); } catch (e) { output = { error: `invalid input: ${(e as Error).message.slice(0, 200)}` }; }
    return [{ kind: 'tool', id: `T${i + 1}`, tool: call.tool, input: (call.input ?? {}) as Record<string, unknown>, output }];
  });
}

export function runSeeded(c: CaseSeed): AgentResult {
  const steps = executeCalls(planToolCalls(c));
  return applyGuard(c, SEEDED_DECISIONS[c.id] ?? null, steps, ENGINE_SEEDED,
    'Seeded model output (no live model configured). Tool calls above were executed for real against the mock tools.');
}

export function runEvalSeeded() {
  const results = CASES.map(runSeeded);
  return { engine: ENGINE_SEEDED, rows: CASES.map((c, i) => scoreCase(c, results[i])) };
}

export function guardFromClient(c: CaseSeed, raw: RawDecision | null, calls: PlannedCall[] | { tool: string; input: unknown }[], engine: string): AgentResult {
  return applyGuard(c, raw, executeCalls(calls), engine, `Model proposal from ${engine}, re-checked on the server.`);
}

// ---- Shared fallback: the author's slow async job queue. No credential here. ----

export function sharedUrl(): string | null {
  const u = process.env.DEMO_LLM_URL;
  return u && /^https?:\/\//.test(u) ? u.replace(/\/$/, '') : null;
}

export type SharedCreate = { status: 'queued'; jobId: number | string } | { status: 'rate_limited' } | { status: 'error'; error: string };

export async function createSharedJob(c: CaseSeed): Promise<SharedCreate> {
  const base = sharedUrl();
  if (!base) return { status: 'error', error: 'shared fallback is off' };
  const steps = executeCalls(planToolCalls(c));
  const evidence = steps.flatMap((s) => (s.kind === 'tool' ? [{ tool: s.tool, input: s.input, output: s.output }] : []));
  const prompt = decisionPromptWithEvidence(c, evidence);
  try {
    const created = await fetch(base, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prompt, profile: 'simple' }),
    });
    if (created.status === 429) return { status: 'rate_limited' };
    if (!created.ok) return { status: 'error', error: `shared endpoint answered ${created.status}` };
    const { id } = (await created.json()) as { id: number | string };
    return { status: 'queued', jobId: id };
  } catch (e) {
    return { status: 'error', error: `shared endpoint unreachable: ${(e as Error).message}` };
  }
}

export type SharedPoll = { status: 'running' } | { status: 'done'; result: AgentResult } | { status: 'error'; error: string };

export async function pollSharedJob(c: CaseSeed, jobId: string): Promise<SharedPoll> {
  const base = sharedUrl();
  if (!base) return { status: 'error', error: 'shared fallback is off' };
  if (!/^[\w-]{1,40}$/.test(jobId)) return { status: 'error', error: 'bad job id' };
  try {
    const res = await fetch(`${base}/${jobId}`, { cache: 'no-store' });
    if (res.status === 429) return { status: 'running' };
    const job = (await res.json()) as { status: string; response?: string; error?: string };
    if (job.status === 'running' || job.status === 'queued') return { status: 'running' };
    if (job.status !== 'done') return { status: 'error', error: job.error ?? `job ${job.status}` };
    const steps = executeCalls(planToolCalls(c));
    const raw = parseDecision(job.response ?? '');
    return { status: 'done', result: applyGuard(c, raw, steps, ENGINE_SHARED, 'Model decision from the shared endpoint (evidence gathered by the fixed plan, one model call).') };
  } catch (e) {
    return { status: 'error', error: `shared endpoint unreachable: ${(e as Error).message}` };
  }
}
