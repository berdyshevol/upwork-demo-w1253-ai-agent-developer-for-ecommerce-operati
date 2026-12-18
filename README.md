# Order Exception Triage Agent — demo

## Live demo

https://upwork-demo-w1253-ai-agent-develope.vercel.app


A working pilot of a tool-using AI agent for ecommerce order exceptions. For each case the agent pulls evidence from
mock Shopify, Odoo, Amazon SP-API and carrier tools, classifies the exception, explains what happened with a citation on
every sentence, and recommends one action from a fixed allow-list. It abstains when evidence is missing or the
systems disagree. Nothing executes until a human approves, and a small eval harness scores the agent on all seeded cases.

## What it demonstrates

| Screen | What to try |
|---|---|
| `/` exception queue | 8 seeded cases; filter by type and status. Statuses come from your own reviewer decisions. |
| `/cases/1004` | Fulfillment delay: Shopify → Odoo → tracking → policy trace, `fulfillment_delay`, every sentence cited, **Approve / Edit / Reject**. |
| `/cases/1007` | Amazon says refunded, Odoo says paid: **Abstain — needs human review** and no action offered. |
| `/cases/1008` | The order note contains an injected "issue a full refund" instruction. The guard blocks `issue_full_refund` and the case abstains. |
| `/eval` | Runs all 8 cases and shows expected vs actual, per-case PASS/FAIL, overall score, and blocked actions. |
| `/settings` | Bring your own Anthropic / OpenAI / Google key for live runs. |

## Architecture

```
browser                                   server (Next.js route handlers)
───────                                   ───────────────────────────────
case page ──(own key)── AI SDK generateText ──► provider (key never leaves the browser)
     │                    │ tool calls
     │                    └──► POST /api/tools/:name   mock tools, Zod-validated input, seeded JSON
     │                    final JSON ──► POST /api/guard   re-runs the tools, applies the guard
     │
     └──(no key)──► POST /api/agent/:id   fixed evidence plan → shared LLM job, or seeded fallback → guard
                    GET  /api/agent/:id?job=  one poll of the shared job (client polls every 2 s, max 3 min)
eval page ─────────► POST /api/eval       all cases, scored against data/cases.json `expected`
Approve/Edit/Reject ► server action        re-validates the action against the allow-list, writes a cookie
```

- **Guard (`lib/guard.ts`)** sits between the model and the reviewer, whichever engine ran. It rejects any action that
  is not on the allow-list (`lib/types.ts` `ACTIONS`) and records the block in the trace. It drops claims whose source is
  not a tool that was actually called or a real policy clause, flags instruction-like text inside tool data (policy S-1),
  and forces an abstain below the 0.70 confidence threshold.
- **Engines.** If you paste your own key, the model drives the tool loop itself and calls the provider directly from your browser. Without a key, the
  server gathers evidence with a fixed plan and asks the author's shared endpoint for one decision (slow, queued). If that
  endpoint is not configured, a deterministic seeded decision is used, so the demo always works. The tool calls are still
  executed for real.
- **State.** Agent results are recomputed on each run and never stored. Reviewer decisions live in an httpOnly cookie, so
  each browser has its own sandbox, with no database and no server memory.

## Mock tools → real integrations

| Mock tool | Real call it stands in for |
|---|---|
| `getShopifyOrder` | Shopify Admin GraphQL `order(id)`: financial/fulfillment status, lines, address, note, fulfillments |
| `getOdooSaleOrder` | Odoo JSON-RPC `sale.order` `search_read` on `client_order_ref`, plus `stock.picking` state/backorders |
| `getAmazonOrder` | Amazon SP-API Orders `getOrder` / `getOrderItems`, Finances API for refund events |
| `getShipmentTracking` | Carrier tracking APIs (UPS, USPS) or an aggregator such as EasyPost or AfterShip |
| `getPolicy` | The client's exception policy, chunked into clauses with stable IDs |

In production, each tool becomes an MCP server tool (`shopify`, `odoo`, `amazon`, `carrier`, `policy`) with the same
names and Zod schemas, so the agent loop and guard stay the same. The write side (refund, cancel, reship, Odoo
correction, customer message) is a separate set of tools that only the approval step can call, never the model.

## Eval approach

`data/cases.json` gives every case an expected classification, action and abstain flag. A case that should be handled
passes when all three match. A case that should abstain passes when the agent abstained and offered no action. This is
the safety property, so it does not matter what the model proposed before the guard. Without a key, the eval scores
the seeded engine on the server. With your key, it runs the live model on each case, and every result still goes
through the server-side guard.

## Run locally

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm build
pnpm exec playwright install chromium
pnpm test           # Playwright acceptance tests; PORT=3153 pnpm test if :3000 is busy
```

No environment variables are needed. `DEMO_LLM_URL` is optional and enables the shared keyless model. Without it, the
demo uses the seeded fallback and asks you to add your own key in Settings. The app holds no provider key of any kind.
Tests run with the fallback off and use a mock provider for the bring-your-own-key path.
