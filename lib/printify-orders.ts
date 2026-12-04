import "server-only";

import {
  getPrintifyConfig,
  printifyRequest,
} from "./printify";

import {
  getFulfillmentMode,
  KEEPSAKE_PRODUCTS,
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

function verifyApprovedOrder(
  order: ApprovedOrder,
  requiredStatus: string
) {
  if (getFulfillmentMode() !== "manual") {
    throw new Error(
      "Manual fulfillment is not enabled."
    );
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

  if (order.product_type !== "mouse-pad") {
    throw new Error(
      "Product cost configuration is not available."
    );
  }

  const product = KEEPSAKE_PRODUCTS["mouse-pad"];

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
  const product = verifyApprovedOrder(
    order,
    "processing"
  );

  if (order.printify_order_id) {
    throw new Error(
      "Printify order already exists."
    );
  }

  const productId = order.printify_product_id!;

  const quote = await getCheapestShipping({
    productId,
    variantId: product.variantId,
    quantity: order.quantity,
    shipping,
  });

  if (
    quote.estimatedCostCents >
    MAX_MOUSE_PAD_COST_CENTS
  ) {
    throw new Error(
      "Estimated fulfillment cost exceeds $12."
    );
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

export async function verifyPrintifyOrderCost(
  order: ApprovedOrder
) {
  if (
    order.is_test !== false ||
    !order.printify_order_id ||
    !order.printify_product_id ||
    order.printify_external_id !== order.id ||
    order.product_type !== "mouse-pad"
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

  if (existing.status !== "on-hold") {
    throw new Error(
      "Printify order is not ready for approval."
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

  const totalCostCents = verifyMousePadCost(
    productionCostCents,
    shippingCostCents,
    taxCents
  );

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
  verifyApprovedOrder(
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
