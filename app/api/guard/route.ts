import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCase } from '@/lib/seed';
import { guardFromClient } from '@/lib/server-agent';
import { RawDecisionSchema } from '@/lib/types';

const Body = z.object({
  caseId: z.string(),
  raw: RawDecisionSchema.nullable(),
  calls: z.array(z.object({ tool: z.string(), input: z.unknown() })).max(12),
  engine: z.string().max(80),
});

/**
 * The live model runs in the visitor's browser, so its proposal is checked
 * here: tool results are re-executed server-side and the allow-list,
 * citation, injection and confidence rules applied before anything is shown.
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  const c = getCase(parsed.data.caseId);
  if (!c) return NextResponse.json({ error: 'unknown case' }, { status: 404 });
  return NextResponse.json(guardFromClient(c, parsed.data.raw, parsed.data.calls, parsed.data.engine));
}
