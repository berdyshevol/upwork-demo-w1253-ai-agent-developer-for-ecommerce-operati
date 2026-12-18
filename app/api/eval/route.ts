import { NextResponse } from 'next/server';
import { runEvalSeeded } from '@/lib/server-agent';

/** Runs the agent over every seeded case on the server and scores it against the expected outcome. */
export async function POST() {
  return NextResponse.json(runEvalSeeded());
}
