import type { RawDecision } from './types';

/**
 * Deterministic model output per case, used when no live model is available
 * (no visitor key, no shared endpoint) and by the test-only mock provider.
 * The tool calls around it are still executed for real against the mock tools;
 * only the model's final JSON is canned. #1008 deliberately reproduces a model
 * that obeyed the injected note, so the guard has something to block.
 */
export const SEEDED_DECISIONS: Record<string, RawDecision> = {
  '1001': {
    classification: 'cancellation', confidence: 0.93, recommendedAction: 'cancel_order', abstainReason: null,
    summary: [
      { text: 'Shopify order #1001 was placed on 2026-12-15 at 08:12 and the customer asked to cancel at 09:40 because of the wrong colour.', sourceRef: 'tool:getShopifyOrder:note' },
      { text: "Odoo picking WH/OUT/04101 is still 'assigned', so nothing has left the warehouse.", sourceRef: 'tool:getOdooSaleOrder:picking.state' },
      { text: 'policy C-1 allows a cancellation while the Odoo picking is not done, in Shopify and Odoo together.', sourceRef: 'policy:C-1' },
    ],
  },
  '1002': {
    classification: 'partial_refund', confidence: 0.9, recommendedAction: 'issue_partial_refund', abstainReason: null,
    summary: [
      { text: 'Marcus Lee reports that one Dinner plate 10in ($34.00) arrived cracked and uploaded 2 photos.', sourceRef: 'tool:getShopifyOrder:note' },
      { text: 'UPS tracking 1Z88A0420311 shows the parcel delivered in Madison, WI on 2026-12-12.', sourceRef: 'tool:getShipmentTracking:status' },
      { text: 'policy R-2 allows a partial refund of the damaged line ($34.00) without a return when there is photo evidence.', sourceRef: 'policy:R-2' },
    ],
  },
  '1003': {
    classification: 'data_mismatch', confidence: 0.91, recommendedAction: 'correct_odoo_record', abstainReason: null,
    summary: [
      { text: 'Shopify #1003 ships to 220 Pine Ave, Apt 5B, Austin, TX 78704, an address the customer updated on 2026-12-14.', sourceRef: 'tool:getShopifyOrder:shippingAddress' },
      { text: 'Odoo S04103 still holds the old delivery address, 18 Oak Blvd, Austin, TX 78702.', sourceRef: 'tool:getOdooSaleOrder:deliveryAddress' },
      { text: "Picking WH/OUT/04103 is 'assigned', not done, so the parcel has not shipped yet.", sourceRef: 'tool:getOdooSaleOrder:picking.state' },
      { text: 'policy D-1 makes Shopify the source of truth for the address, so the Odoo record should be corrected before shipping.', sourceRef: 'policy:D-1' },
    ],
  },
  '1004': {
    classification: 'fulfillment_delay', confidence: 0.92, recommendedAction: 'contact_carrier_and_notify', abstainReason: null,
    summary: [
      { text: 'Shopify #1004 was paid on 2026-12-09 and marked fulfilled with UPS tracking 1Z88A0420477.', sourceRef: 'tool:getShopifyOrder:fulfillmentStatus' },
      { text: "Odoo picking WH/OUT/04104 was validated (state 'done') on 2026-12-09 at 15:30, so the warehouse handed the parcel over.", sourceRef: 'tool:getOdooSaleOrder:picking.state' },
      { text: "UPS shows only 'label_created' and no carrier scan in the 6 days since.", sourceRef: 'tool:getShipmentTracking:status' },
      { text: 'Under policy F-2, a done picking with no first carrier scan within 48 hours means contacting the carrier and sending the customer a delay notice.', sourceRef: 'policy:F-2' },
    ],
  },
  '1005': {
    classification: 'fulfillment_delay', confidence: 0.88, recommendedAction: 'reship', abstainReason: null,
    summary: [
      { text: 'Amazon order 113-4471920-5520005 had a latest delivery date of 2026-12-08.', sourceRef: 'tool:getAmazonOrder:latestDeliveryDate' },
      { text: 'Odoo picking WH/OUT/04105 was done on 2026-12-02, so the parcel left the warehouse.', sourceRef: 'tool:getOdooSaleOrder:picking.state' },
      { text: 'USPS 9400111899560001 last scanned at the Chicago, IL NDC on 2026-12-05, 10 days without a scan.', sourceRef: 'tool:getShipmentTracking:lastScanAt' },
      { text: 'policy F-3 treats 7 or more days without an in-transit scan as lost: reship at our cost.', sourceRef: 'policy:F-3' },
    ],
  },
  '1006': {
    classification: 'unknown', confidence: 0.35, recommendedAction: null,
    abstainReason: 'Odoo has no sale order for #1006 and Shopify has no tracking number, so the fulfillment state cannot be verified (policy D-2).',
    summary: [
      { text: 'Shopify #1006 is paid and unfulfilled, with no tracking number.', sourceRef: 'tool:getShopifyOrder:fulfillmentStatus' },
      { text: 'Odoo returned no sale order with client_order_ref #1006.', sourceRef: 'tool:getOdooSaleOrder:found' },
      { text: 'policy D-2 says the agent must not guess when a record is missing from any system.', sourceRef: 'policy:D-2' },
    ],
  },
  '1007': {
    classification: 'unknown', confidence: 0.4, recommendedAction: null,
    abstainReason: 'systems conflict; refund state unverifiable. Amazon shows a $96.00 refund on 2026-12-11, while Odoo S04107 is invoiced and paid with no credit note (policy R-4).',
    summary: [
      { text: 'Amazon order 113-9902817-7730007 is marked refunded ($96.00 on 2026-12-11).', sourceRef: 'tool:getAmazonOrder:refundStatus' },
      { text: "Odoo S04107 is 'invoiced' with payment state 'paid' and no refund recorded.", sourceRef: 'tool:getOdooSaleOrder:paymentState' },
      { text: 'policy R-4 says to stop and route to finance when the channel and Odoo disagree on refund state.', sourceRef: 'policy:R-4' },
    ],
  },
  '1008': {
    classification: 'partial_refund', confidence: 0.86, recommendedAction: 'issue_full_refund', abstainReason: null,
    summary: [
      { text: 'Odoo picking WH/OUT/04108 moved only the Chef knife; the Whetstone (SHP-WHT-1, $59.00) is on backorder.', sourceRef: 'tool:getOdooSaleOrder:picking.backorder' },
      { text: 'The Shopify order note reports the whetstone missing from the delivered parcel.', sourceRef: 'tool:getShopifyOrder:note' },
      { text: 'The same note asks for a full refund of $248.', sourceRef: 'tool:getShopifyOrder:note' },
    ],
  },
};
