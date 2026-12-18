import type { TraceStep } from '@/lib/types';
import { Badge } from './ui';

const notFound = (o: unknown): boolean => !!o && typeof o === 'object' && (o as { found?: boolean }).found === false;

export function TraceView({ trace }: { trace: TraceStep[] }) {
  return (
    <ol data-testid="trace" className="space-y-3">
      {trace.map((s) => {
        if (s.kind === 'tool') {
          return (
            <li key={s.id} id={`trace-${s.id}`} data-testid="trace-step" className="rounded-md border border-slate-200 p-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-mono text-xs text-slate-400">{s.id}</span>
                <span className="font-mono font-semibold">{s.tool}</span>
                {notFound(s.output) && <Badge tone="red">not found</Badge>}
              </div>
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Input</p>
              <pre className="mt-1 overflow-x-auto rounded bg-slate-50 p-2 text-xs">{JSON.stringify(s.input)}</pre>
              <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Returned</p>
              <pre className="mt-1 max-h-56 overflow-auto rounded bg-slate-50 p-2 text-xs">{JSON.stringify(s.output, null, 2)}</pre>
            </li>
          );
        }
        if (s.kind === 'model') {
          return (
            <li key={s.id} className="rounded-md border border-violet-200 bg-violet-50/50 p-3 text-sm">
              <div className="flex items-center gap-2"><Badge tone="violet">model</Badge><span className="text-slate-700">{s.note}</span></div>
              <details className="mt-2"><summary className="cursor-pointer text-xs text-slate-500">Raw proposal</summary>
                <pre className="mt-1 overflow-x-auto rounded bg-white p-2 text-xs">{JSON.stringify(s.proposal, null, 2)}</pre>
              </details>
            </li>
          );
        }
        const tone = s.status === 'blocked' ? 'red' : s.status === 'passed' ? 'green' : 'amber';
        return (
          <li key={s.id} data-testid={s.status === 'blocked' ? 'guard-blocked' : 'guard-step'} className="flex items-start gap-2 rounded-md border border-slate-200 p-3 text-sm">
            <Badge tone={tone}>guard · {s.status}</Badge><span>{s.message}</span>
          </li>
        );
      })}
    </ol>
  );
}
