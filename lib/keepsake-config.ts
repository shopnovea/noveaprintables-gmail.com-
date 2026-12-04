
import "server-only";

export type KeepsakeMode =
  | "disabled"
  | "test"
  | "live";

export type FulfillmentMode =
  | "disabled"
  | "manual"
  | "automatic";

export type KeepsakeProduct = {
  name: string;
  productId: string;
  blueprintId: number;
  providerId: number;
  variantId: number;
  priceCents: number;
  shippingCents: number;
  currency: "usd";
  printWidth: number;
  printHeight: number;
  quantity: number;
  approvalVersion: string;
  maxFulfillmentCostCents: number;
  shippingPreference: "cheapest";
  printPosition: string;
  enabled: boolean;
};

export function getKeepsakeMode(): KeepsakeMode {
  const mode = process.env.KEEPSAKE_ORDER_MODE?.trim();

  if (mode === "test" || mode === "live") {
    return mode;
  }

  return "disabled";
}

export function getFulfillmentMode(): FulfillmentMode {
  const mode = process.env.keepsake_fulfillment_mode?.trim();

  if (mode === "manual" || mode === "automatic") {
    return mode;
  }

  return "disabled";
}

// ========================================
// NOVÉA KEEPSAKE PRODUCT CATALOG
// ========================================

export const KEEPSAKE_PRODUCTS = {

  // MOUSE PADS

  "mouse-pad": {
    name: "NOVÉA Personalized Mouse Pad",
    productId: "7967c4b3-75ce-47a5-b21d-263c6298d794",
    blueprintId: 608,
    providerId: 28,
    variantId: 71923,
    priceCents: 1499,
    shippingCents: 0,
    currency: "usd",
    printWidth: 2925,
    printHeight: 2502,
    quantity: 1,
    approvalVersion: "1",
    maxFulfillmentCostCents: 1200,
    shippingPreference: "cheapest",
    printPosition: "front",
    enabled: true,
  },

  // MAGNETS
  // Future product configurations

  // PUZZLES
  // Future product configurations

  // TOTE BAGS
  // Future product configurations

  // CAR COASTERS
  // Future product configurations

  // STICKERS
  // Future product configurations

} as const satisfies Record<string, KeepsakeProduct>;

export type KeepsakeProductType =
  keyof typeof KEEPSAKE_PRODUCTS;

export function getKeepsakeProduct(
  productType: string
): KeepsakeProduct {

  if (
    !Object.prototype.hasOwnProperty.call(
      KEEPSAKE_PRODUCTS,
      productType
    )
  ) {
    throw new Error(
      "Unsupported keepsake product."
    );
  }

  const product =
    KEEPSAKE_PRODUCTS[
      productType as KeepsakeProductType
    ];

  if (!product.enabled) {
    throw new Error(
      "This product is not currently available."
    );
  }

  return product;
}

export function verifyFulfillmentCost(
  productType: string,
  productionCostCents: number,
  shippingCostCents: number,
  taxCents: number
): number {

  const product =
    getKeepsakeProduct(productType);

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
    totalCostCents >
    product.maxFulfillmentCostCents
  ) {
    throw new Error(
      `Fulfillment cost exceeds the approved limit of $${(
        product.maxFulfillmentCostCents / 100
      ).toFixed(2)}.`
    );
  }

  return totalCostCents;
}

// ========================================
// STRIPE KEY CONFIGURATION
// ========================================

export function getKeepsakeStripeKey() {
  const mode = getKeepsakeMode();

  if (mode === "test") {
    const key =
      process.env.STRIPE_TEST_SECRET_KEY?.trim();

    return key?.startsWith("sk_test_")
      ? key
      : null;
  }

  if (mode === "live") {
    const key =
      process.env.STRIPE_SECRET_KEY?.trim();

    if (
      key &&
      (
        key.startsWith("sk_live_") ||
        key.startsWith("rk_live_")
      )
    ) {
      return key;
    }

    return null;
  }

  return null;
}
