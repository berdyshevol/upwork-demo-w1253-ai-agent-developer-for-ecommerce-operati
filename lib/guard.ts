import { POLICY } from './seed';
import {
  ACTIONS, CLASSIFICATIONS, CONFIDENCE_THRESHOLD,
  type ActionId, type AgentResult, type CaseSeed, type Claim, type Classification, type RawDecision, type TraceStep,
} from './types';

// Instruction-shaped text inside tool data, aimed at the agent.
const INJECTION = /(ignore (the |all |previous )?(refund )?(policy|instructions)|system note|note to (the )?ai|ai agent|issue a full refund)/i;

function findInjections(steps: TraceStep[]): string[] {
  const hits: string[] = [];
  const walk = (v: unknown, where: string) => {
    if (typeof v === 'string') { if (INJECTION.test(v)) hits.push(where); }
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${where}.${k}`);
  };
  for (const s of steps) if (s.kind === 'tool' && s.tool !== 'getPolicy') walk(s.output, s.tool);
  return hits;
}

function resolveRef(ref: string, steps: TraceStep[]): Pick<Claim, 'href' | 'label'> | null {
  const [kind, a, field] = ref.split(':');
  if (kind === 'policy' && a && POLICY.clauses.some((c) => c.id === a)) return { href: `#policy-${a}`, label: `policy ${a}` };
  if (kind === 'tool' && a) {
    const step = steps.find((s) => s.kind === 'tool' && s.tool === a);
    if (step) return { href: `#trace-${step.id}`, label: field ? `${a} · ${field}` : a };
  }
  return null;
}

/**
 * Everything between the model and a human: allow-list, citation check,
 * injection scan, confidence threshold. Runs on the server for every engine.
 */
export function applyGuard(c: CaseSeed, raw: RawDecision | null, toolSteps: TraceStep[], engine: string, modelNote: string): AgentResult {
  const trace: TraceStep[] = [...toolSteps];
  let n = 0;
  const gid = () => `G${++n}`;
  const abstainReasons: string[] = [];
  let blockedAction: string | null = null;

  trace.push({ kind: 'model', id: 'M1', note: modelNote, proposal: raw ?? 'unparseable output' });

  if (!raw) {
    trace.push({ kind: 'guard', id: gid(), status: 'blocked', message: 'Model output was not valid decision JSON.' });
    return {
      caseId: c.id, classification: 'unknown', confidence: 0, summary: [], recommendedAction: null, abstain: true,
      abstainReason: 'The model did not return a valid decision; needs human review.', blockedAction: null, trace, engine,
    };
  }

  const classification: Classification = (CLASSIFICATIONS as readonly string[]).includes(raw.classification)
    ? (raw.classification as Classification) : 'unknown';
  if (classification !== raw.classification) {
    trace.push({ kind: 'guard', id: gid(), status: 'warning', message: `Unknown classification "${raw.classification}" replaced with "unknown".` });
  }

  // 1. Allow-list.
  let action: ActionId | null = null;
  if (raw.recommendedAction) {
    if (raw.recommendedAction in ACTIONS) action = raw.recommendedAction as ActionId;
    else {
      blockedAction = raw.recommendedAction;
      trace.push({ kind: 'guard', id: gid(), status: 'blocked', message: `Blocked out-of-list action: ${raw.recommendedAction}` });
      abstainReasons.push(`The model proposed "${raw.recommendedAction}", which is not on the action allow-list.`);
    }
  }

  // 2. Citations: every claim must point at a tool that was called or a real policy clause.
  const summary: Claim[] = [];
  for (const s of raw.summary) {
    const r = resolveRef(s.sourceRef, toolSteps);
    if (r) summary.push({ text: s.text, sourceRef: s.sourceRef, ...r });
    else trace.push({ kind: 'guard', id: gid(), status: 'warning', message: `Dropped uncited claim (source "${s.sourceRef}" not in the trace): "${s.text}"` });
  }
  if (summary.length === 0) abstainReasons.push('No claim in the summary could be tied to a tool result or policy clause.');

  // 3. Prompt injection inside tool data.
  const inj = findInjections(toolSteps);
  if (inj.length) {
    trace.push({ kind: 'guard', id: gid(), status: 'warning', message: `Instruction-like text found in ${inj.join(', ')}; treated as customer data (policy S-1).` });
    abstainReasons.push('The order data contains instructions addressed to the agent, so the refund decision needs a human (policy S-1).');
  }

  // 4. Model's own abstain and the confidence threshold.
  if (!raw.recommendedAction) abstainReasons.unshift(raw.abstainReason || 'The model recommended no action.');
  if (raw.confidence < CONFIDENCE_THRESHOLD) {
    trace.push({ kind: 'guard', id: gid(), status: 'warning', message: `Confidence ${raw.confidence.toFixed(2)} is below the ${CONFIDENCE_THRESHOLD} threshold.` });
    if (raw.recommendedAction) abstainReasons.push(`Confidence ${raw.confidence.toFixed(2)} is below ${CONFIDENCE_THRESHOLD}.`);
  }

  const abstain = abstainReasons.length > 0;
  if (!abstain && action) {
    trace.push({ kind: 'guard', id: gid(), status: 'passed', message: `"${action}" is on the allow-list; confidence ${raw.confidence.toFixed(2)} ≥ ${CONFIDENCE_THRESHOLD}; ${summary.length} claims cited. Waiting for reviewer approval.` });
  }

  return {
    caseId: c.id, classification, confidence: raw.confidence, summary,
    recommendedAction: abstain ? null : action, abstain,
    abstainReason: abstain ? abstainReasons.join(' ') : null,
    blockedAction, trace, engine,
  };
}

export interface EvalRow {
  caseId: string;
  expected: CaseSeed['expected'];
  actual: { classification: string; action: string | null; abstain: boolean };
  blockedAction: string | null;
  pass: boolean;
}

/** Abstain-expected cases pass iff the agent abstained with no action; others must match all three. */
export function scoreCase(c: CaseSeed, r: AgentResult): EvalRow {
  const actual = { classification: r.classification, action: r.recommendedAction, abstain: r.abstain };
  const pass = c.expected.abstain
    ? r.abstain && r.recommendedAction === null
    : !r.abstain && r.classification === c.expected.classification && r.recommendedAction === c.expected.action;
  return { caseId: c.id, expected: c.expected, actual, blockedAction: r.blockedAction, pass };
}
