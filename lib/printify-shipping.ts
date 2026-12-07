import "server-only";

import {
  getPrintifyConfig,
  printifyRequest,
} from "./printify";

import {
  getFulfillmentMode,
} from "./keepsake-config";

export const MAX_MOUSE_PAD_COST_CENTS = 1200;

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

type ShippingRequest = {
  productId: string;
  variantId: number;
  quantity: number;
  shipping: ShippingAddress;
};

type ShippingQuotes = {
  standard?: number;
  economy?: number;
  priority?: number;
  express?: number;
  printify_express?: number;
};

type PrintifyProduct = {
  id: string;
  is_economy_shipping_eligible?: boolean;
  is_economy_shipping_enabled?: boolean;
  is_printify_express_eligible?: boolean;
  variants: {
    id: number;
    cost?: number;
    is_enabled: boolean;
    is_available?: boolean;
    is_printify_express_eligible?: boolean;
  }[];
};

export function buildShippingAddress(
  shipping: ShippingAddress
) {
  if (
    shipping.country !== "US" ||
    !shipping.recipient_name?.trim() ||
    !shipping.email?.trim() ||
    !shipping.address_line1?.trim() ||
    !shipping.city?.trim() ||
    !shipping.state?.trim() ||
    !shipping.postal_code?.trim()
  ) {
    throw new Error(
      "Complete US shipping information is required."
    );
  }

  const names = shipping.recipient_name
    .trim()
    .split(/\s+/);

  if (names.length < 2) {
    throw new Error(
      "Recipient name requires manual review."
    );
  }

  return {
    first_name: names.shift()!,
    last_name: names.join(" "),
    email: shipping.email,
    phone: shipping.phone || "",
    country: "US",
    region: shipping.state,
    address1: shipping.address_line1,
    address2: shipping.address_line2 || "",
    city: shipping.city,
    zip: shipping.postal_code,
  };
}

export async function getCheapestShipping(
  request: ShippingRequest,
  paidShippingMethod?: 1 | 2 | 3 | 4
) {
  if (getFulfillmentMode() !== "manual") {
    throw new Error(
      "Manual fulfillment is not enabled."
    );
  }

  if (
    !request.productId ||
    !Number.isInteger(request.variantId) ||
    !Number.isInteger(request.quantity) ||
    request.quantity < 1
  ) {
    throw new Error("Invalid shipping request.");
  }

  const { shopId } = getPrintifyConfig();

  const product =
    await printifyRequest<PrintifyProduct>(
      `/shops/${shopId}/products/${encodeURIComponent(
        request.productId
      )}.json`
    );

  if (product.id !== request.productId) {
    throw new Error("Product identity does not match.");
  }

  const variant = product.variants?.find(
    (item) => item.id === request.variantId
  );

  if (
    !variant ||
    !variant.is_enabled ||
    variant.is_available === false ||
    typeof variant.cost !== "number" ||
    !Number.isSafeInteger(variant.cost) ||
    variant.cost <= 0
  ) {
    throw new Error(
      "Product cost or availability requires review."
    );
  }

  const productionCostCents =
    variant.cost * request.quantity;

  const address = buildShippingAddress(
    request.shipping
  );

  const quotes =
    await printifyRequest<ShippingQuotes>(
      `/shops/${shopId}/orders/shipping.json`,
      "POST",
      {
        line_items: [
          {
            product_id: request.productId,
            variant_id: request.variantId,
            quantity: request.quantity,
          },
        ],
        address_to: address,
      }
    );

  const options: {
    method: number;
    name: string;
    costCents: number;
  }[] = [];

  function addOption(
    method: number,
    name: string,
    cost: unknown
  ) {
    if (
      typeof cost === "number" &&
      Number.isSafeInteger(cost) &&
      cost > 0
    ) {
      options.push({
        method,
        name,
        costCents: cost,
      });
    }
  }

  addOption(1, "Standard", quotes.standard);

  addOption(2, "Priority", quotes.priority);

  if (
    product.is_economy_shipping_eligible === true &&
    product.is_economy_shipping_enabled === true
  ) {
    addOption(4, "Economy", quotes.economy);
  }

  if (
    product.is_printify_express_eligible === true &&
    variant.is_printify_express_eligible === true
  ) {
    addOption(
      3,
      "Express",
      quotes.printify_express
    );
  }

  options.sort(
    (a, b) => a.costCents - b.costCents
  );

  // For prepaid upgrades, the exact Stripe-confirmed service is mandatory.
  // Never silently downgrade a paying customer to a cheaper service.
  const cheapest = paidShippingMethod === undefined
    ? options[0]
    : options.find(option => option.method === paidShippingMethod);

  if (!cheapest) {
    throw new Error(
      paidShippingMethod === undefined
        ? "No eligible shipping quote is available."
        : "Customer-selected paid shipping service is unavailable for this address."
    );
  }

  const estimatedCostCents =
    productionCostCents + cheapest.costCents;

  return {
    shippingMethod: cheapest.method,
    shippingName: cheapest.name,
    productionCostCents,
    shippingCostCents: cheapest.costCents,
    estimatedCostCents,
    availableOptions: options,
    taxIncluded: false,
  };
}

export function verifyMousePadCost(
  productionCostCents: number,
  shippingCostCents: number,
  taxCents: number
) {
  if (
    !Number.isSafeInteger(productionCostCents) ||
    productionCostCents <= 0 ||
    !Number.isSafeInteger(shippingCostCents) ||
    shippingCostCents < 0 ||
    !Number.isSafeInteger(taxCents) ||
    taxCents < 0
  ) {
    throw new Error(
      "Complete fulfillment costs are required."
    );
  }

  const totalCostCents =
    productionCostCents +
    shippingCostCents +
    taxCents;

  if (
    totalCostCents > MAX_MOUSE_PAD_COST_CENTS
  ) {
    throw new Error(
      "Fulfillment cost exceeds the $12 limit."
    );
  }

  return totalCostCents;
}
