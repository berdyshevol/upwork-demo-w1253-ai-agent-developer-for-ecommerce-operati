'use client';
import { generateText, isStepCount, jsonSchema, tool } from 'ai';
import { z } from 'zod';
import { caseBrief, parseDecision, SYSTEM_PROMPT } from './agent';
import { getModel, type Byok } from './llm';
import { TOOL_DEFS, TOOL_NAMES } from './tools';
import type { AgentResult, CaseSeed } from './types';

async function callServerTool(name: string, input: unknown): Promise<unknown> {
  const res = await fetch(`/api/tools/${name}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input),
  });
  return res.json();
}

/**
 * Live agent loop on the visitor's key: the model chooses which tools to call
 * (each executes on this app's server via /api/tools), then answers with a
 * decision. The decision goes back to the server guard before it is shown.
 */
export async function runByokAgent(c: CaseSeed, byok: Byok): Promise<AgentResult> {
  const tools = Object.fromEntries(
    TOOL_NAMES.map((name) => [
      name,
      tool({
        description: TOOL_DEFS[name].description,
        inputSchema: jsonSchema(z.toJSONSchema(TOOL_DEFS[name].input) as Parameters<typeof jsonSchema>[0]),
        execute: async (input: unknown) => callServerTool(name, input),
      }),
    ]),
  );
  const engine = `Your key · ${byok.provider}/${byok.model}`;
  const result = await generateText({
    model: getModel(byok),
    system: SYSTEM_PROMPT,
    prompt: `${caseBrief(c)}\n\nInvestigate with the tools, then reply with the decision JSON only.`,
    tools,
    stopWhen: isStepCount(8),
  });
  const calls = result.steps.flatMap((s) => s.toolCalls.map((tc) => ({ tool: tc.toolName, input: tc.input })));
  const raw = parseDecision(result.text);
  const res = await fetch('/api/guard', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ caseId: c.id, raw, calls, engine }),
  });
  if (!res.ok) throw new Error(`guard rejected the request (${res.status})`);
  return (await res.json()) as AgentResult;
}
