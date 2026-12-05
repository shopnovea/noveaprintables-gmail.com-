import "server-only";
import { getPrintifyConfig } from "./printify";
import type { ApprovedMerchSku } from "./keepsake-approved-merch";

type Variant = {
  id: number;
  is_available?: boolean;
  placeholders?: Array<{ position?: string; width?: number; height?: number }>;
};
type Variants = Variant[] | { variants?: Variant[] };
type Rate = {
  attributes?: {
    shippingType?: string;
    variantId?: number;
    country?: { code?: string };
    shippingCost?: { firstItem?: { amount?: number; currency?: string } };
  };
};
type Rates = { data?: Rate[] };
function list(input: Variants): Variant[] {
  return Array.isArray(input) ? input : Array.isArray(input.variants) ? input.variants : [];
}
async function get<T>(url: string, token: string): Promise<T> {
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + token, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Supplier configuration is unavailable.");
  return response.json() as Promise<T>;
}

/**
 * Live, read-only SKU verification at the moment of Stripe checkout.
 * Blocks disabled variants, mismatched print dimensions, or increased
 * US shipping costs. Does not create a product or submit an order.
 */
export async function verifyCurrentSupplierSku(sku: ApprovedMerchSku) {
  const { token } = getPrintifyConfig();
  const base = "/catalog/blueprints/" + sku.blueprintId +
    "/print_providers/" + sku.providerId;
  const [catalog, shipping] = await Promise.all([
    get<Variants>("https://api.printify.com/v1" + base + "/variants.json", token),
    get<Rates>("https://api.printify.com/v2" + base +
      "/shipping/" + sku.shippingMethod + ".json", token)
  ]);
  const variants = list(catalog).filter(v => v.id === sku.variantId);
  if (variants.length !== 1 || variants[0].is_available === false ||
      !variants[0].placeholders?.some(p =>
        p.position === sku.printPosition &&
        p.width === sku.printWidth && p.height === sku.printHeight))
    throw new Error("Supplier variant or print area has changed.");

  const rates = (shipping.data ?? [])
    .filter(row =>
      row.attributes?.shippingType === sku.shippingMethod &&
      row.attributes?.variantId === sku.variantId &&
      row.attributes?.country?.code === "US" &&
      row.attributes?.shippingCost?.firstItem?.currency === "USD"
    )
    .map(row => row.attributes!.shippingCost!.firstItem!.amount)
    .filter((value): value is number =>
      Number.isSafeInteger(value) && value !== undefined && value >= 0);
  if (rates.length < 1 || Math.max(...rates) > sku.estimatedShippingCents)
    throw new Error("Supplier US shipping has exceeded the approved price.");
  return { supplierShippingCents: Math.max(...rates), variantAvailable: true };
}
