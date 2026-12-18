'use client';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { recordDecision } from '@/app/actions';
import { runByokAgent } from '@/lib/byok-agent';
import { loadByok } from '@/lib/llm';
import { POLICY } from '@/lib/seed';
import type { CaseStatus } from '@/lib/status';
import { ACTION_IDS, ACTIONS, confidenceLevel, type ActionId, type AgentResult, type CaseSeed } from '@/lib/types';
import { Badge, Button, Card } from './ui';
import { TraceView } from './trace-view';

export const HINT = 'Choose a provider and paste your API key in Settings to enable live AI.';
const POLL_MS = 2000;
const GIVE_UP_MS = 180_000;

type Phase =
  | { kind: 'running'; label: string }
  | { kind: 'shared'; startedAt: number; elapsed: number }
  | { kind: 'done' }
  | { kind: 'error'; message: string };

export function CaseWorkbench({ caseSeed: c, facts, status, auditLog }: { caseSeed: CaseSeed; facts: [string, string][]; status: CaseStatus; auditLog: ReactNode }) {
  const [phase, setPhase] = useState<Phase>({ kind: 'running', label: 'Starting agent…' });
  const [result, setResult] = useState<AgentResult | null>(null);
  const [hint, setHint] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const run = useRef(0);

  async function runServer(token: number) {
    setPhase({ kind: 'running', label: 'Agent is calling tools on the server…' });
    const res = await fetch(`/api/agent/${c.id}`, { method: 'POST' });
    const body = await res.json();
    if (token !== run.current) return;
    if (body.status === 'done') {
      setResult(body.result); setHint(!!body.hint); setNotice(body.notice ?? null); setPhase({ kind: 'done' });
      return;
    }
    // Queued on the author's shared endpoint: poll, bounded.
    const startedAt = Date.now();
    setHint(true);
    while (token === run.current) {
      const elapsed = Date.now() - startedAt;
      if (elapsed > GIVE_UP_MS) {
        setPhase({ kind: 'error', message: 'The shared key did not answer within 3 minutes. Try again later, or add your own key in Settings for instant replies.' });
        return;
      }
      setPhase({ kind: 'shared', startedAt, elapsed });
      await new Promise((r) => setTimeout(r, POLL_MS));
      const p = await (await fetch(`/api/agent/${c.id}?job=${encodeURIComponent(body.jobId)}`)).json();
      if (token !== run.current) return;
      if (p.status === 'done') { setResult(p.result); setPhase({ kind: 'done' }); return; }
      if (p.status === 'error') { setPhase({ kind: 'error', message: `Shared key failed: ${p.error}` }); return; }
    }
  }

  async function start(useOwnKey = true) {
    const token = ++run.current;
    setResult(null); setNotice(null); setHint(false);
    const byok = useOwnKey ? loadByok() : null;
    try {
      if (byok) {
        setPhase({ kind: 'running', label: `Agent is running on your ${byok.provider} key (${byok.model})…` });
        const r = await runByokAgent(c, byok);
        if (token !== run.current) return;
        setResult(r); setPhase({ kind: 'done' });
      } else {
        await runServer(token);
      }
    } catch (e) {
      if (token !== run.current) return;
      setPhase({ kind: 'error', message: `${byok ? 'Your provider returned an error' : 'Agent run failed'}: ${(e as Error).message.slice(0, 240)}` });
    }
  }

  useEffect(() => {
    void start();
    return () => { run.current++; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.id]);

  const cited = result ? [...new Set(result.summary.filter((s) => s.sourceRef.startsWith('policy:')).map((s) => s.sourceRef.slice(7)))] : [];

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Card title="Order facts">
          <dl className="grid grid-cols-[8rem_1fr] gap-y-1.5 text-sm">
            {facts.map(([k, v]) => (<Fragment key={k}><dt className="text-slate-500">{k}</dt><dd>{v}</dd></Fragment>))}
          </dl>
        </Card>
        <Card title="Tool-call trace" right={result && <span className="text-xs text-slate-500">{result.trace.filter((t) => t.kind === 'tool').length} tool calls</span>}>
          {result ? <TraceView trace={result.trace} /> : <p className="text-sm text-slate-500">Waiting for the agent…</p>}
        </Card>
      </div>

      <div className="space-y-4">
        {phase.kind === 'running' && <Card><p className="animate-pulse text-sm text-slate-600">{phase.label}</p></Card>}
        {phase.kind === 'shared' && (
          <Card>
            <p className="text-sm text-slate-700">Answering on the author&apos;s shared key, this takes a while. Add your own key in Settings for instant replies.</p>
            <p className="mt-2 text-xs text-slate-500">Evidence gathered; waiting for the model in the shared queue… {Math.round(phase.elapsed / 1000)} s elapsed (gives up at 180 s).</p>
          </Card>
        )}
        {phase.kind === 'error' && (
          <Card>
            <p className="text-sm text-rose-700">{phase.message}</p>
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" onClick={() => start()}>Retry</Button>
              <Button variant="secondary" onClick={() => start(false)}>Run without my key</Button>
            </div>
          </Card>
        )}

        {result && phase.kind === 'done' && (
          <div data-testid="agent-result" className="space-y-4">
            <Card title="Agent decision" right={<span data-testid="engine" className="text-xs text-slate-500">Engine: {result.engine}</span>}>
              {hint && <p className="mb-3 rounded-md bg-sky-50 px-3 py-2 text-sm text-sky-800">{HINT}</p>}
              {notice && <p className="mb-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm text-slate-500">Classification</span>
                <Badge tone="violet"><span data-testid="classification">{result.classification}</span></Badge>
                <span className="text-sm text-slate-500">Confidence</span>
                <Badge tone={result.confidence >= 0.85 ? 'green' : result.confidence >= 0.7 ? 'amber' : 'red'}>
                  <span data-testid="confidence">{confidenceLevel(result.confidence)} ({result.confidence.toFixed(2)})</span>
                </Badge>
              </div>

              <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">What happened</h3>
              <ul data-testid="summary" className="mt-2 space-y-2 text-sm">
                {result.summary.map((s, i) => (
                  <li key={i} data-testid="summary-claim" className="leading-relaxed">
                    {s.text}{' '}
                    <a data-testid="citation" href={s.href} className="whitespace-nowrap rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-sky-700 hover:bg-sky-50">{s.label}</a>
                  </li>
                ))}
              </ul>

              {result.abstain ? (
                <div data-testid="abstain" className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
                  <p className="font-semibold text-amber-900">Abstain — needs human review</p>
                  <p className="mt-1 text-amber-900">{result.abstainReason}</p>
                  <p className="mt-2 text-xs text-amber-800">No action is offered. Investigate in the source systems and resolve the case manually.</p>
                </div>
              ) : result.recommendedAction && (
                <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Recommended next action</p>
                  <p data-testid="recommendation" className="mt-1 font-medium">{ACTIONS[result.recommendedAction]}</p>
                  <ReviewControls caseId={c.id} proposed={result.recommendedAction} status={status} />
                </div>
              )}
            </Card>

            {cited.length > 0 && (
              <Card title="Policy clauses cited">
                <ul className="space-y-2 text-sm">
                  {cited.map((id) => {
                    const cl = POLICY.clauses.find((p) => p.id === id);
                    return cl && (
                      <li key={id} id={`policy-${id}`} className="rounded-md p-2"><span className="font-mono text-xs font-semibold">{id}</span> {cl.text}</li>
                    );
                  })}
                </ul>
              </Card>
            )}
          </div>
        )}
        {auditLog}
      </div>
    </div>
  );
}

function ReviewControls({ caseId, proposed, status }: { caseId: string; proposed: ActionId; status: CaseStatus }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [edited, setEdited] = useState<ActionId>(proposed);
  const [note, setNote] = useState('');

  if (status !== 'open') {
    return <p className="mt-3 text-sm text-slate-600">A reviewer has already decided this case; see the audit log.</p>;
  }

  async function decide(decision: 'approved' | 'edited' | 'rejected', action: ActionId | null, n?: string) {
    setBusy(true);
    try {
      await recordDecision({ caseId, decision, action, proposed, note: n });
      setOpen(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3">
      <p className="text-xs text-slate-500">Nothing runs until you decide. Execution is simulated.</p>
      <div className="mt-2 flex gap-2">
        <Button disabled={busy} onClick={() => decide('approved', proposed)}>Approve</Button>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger asChild><Button variant="secondary" disabled={busy}>Edit</Button></Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-slate-900/40" />
            <Dialog.Content className="fixed left-1/2 top-1/2 w-[28rem] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white p-5 shadow-xl">
              <Dialog.Title className="font-semibold">Edit the action before executing</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-slate-600">Only actions on the allow-list can be executed.</Dialog.Description>
              <label className="mt-4 block text-sm">Action to execute
                <select className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5" value={edited} onChange={(e) => setEdited(e.target.value as ActionId)}>
                  {ACTION_IDS.map((a) => <option key={a} value={a}>{ACTIONS[a]}</option>)}
                </select>
              </label>
              <label className="mt-3 block text-sm">Reviewer note (optional)
                <input className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1.5" maxLength={80} value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
              <div className="mt-5 flex justify-end gap-2">
                <Dialog.Close asChild><Button variant="secondary">Cancel</Button></Dialog.Close>
                <Button disabled={busy} onClick={() => decide('edited', edited, note)}>Execute edited action</Button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <Button variant="danger" disabled={busy} onClick={() => decide('rejected', null)}>Reject</Button>
      </div>
    </div>
  );
}
