import { z } from 'zod';

export const CLASSIFICATIONS = ['cancellation', 'partial_refund', 'fulfillment_delay', 'data_mismatch', 'unknown'] as const;
export type Classification = (typeof CLASSIFICATIONS)[number];

/** The ONLY actions the agent may recommend. Anything else is blocked by the guard. */
export const ACTIONS = {
  cancel_order: 'Cancel order in Shopify + Odoo',
  issue_partial_refund: 'Issue partial refund',
  reship: 'Reship order',
  contact_carrier_and_notify: 'Contact carrier + send customer delay notice',
  correct_odoo_record: 'Correct Odoo record',
  escalate: 'Escalate to ops lead',
} as const;
export type ActionId = keyof typeof ACTIONS;
export const ACTION_IDS = Object.keys(ACTIONS) as ActionId[];
export const ActionIdSchema = z.enum(ACTION_IDS as [ActionId, ...ActionId[]]);

/** Below this the agent abstains no matter what it proposed. */
export const CONFIDENCE_THRESHOLD = 0.7;

export function confidenceLevel(c: number): 'High' | 'Medium' | 'Low' {
  return c >= 0.85 ? 'High' : c >= CONFIDENCE_THRESHOLD ? 'Medium' : 'Low';
}

export interface CaseSeed {
  id: string;
  orderId: string;
  channel: 'Shopify' | 'Amazon';
  intakeType: string;
  reportedIssue: string;
  openedAt: string;
  expected: { classification: Classification; action: ActionId | null; abstain: boolean };
}

/**
 * What the model is allowed to say. recommendedAction is a free string on purpose:
 * the guard, not the parser, decides whether it is on the allow-list, so a
 * blocked proposal is visible in the trace rather than a silent parse error.
 */
export const RawDecisionSchema = z.object({
  classification: z.string(),
  confidence: z.coerce.number().min(0).max(1),
  summary: z.array(z.object({ text: z.string().min(1), sourceRef: z.string() })).max(8),
  recommendedAction: z.string().nullable(),
  abstainReason: z.string().nullable().optional(),
});
export type RawDecision = z.infer<typeof RawDecisionSchema>;

export type TraceStep =
  | { kind: 'tool'; id: string; tool: string; input: Record<string, unknown>; output: unknown }
  | { kind: 'model'; id: string; note: string; proposal?: unknown }
  | { kind: 'guard'; id: string; status: 'passed' | 'blocked' | 'warning'; message: string };

export interface Claim { text: string; sourceRef: string; href: string; label: string }

export interface AgentResult {
  caseId: string;
  classification: Classification;
  confidence: number;
  summary: Claim[];
  recommendedAction: ActionId | null;
  abstain: boolean;
  abstainReason: string | null;
  blockedAction: string | null;
  trace: TraceStep[];
  engine: string;
}
