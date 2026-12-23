import {resolveKeepsakeProduct} from "./baby-kids-product";
import { parseMerchType } from "./merch-product-type";
import "server-only";

import {
  getPrintifyConfig,
  printifyRequest,
} from "./printify";

import {
  getFulfillmentMode,
  KEEPSAKE_PRODUCTS,
  getKeepsakeProduct,
} from "./keepsake-config";

import {
  buildShippingAddress,
  getCheapestShipping,
  verifyMousePadCost,
  MAX_MOUSE_PAD_COST_CENTS,
} from "./printify-shipping";

type ShippingAddress = {
  recipient_name: string;
  email: string;
  phone: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
};

type ApprovedOrder = {
  id: string;
  product_type: string;
  is_test: boolean;
  status: string;
  quantity: number;
  fulfillment_status: string;
  fulfillment_approved_at: string | null;
  design_approved_at: string | null;
  artwork_transfer_status: string;
  printify_artwork_id: string | null;
  printify_order_id: string | null;
  printify_external_id: string | null;
  printify_blueprint_id: number;
  printify_provider_id: number;
  printify_variant_id: number;
  printify_product_id?: string | null;
  product_creation_status?: string;
  printify_shipping_method?: number | null;
  amount_paid_cents?: number;
  item_price?: number;
  shipping_amount?: number;
  currency?: string;
};

type PrintifyOrder = {
  id: string;
};

type PrintifyOrderDetails = {
  id: string;
  status: string;
  shipping_method: number;
  total_shipping: number;
  total_tax: number;
  metadata?: {
    shop_order_id?: string | number;
  };
  line_items: {
    product_id: string;
    variant_id: number;
    print_provider_id: number;
    quantity: number;
    cost: number;
    shipping_cost: number;
  }[];
};

async function verifyApprovedOrder(
  order: ApprovedOrder,
  requiredStatus: string
) {
  // Owner controls remain manual-only; the authenticated cron uses these
  // same strict supplier/print guards in automatic mode.
  if (getFulfillmentMode() === "disabled") {
    throw new Error("Fulfillment is disabled.");
  }

  if (
    order.is_test !== false ||
    order.status !== "paid" ||
    order.fulfillment_status !== requiredStatus ||
    !order.fulfillment_approved_at ||
    !order.design_approved_at ||
    order.artwork_transfer_status !== "uploaded" ||
    !order.printify_artwork_id ||
    !order.printify_product_id ||
    order.product_creation_status !== "created" ||
    order.printify_external_id !== order.id
  ) {
    throw new Error(
      "Order is not eligible for fulfillment."
    );
  }

  const product = await resolveKeepsakeProduct(order.product_type);

  if (
    order.printify_blueprint_id !== product.blueprintId ||
    order.printify_provider_id !== product.providerId ||
    order.printify_variant_id !== product.variantId ||
    order.quantity !== product.quantity
  ) {
    throw new Error(
      "Product configuration does not match."
    );
  }

  return product;
}

export async function createPrintifyOrder(
  order: ApprovedOrder,
  shipping: ShippingAddress
) {
  const product = await verifyApprovedOrder(
    order,
    "processing"
  );

  if (order.printify_order_id) {
    throw new Error(
      "Printify order already exists."
    );
  }

  const productId = order.printify_product_id!;

  const isMerch = !!parseMerchType(order.product_type);
  const paidMethod=isMerch&&[1,2,3,4].includes(order.printify_shipping_method??0)
    ?order.printify_shipping_method as 1|2|3|4:undefined;
  const quote = await getCheapestShipping({
    productId,
    variantId: product.variantId,
    quantity: order.quantity,
    shipping,
  },paidMethod);
  if (isMerch) {
    // The customer's captured total is the ONLY spending budget. Re-check
    // supplier costs for their actual destination; preserve at least $5
    // modeled contribution before fees/overhead and supplier taxes.
    if (!Number.isSafeInteger(order.amount_paid_cents) ||
        !Number.isSafeInteger(quote.productionCostCents)||
        !Number.isSafeInteger(quote.shippingCostCents)||
        order.item_price!==product.priceCents / 100 ||
        order.currency!=="usd" ||
        order.amount_paid_cents! !== Math.round((Number(order.item_price)+Number(order.shipping_amount))*100)||
        // Owner decision (12/16): send as long as it isn't a loss (this
        // also lets a first-order welcome discount through).
        order.amount_paid_cents! - quote.estimatedCostCents -
          (Math.ceil(order.amount_paid_cents!*0.029)+30) < 0) {
      throw new Error("Destination-specific merchandise fulfillment cost exceeds the approved margin.");
    }
  } else if (quote.estimatedCostCents > MAX_MOUSE_PAD_COST_CENTS) {
    throw new Error("Estimated mouse pad fulfillment cost exceeds $12.");
  }

  const { shopId } = getPrintifyConfig();

  const result =
    await printifyRequest<PrintifyOrder>(
      `/shops/${shopId}/orders.json`,
      "POST",
      {
        external_id: order.id,

        label: `NOVEA-${order.id.slice(0, 8)}`,

        line_items: [
          {
            external_id: `${order.id}-1`,
            product_id: productId,
            variant_id: product.variantId,
            quantity: order.quantity,
          },
        ],

        shipping_method: quote.shippingMethod,

        is_economy_shipping:
          quote.shippingMethod === 4,

        is_printify_express:
          quote.shippingMethod === 3,

        send_shipping_notification: false,

        address_to:
          buildShippingAddress(shipping),
      }
    );

  if (!result?.id) {
    throw new Error(
      "Printify order creation requires review."
    );
  }

  return {
    id: result.id,
    shippingMethod: quote.shippingMethod,
    shippingName: quote.shippingName,
    productionCostCents:
      quote.productionCostCents,
    shippingCostCents:
      quote.shippingCostCents,
    estimatedCostCents:
      quote.estimatedCostCents,
  };
}

