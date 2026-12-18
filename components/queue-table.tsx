'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Badge, STATUS_TONE } from './ui';
import { STATUS_LABEL, type CaseStatus } from '@/lib/status';

interface Row { id: string; orderId: string; channel: string; intakeType: string; reportedIssue: string; openedAt: string; status: CaseStatus }

export function QueueTable({ rows, types }: { rows: Row[]; types: string[] }) {
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const shown = rows.filter((r) => (type === 'all' || r.intakeType === type) && (status === 'all' || r.status === status));
  const sel = 'rounded-md border border-slate-300 bg-white px-2 py-1 text-sm';
  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-4 py-3 text-sm">
        <label className="flex items-center gap-2">Type
          <select className={sel} value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All types</option>
            {types.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2">Status
          <select className={sel} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="open">Awaiting review</option>
            <option value="executed">Executed (simulated)</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>
        <span className="ml-auto text-slate-500">{shown.length} of {rows.length} cases</span>
      </div>
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr><th className="px-4 py-2">Case</th><th className="px-4 py-2">Order ID</th><th className="px-4 py-2">Channel</th><th className="px-4 py-2">Type</th><th className="px-4 py-2">Reported issue</th><th className="px-4 py-2">Opened</th><th className="px-4 py-2">Status</th></tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.id} data-testid="case-row" className="border-t border-slate-100 hover:bg-slate-50">
              <td className="px-4 py-2.5 font-medium"><Link className="text-sky-700 hover:underline" href={`/cases/${r.id}`}>Case {r.id}</Link></td>
              <td className="px-4 py-2.5 font-mono text-xs">{r.orderId}</td>
              <td className="px-4 py-2.5"><Badge tone={r.channel === 'Amazon' ? 'violet' : 'blue'}>{r.channel}</Badge></td>
              <td className="px-4 py-2.5 text-slate-600">{r.intakeType}</td>
              <td className="px-4 py-2.5">{r.reportedIssue}</td>
              <td className="px-4 py-2.5 text-slate-500">{r.openedAt}</td>
              <td className="px-4 py-2.5"><Badge tone={STATUS_TONE[r.status]} data-testid="status-badge">{STATUS_LABEL[r.status]}</Badge></td>
            </tr>
          ))}
          {shown.length === 0 && (
            <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500">No cases match these filters.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
