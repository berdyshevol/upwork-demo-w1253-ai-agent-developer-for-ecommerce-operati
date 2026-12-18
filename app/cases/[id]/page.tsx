import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CaseWorkbench } from '@/components/case-workbench';
import { Badge, Card, STATUS_TONE } from '@/components/ui';
import { DATA, getCase } from '@/lib/seed';
import { STATUS_LABEL } from '@/lib/status';
import { readDecisions, statusOf } from '@/lib/store';
import { ACTIONS } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const c = getCase((await params).id);
  if (!c) notFound();
  const all = await readDecisions();
  const decisions = all.filter((d) => d.caseId === c.id);
  const status = statusOf(c.id, all);

  const shop = DATA.shopify.find((o) => o.id === c.orderId);
  const amz = DATA.amazon.find((o) => o.amazonOrderId === c.orderId);
  const facts: [string, string][] = [
    ['Order', c.orderId],
    ['Channel', c.channel],
    ['Customer', shop?.customer ?? (amz ? 'Amazon buyer (PII masked by SP-API)' : '—')],
    ['Order total', shop ? `$${shop.total.toFixed(2)}` : amz ? `$${amz.orderTotal.toFixed(2)}` : '—'],
    ['Intake type', c.intakeType],
    ['Reported issue', c.reportedIssue],
    ['Opened', c.openedAt],
  ];

  const auditLog = (
    <Card title="Audit log" data-testid="audit-log">
      {decisions.length === 0 ? (
        <p className="text-sm text-slate-500">No reviewer decisions yet. The agent cannot execute anything on its own.</p>
      ) : (
        <ol className="space-y-2 text-sm">
          {[...decisions].reverse().map((d) => (
            <li key={d.at} className="flex flex-wrap items-baseline gap-2">
              <span className="font-mono text-xs text-slate-500">{d.at.replace('T', ' ').slice(0, 19)} UTC</span>
              <Badge tone={d.decision === 'rejected' ? 'red' : 'green'}>{d.decision === 'approved' ? 'Approved' : d.decision === 'edited' ? 'Edited' : 'Rejected'}</Badge>
              <span>
                {d.decision === 'rejected'
                  ? `Rejected recommendation${d.proposed ? `: ${ACTIONS[d.proposed]}` : ''}. Nothing executed.`
                  : `Executed (simulated): ${d.action ? ACTIONS[d.action] : ''}`}
                {d.decision === 'edited' && d.proposed ? ` (agent proposed: ${ACTIONS[d.proposed]})` : ''}
                {d.note ? ` · “${d.note}”` : ''}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/" className="text-sm text-sky-700 hover:underline">← Queue</Link>
        <h1 className="text-xl font-semibold">Case {c.id} <span className="font-normal text-slate-500">· {c.reportedIssue}</span></h1>
        <Badge tone={STATUS_TONE[status]} data-testid="case-status">{STATUS_LABEL[status]}</Badge>
      </div>
      <CaseWorkbench caseSeed={c} facts={facts} status={status} auditLog={auditLog} />
    </div>
  );
}
