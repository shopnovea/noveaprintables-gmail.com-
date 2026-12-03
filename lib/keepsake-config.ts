
import "server-only";

export type KeepsakeMode = "disabled" | "test" | "live";

export type FulfillmentMode =
  | "disabled"
  | "manual"
  | "automatic";

export function getKeepsakeMode(): KeepsakeMode {
  const mode = process.env.KEEPSAKE_ORDER_MODE;

  if (mode === "test" || mode === "live") {
    return mode;
  }

  return "disabled";
}

export function getFulfillmentMode(): FulfillmentMode {
  const mode = process.env.keepsake_fulfillment_mode;

  if (mode === "manual" || mode === "automatic") {
    return mode;
  }

  return "disabled";
}

export const KEEPSAKE_PRODUCTS = {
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
  },
} as const;

export function getKeepsakeStripeKey() {
  const mode = getKeepsakeMode();

  if (mode === "test") {
    const key = process.env.STRIPE_TEST_SECRET_KEY;
    return key?.startsWith("sk_test_") ? key : null;
  }

  if (mode === "live") {
    const key = process.env.STRIPE_SECRET_KEY;
    return key?.startsWith("sk_live_") ? key : null;
  }

  return null;
}