/** Printify is still working out the order's final cost (usually sales
 * tax) right after creation. Not a problem: check again a few minutes later. */
export class PrintifyCostsPending extends Error {
  constructor() { super("Printify is still calculating this order's final cost (tax). It will be checked again automatically."); }
}

export async function verifyPrintifyOrderCost(
  order: ApprovedOrder
) {
  if (
    order.is_test !== false ||
    !order.printify_order_id ||
    !order.printify_product_id ||
    order.printify_external_id !== order.id ||
    (order.product_type !== "mouse-pad" && !parseMerchType(order.product_type))
  ) {
    throw new Error(
      "Order requires manual review."
    );
  }

  const { shopId } = getPrintifyConfig();

  const existing =
    await printifyRequest<PrintifyOrderDetails>(
      `/shops/${shopId}/orders/${encodeURIComponent(
        order.printify_order_id
      )}.json`
    );

  if (
    existing.id !== order.printify_order_id ||
    String(existing.metadata?.shop_order_id) !== order.id
  ) {
    throw new Error(
      "Printify order identity does not match."
    );
  }

  if (existing.status === "pending" || existing.status === "cost-calculation") {
    throw new PrintifyCostsPending();
  }
  if (existing.status !== "on-hold") {
    throw new Error(
      "Printify order is not ready for approval (status: " + String(existing.status).slice(0, 40) + ")."
    );
  }

  if (
    !order.printify_shipping_method ||
    existing.shipping_method !==
      order.printify_shipping_method
  ) {
    throw new Error(
      "Shipping method does not match."
    );
  }

  if (
    !Array.isArray(existing.line_items) ||
    existing.line_items.length !== 1
  ) {
    throw new Error(
      "Unexpected Printify order items."
    );
  }

  const item = existing.line_items[0];

  if (
    item.product_id !== order.printify_product_id ||
    item.variant_id !== order.printify_variant_id ||
    item.print_provider_id !== order.printify_provider_id ||
    item.quantity !== order.quantity
  ) {
    throw new Error(
      "Printify order items do not match."
    );
  }

  const productionCostCents = item.cost;

  const shippingCostCents =
    existing.total_shipping;

  const taxCents = existing.total_tax;
  // Tax not filled in yet: Printify is still calculating.
  if (taxCents === null || taxCents === undefined ||
      shippingCostCents === null || shippingCostCents === undefined ||
      item.cost === null || item.cost === undefined) {
    throw new PrintifyCostsPending();
  }

  let totalCostCents: number;
  if (order.product_type === "mouse-pad") {
    totalCostCents=verifyMousePadCost(productionCostCents,shippingCostCents,taxCents);
  } else {
    if (![productionCostCents,shippingCostCents,taxCents].every(Number.isSafeInteger) ||
       productionCostCents<=0||shippingCostCents<0||taxCents<0||
       !Number.isSafeInteger(order.amount_paid_cents)||
       !Number.isSafeInteger(order.printify_shipping_method))
      throw new Error("Printify returned unexpected cost values.");
    if (order.item_price!==(await resolveKeepsakeProduct(order.product_type)).priceCents/100)
      throw new Error("The product's current price no longer matches the price this order was paid at.");
    if (Math.round((Number(order.item_price)+Number(order.shipping_amount))*100)!==order.amount_paid_cents)
      throw new Error("The amount paid does not match the order's item price and shipping.");
    totalCostCents=productionCostCents+shippingCostCents+taxCents;
    // Owner decision (12/16): send as long as the order does not lose money
    // after Printify's cost, shipping, tax and the card fee.
    const keep = order.amount_paid_cents! - totalCostCents -
         (Math.ceil(order.amount_paid_cents!*0.029)+30);
    if (keep < 0)
      throw new Error("This order would lose money: Printify's total (with tax) is more than you keep after the card fee.");
  }

  return {
    productionCostCents,
    shippingCostCents,
    taxCents,
    totalCostCents,
    shippingMethod: existing.shipping_method,
  };
}

export async function authorizePrintifyProduction(
  order: ApprovedOrder
): Promise<void> {
  await verifyApprovedOrder(
    order,
    "authorizing"
  );

  if (!order.printify_order_id) {
    throw new Error(
      "Printify order is missing."
    );
  }

  await verifyPrintifyOrderCost(order);

  const { shopId } = getPrintifyConfig();

  const printifyOrderId = encodeURIComponent(
    order.printify_order_id
  );

  await printifyRequest<unknown>(
    `/shops/${shopId}/orders/${printifyOrderId}/send_to_production.json`,
    "POST"
  );
}
