import type { LanguageModel } from 'ai';
import { planToolCalls } from './agent';
import { getCase } from './seed';
import { SEEDED_DECISIONS } from './seeded';

/**
 * Test-only language model (BYOK provider "mock"). Behaves like a real
 * tool-calling model: first turn requests the evidence tools, second turn
 * answers with the case's decision JSON. Never calls the network.
 */
export function createMockModel(): LanguageModel {
  const usage = {
    inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 0, text: 0, reasoning: 0 },
  };
  const model = {
    specificationVersion: 'v4',
    provider: 'mock',
    modelId: 'mock',
    supportedUrls: {},
    async doGenerate(options: { prompt: { role: string; content: unknown }[] }) {
      const text = JSON.stringify(options.prompt);
      const caseId = /Case ID: (\d+)/.exec(text)?.[1] ?? '';
      const c = getCase(caseId);
      const hasToolResults = options.prompt.some((m) => m.role === 'tool');
      if (c && !hasToolResults) {
        return {
          content: planToolCalls(c).map((call, i) => ({
            type: 'tool-call', toolCallId: `call_${i + 1}`, toolName: call.tool, input: JSON.stringify(call.input),
          })),
          finishReason: { unified: 'tool-calls', raw: 'tool_use' }, usage, warnings: [],
        };
      }
      return {
        content: [{ type: 'text', text: JSON.stringify(SEEDED_DECISIONS[caseId] ?? { classification: 'unknown' }) }],
        finishReason: { unified: 'stop', raw: 'end_turn' }, usage, warnings: [],
      };
    },
    async doStream() {
      throw new Error('mock model does not stream');
    },
  };
  return model as unknown as LanguageModel;
}
