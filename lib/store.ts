import 'server-only';
import { cookies } from 'next/headers';
import type { ActionId } from './types';
import type { CaseStatus } from './status';

/**
 * Reviewer decisions live in a cookie (docs: .claude/adr/0001). Serverless
 * instances share no memory, so nothing the visitor does is held on the server.
 */
const COOKIE = 'triage-decisions';
const MAX = 12; // ~250 bytes each once encoded: stays well under the 4 KB cookie limit

export type Decision = 'approved' | 'edited' | 'rejected';
export interface DecisionRecord {
  caseId: string;
  decision: Decision;
  action: ActionId | null;
  proposed: ActionId | null;
  note?: string;
  at: string;
}

export async function readDecisions(): Promise<DecisionRecord[]> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return [];
  try {
    const v = JSON.parse(decodeURIComponent(raw));
    return Array.isArray(v) ? (v as DecisionRecord[]) : [];
  } catch {
    return [];
  }
}

/** Only from a server action or route handler. Keeps the newest MAX entries (cookie < 4 KB). */
export async function appendDecision(rec: DecisionRecord): Promise<void> {
  const next = [...(await readDecisions()), rec].slice(-MAX);
  (await cookies()).set(COOKIE, encodeURIComponent(JSON.stringify(next)), {
    path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 7,
  });
}

export function statusOf(caseId: string, all: DecisionRecord[]): CaseStatus {
  const last = [...all].reverse().find((d) => d.caseId === caseId);
  if (!last) return 'open';
  return last.decision === 'rejected' ? 'rejected' : 'executed';
}
