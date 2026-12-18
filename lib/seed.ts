import shopify from '@/data/shopify.json';
import odoo from '@/data/odoo.json';
import amazon from '@/data/amazon.json';
import shipments from '@/data/shipments.json';
import policy from '@/data/policy.json';
import cases from '@/data/cases.json';
import type { CaseSeed } from './types';

export const CASES = cases as CaseSeed[];
export const POLICY = policy;
export const DATA = { shopify, odoo, amazon, shipments };

export function getCase(id: string): CaseSeed | undefined {
  return CASES.find((c) => c.id === id);
}
