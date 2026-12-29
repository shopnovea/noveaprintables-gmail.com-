
import "server-only";
import { getApprovedMerchSku, getApprovedMerchCatalog } from "./keepsake-approved-merch";
import { additionalApprovedVariant } from "./additional-approved-merch";
import {specialtySaleSku} from "./specialty-sale";
import {expansionSaleSku} from "./expansion-sale";
import {nextScreen11Sku} from "./next-screen-11-sale";
import {finalSixSku} from "./final-six-sale";
import {phoneCaseSku} from "./phone-case-sale";
import {paperGoodsSaleSku} from "./paper-goods-sale";
import {candleSaleSku} from "./candle-sale";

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
  printPositions?: string[];
  /** Owner 12/29: one print file holds the front (top half) and back (bottom half). */
  duplex?: boolean;
  decorationMethod?:string;
  basicShippingMethod?: "economy" | "standard";
  enabled: boolean;
};

export function getKeepsakeMode(): KeepsakeMode {
  const mode = process.env.KEEPSAKE_ORDER_MODE?.trim();

  if (mode === "test" || mode === "live") {
    return mode;
  }

  return "disabled";
}

/** Orders can be sold and sent in either manual (owner clicks) or
 * automatic (cron sends non-losing orders) mode. Only "disabled" stops sales. */
export function fulfillmentEnabled(): boolean {
  const mode = getFulfillmentMode();
  return mode === "manual" || mode === "automatic";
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

  const skuId = /^merch-([1-9][0-9]{1,8})$/.exec(productType);
  if (skuId) {
    const variantId = Number(skuId[1]);
    // Exactly one approved style must own the supplier variant.
    // Never accept unpriced styles or a browser-provided price.
    const matches = getApprovedMerchCatalog().filter(s => s.variantId === variantId);
    const specialty=specialtySaleSku(variantId);
    const sku = phoneCaseSku(variantId) ?? finalSixSku(variantId) ?? nextScreen11Sku(variantId) ?? expansionSaleSku(variantId) ?? paperGoodsSaleSku(variantId) ?? candleSaleSku(variantId) ?? specialty ?? (matches.length === 1 ? getApprovedMerchSku(matches[0].title, variantId) : null);
    if (sku) {
    const processingFee = Math.round((sku.itemPriceCents + sku.estimatedShippingCents) * 0.029) + 30;
    const maximumCost = sku.itemPriceCents + sku.estimatedShippingCents - processingFee - 500;
    if (maximumCost < sku.productionCostCents + sku.estimatedShippingCents) {
      throw new Error("Merchandise supplier costs require review.");
    }
    return {
      name: "NOVÉA Personalized " + sku.title + " — " + sku.option,
      productId: "",
      blueprintId: sku.blueprintId,
      providerId: sku.providerId,
      variantId,
      priceCents: sku.itemPriceCents,
      shippingCents: sku.estimatedShippingCents,
      currency: "usd",
      printWidth: sku.printWidth,
      printHeight: sku.printHeight,
      quantity: 1,
      approvalVersion: "1",
      maxFulfillmentCostCents: maximumCost,
      shippingPreference: "cheapest",
      printPosition: sku.printPosition,
      printPositions: sku.printPositions,
      decorationMethod: sku.decorationMethod,
      basicShippingMethod: sku.shippingMethod,
      enabled: true,
    };
    }
  }

  // An exact owner-approved additional merchandise variant. The product
  // may be designed/saved before store registration. Payment requires a
  // fresh supplier check and a matching ACTIVE database record.
  if (skuId) {
    const extra=additionalApprovedVariant(Number(skuId[1]));
    if (extra) {
      const fee=Math.ceil(extra.priceCents*0.029)+30;
      return {
        name:"NOVÉA Personalized "+extra.title+" — "+extra.option,
        productId:"",blueprintId:extra.blueprintId,
        providerId:extra.providerId,variantId:extra.variantId,
        priceCents:extra.priceCents,shippingCents:0,currency:"usd",
        printWidth:extra.printWidth,printHeight:extra.printHeight,
        quantity:1,approvalVersion:"1",
        // The actual merchandise limit comes from the paid order and
        // destination quote, NOT this price-only config.
        maxFulfillmentCostCents:Math.max(0,extra.priceCents-fee-500),
        shippingPreference:"cheapest",printPosition:extra.printPosition,
        enabled:true,
      };
    }
  }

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
