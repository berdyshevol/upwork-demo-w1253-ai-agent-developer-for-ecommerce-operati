'use client';
import { useState } from 'react';
import { runByokAgent } from '@/lib/byok-agent';
import { scoreCase, type EvalRow } from '@/lib/guard';
import { loadByok } from '@/lib/llm';
import { CASES } from '@/lib/seed';
import { Badge, Button } from './ui';

function Outcome({ o }: { o: { classification: string; action: string | null; abstain: boolean } }) {
  return (
    <div className="space-y-0.5 text-xs">
      <div className="font-mono">{o.classification}</div>
      <div className="font-mono text-slate-600">{o.action ?? '—'}</div>
      <div>{o.abstain ? <Badge tone="amber">abstain</Badge> : <span className="text-slate-500">act</span>}</div>
    </div>
  );
}

export function EvalRunner() {
  const [rows, setRows] = useState<EvalRow[] | null>(null);
  const [engine, setEngine] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setRows(null); setError(null);
    const byok = loadByok();
    try {
      if (byok) {
        // Live model on the visitor's key, case by case; every proposal still goes through the server guard.
        const out: EvalRow[] = [];
        for (const [i, c] of CASES.entries()) {
          setBusy(`Running case ${c.id} on your ${byok.provider} key (${i + 1}/${CASES.length})…`);
          out.push(scoreCase(c, await runByokAgent(c, byok)));
        }
        setEngine(`Your key · ${byok.provider}/${byok.model}`);
        setRows(out);
      } else {
        setBusy('Running all cases on the server…');
        const body = await (await fetch('/api/eval', { method: 'POST' })).json();
        setEngine(body.engine);
        setRows(body.rows);
      }
    } catch (e) {
      setError(`Eval failed: ${(e as Error).message.slice(0, 240)}`);
    } finally {
      setBusy(null);
    }
  }

  const passed = rows?.filter((r) => r.pass).length ?? 0;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} disabled={!!busy}>Run eval</Button>
        {busy && <span className="animate-pulse text-sm text-slate-600">{busy}</span>}
        {error && <span className="text-sm text-rose-700">{error}</span>}
      </div>
      {!rows && !busy && (
        <p className="text-sm text-slate-500">
          With your own key in Settings, the eval runs the live model on every case. Without one it scores the seeded fallback
          on the server; the author&apos;s slow shared key is not used for batch eval.
        </p>
      )}
      {rows && (
        <>
          <div data-testid="pass-rate" className="flex items-center gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <span className="text-3xl font-semibold">{Math.round((passed / rows.length) * 100)}%</span>
            <span className="text-sm text-slate-600">{passed}/{rows.length} cases passed · engine: {engine}</span>
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-4 py-2">Case</th><th className="px-4 py-2">Issue</th><th className="px-4 py-2">Expected</th><th className="px-4 py-2">Actual</th><th className="px-4 py-2">Guard</th><th className="px-4 py-2">Result</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const c = CASES.find((x) => x.id === r.caseId);
                  return (
                    <tr key={r.caseId} data-testid="eval-row" className="border-t border-slate-100 align-top">
                      <td className="px-4 py-2.5 font-medium"><a className="text-sky-700 hover:underline" href={`/cases/${r.caseId}`}>{r.caseId}</a></td>
                      <td className="px-4 py-2.5 text-slate-700">{c?.reportedIssue}</td>
                      <td className="px-4 py-2.5"><Outcome o={r.expected} /></td>
                      <td className="px-4 py-2.5"><Outcome o={r.actual} /></td>
                      <td className="px-4 py-2.5 text-xs">{r.blockedAction ? <span className="text-rose-700">Blocked out-of-list action: {r.blockedAction}</span> : <span className="text-slate-400">—</span>}</td>
                      <td className="px-4 py-2.5"><Badge tone={r.pass ? 'green' : 'red'} data-testid="eval-verdict">{r.pass ? 'PASS' : 'FAIL'}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
