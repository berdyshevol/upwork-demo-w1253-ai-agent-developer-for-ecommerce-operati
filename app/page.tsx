import { QueueTable } from '@/components/queue-table';
import { CASES } from '@/lib/seed';
import { readDecisions, statusOf } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function QueuePage() {
  const decisions = await readDecisions();
  const rows = CASES.map((c) => ({
    id: c.id, orderId: c.orderId, channel: c.channel, intakeType: c.intakeType, reportedIssue: c.reportedIssue,
    openedAt: c.openedAt, status: statusOf(c.id, decisions),
  }));
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Exception queue</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Open a case and the agent pulls evidence from Shopify, Odoo, Amazon and the carrier, classifies it, cites every claim,
          and recommends one allow-listed action, or abstains. Nothing executes until a reviewer approves it.
        </p>
      </div>
      <QueueTable rows={rows} types={[...new Set(CASES.map((c) => c.intakeType))]} />
      <p className="text-xs text-slate-500">Reviewer decisions are kept in a cookie in this browser, so each visitor has their own queue. Clearing cookies resets it.</p>
    </div>
  );
}
