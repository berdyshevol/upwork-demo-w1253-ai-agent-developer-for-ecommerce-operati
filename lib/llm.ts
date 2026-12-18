'use client';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createOpenAI } from '@ai-sdk/openai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import type { LanguageModel } from 'ai';
import { createMockModel } from './mock-model';

export type Provider = 'anthropic' | 'openai' | 'google';
export interface Byok { provider: Provider | 'mock'; apiKey: string; model: string }

export const PROVIDERS: { id: Provider; label: string; models: string[] }[] = [
  { id: 'anthropic', label: 'Anthropic', models: ['claude-haiku-4-5', 'claude-sonnet-4-6', 'claude-opus-4-7'] },
  { id: 'openai', label: 'OpenAI', models: ['gpt-4o-mini', 'gpt-4o', 'o1-mini'] },
  { id: 'google', label: 'Google', models: ['gemini-2.0-flash', 'gemini-2.5-pro'] },
];

const KEY = 'byok';

export function loadByok(): Byok | null {
  if (typeof window === 'undefined') return null;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Byok | null;
    return v && v.apiKey && v.provider && v.model ? v : null;
  } catch {
    return null;
  }
}
export function saveByok(b: Byok) { localStorage.setItem(KEY, JSON.stringify(b)); }
export function clearByok() { localStorage.removeItem(KEY); }

/**
 * Model for the visitor's own key. The call goes browser -> provider directly;
 * the key never touches this app's server. provider "mock" is test-only.
 */
export function getModel(b: Byok): LanguageModel {
  // Passed through for the factories that honour it; Anthropic also needs the explicit header.
  const browser = { apiKey: b.apiKey, dangerouslyAllowBrowser: true } as { apiKey: string };
  switch (b.provider) {
    case 'anthropic':
      return createAnthropic({ ...browser, headers: { 'anthropic-dangerous-direct-browser-access': 'true' } })(b.model);
    case 'openai':
      return createOpenAI(browser)(b.model);
    case 'google':
      return createGoogleGenerativeAI(browser)(b.model);
    case 'mock':
      return createMockModel();
  }
}
