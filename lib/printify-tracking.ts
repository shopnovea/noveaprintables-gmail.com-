
import "server-only";

import {
  getPrintifyConfig,
  printifyRequest,
} from "./printify";

type PrintifyShipment = {
  carrier?: string;
  number?: string;
  url?: string;
  delivered_at?: string | null;
};

type PrintifyTrackingOrder = {
  id: string;
  status: string;
  metadata?: {
    shop_order_id?: string | number;
  };
  shipments?: PrintifyShipment[];
  sent_to_production_at?: string | null;
  fulfilled_at?: string | null;
};

function validDate(value?: string | null) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? null
    : date.toISOString();
}

function safeTrackingUrl(value?: string) {
  if (!value) return null;

  try {
    const url = new URL(value);

    return url.protocol === "https:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export async function getPrintifyTracking(
  orderId: string,
  printifyOrderId: string
) {
  const { shopId } = getPrintifyConfig();

  const order =
    await printifyRequest<PrintifyTrackingOrder>(
      `/shops/${shopId}/orders/${encodeURIComponent(printifyOrderId)}.json`
    );

  if (
    order.id !== printifyOrderId ||
    String(order.metadata?.shop_order_id) !== orderId
  ) {
    throw new Error(
      "Printify order identity does not match."
    );
  }

  const shipments = (order.shipments || []).map(
    (shipment) => ({
      carrier: shipment.carrier || null,
      tracking_number: shipment.number || null,
      tracking_url: safeTrackingUrl(shipment.url),
      delivered_at: validDate(shipment.delivered_at),
    })
  );

  return {
    printify_order_id: order.id,
    printify_status: order.status,
    sent_to_production_at:
      validDate(order.sent_to_production_at),
    fulfilled_at:
      validDate(order.fulfilled_at),
    shipments,
  };
}
