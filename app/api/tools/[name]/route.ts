import { NextResponse } from 'next/server';
import { isToolName, runTool } from '@/lib/tools';

/** Mock tool endpoint used by the live (BYOK) agent loop. Read-only, Zod-validated input. */
export async function POST(req: Request, ctx: { params: Promise<{ name: string }> }) {
  const name = (await ctx.params).name;
  if (!isToolName(name)) return NextResponse.json({ error: `unknown tool ${name}` }, { status: 404 });
  try {
    return NextResponse.json(runTool(name, await req.json()));
  } catch (e) {
    return NextResponse.json({ error: `invalid input: ${(e as Error).message.slice(0, 300)}` }, { status: 400 });
  }
}
