'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { appendDecision } from '@/lib/store';
import { getCase } from '@/lib/seed';
import { ActionIdSchema } from '@/lib/types';

const Input = z.object({
  caseId: z.string(),
  decision: z.enum(['approved', 'edited', 'rejected']),
  // Re-checked here: nothing off the allow-list can be "executed", whatever the client sends.
  action: ActionIdSchema.nullable(),
  proposed: ActionIdSchema.nullable(),
  note: z.string().max(80).optional(),
});

export async function recordDecision(input: z.infer<typeof Input>) {
  const d = Input.parse(input);
  if (!getCase(d.caseId)) throw new Error('unknown case');
  if (d.decision !== 'rejected' && !d.action) throw new Error('an executed decision needs an allow-listed action');
  await appendDecision({
    caseId: d.caseId, decision: d.decision, action: d.decision === 'rejected' ? null : d.action,
    proposed: d.proposed, note: d.note || undefined, at: new Date().toISOString(),
  });
  revalidatePath('/');
  revalidatePath(`/cases/${d.caseId}`);
}
