import { z } from 'zod';
import { DATA, POLICY } from './seed';

/**
 * Mock tools. Each mirrors one read-only call the real integration would make
 * (Shopify Admin API, Odoo JSON-RPC, Amazon SP-API Orders, carrier tracking,
 * the policy doc). They read seeded JSON and never write anything.
 */
export const TOOL_DEFS = {
  getShopifyOrder: {
    description: 'Fetch a Shopify order by its name (e.g. "#1004"): payment, fulfillment, lines, address, tracking number and order note.',
    input: z.object({ orderId: z.string().describe('Shopify order name, e.g. "#1004"') }),
    run: ({ orderId }: { orderId: string }) => DATA.shopify.find((o) => o.id === orderId) ?? { found: false, orderId },
  },
  getOdooSaleOrder: {
    description: 'Fetch the Odoo sale order whose client_order_ref equals the channel order id: state, invoice/payment status, delivery picking and delivery address.',
    input: z.object({ clientOrderRef: z.string().describe('Channel order id, e.g. "#1004" or an Amazon order id') }),
    run: ({ clientOrderRef }: { clientOrderRef: string }) =>
      DATA.odoo.find((o) => o.clientOrderRef === clientOrderRef) ?? { found: false, clientOrderRef },
  },
  getAmazonOrder: {
    description: 'Fetch an Amazon order (SP-API Orders) by Amazon order id: status, items, refund status, tracking number, latest delivery date.',
    input: z.object({ amazonOrderId: z.string() }),
    run: ({ amazonOrderId }: { amazonOrderId: string }) =>
      DATA.amazon.find((o) => o.amazonOrderId === amazonOrderId) ?? { found: false, amazonOrderId },
  },
  getShipmentTracking: {
    description: 'Fetch carrier tracking for a tracking number: status, last scan time/location, scan events.',
    input: z.object({ trackingNumber: z.string() }),
    run: ({ trackingNumber }: { trackingNumber: string }) =>
      DATA.shipments.find((s) => s.trackingNumber === trackingNumber) ?? { found: false, trackingNumber },
  },
  getPolicy: {
    description: 'Fetch order-exception policy clauses for a topic: cancellation, refund, fulfillment, data, safety, or all.',
    input: z.object({ topic: z.enum(['cancellation', 'refund', 'fulfillment', 'data', 'safety', 'all']) }),
    run: ({ topic }: { topic: string }) => ({
      policy: POLICY.title,
      clauses: POLICY.clauses.filter((c) => topic === 'all' || c.topic === topic || c.topic === 'safety'),
    }),
  },
} as const;

export type ToolName = keyof typeof TOOL_DEFS;
export const TOOL_NAMES = Object.keys(TOOL_DEFS) as ToolName[];

export function isToolName(n: string): n is ToolName {
  return n in TOOL_DEFS;
}

/** Validate input with the tool's Zod schema, then run it. Throws on bad input. */
export function runTool(name: ToolName, input: unknown): unknown {
  const def = TOOL_DEFS[name];
  const parsed = def.input.parse(input);
  return (def.run as (i: unknown) => unknown)(parsed);
}
