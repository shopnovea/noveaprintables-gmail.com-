import "server-only";
import {MAX_PRINTIFY_PAGES} from "./printify-page-limit";
import { getPrintifyConfig, printifyRequest } from "./printify";
import type { ApprovedMerchSku } from "./keepsake-approved-merch";
import {isSpecialtyVariant} from "./specialty-sale";

type Variant = {
  id: number;
  is_available?: boolean;
  is_enabled?: boolean;
  cost?: number;
  placeholders?: Array<{ position?: string; width?: number; height?: number }>;
};
type Variants = Variant[] | { variants?: Variant[] };
type ShippingRow = {
  attributes?: {
    shippingType?: string;
    variantId?: number;
    country?: { code?: string };
    shippingCost?: { firstItem?: { amount?: number; currency?: string } };
  };
};
type Rates = { data?: ShippingRow[] };
type ShopProduct = {
  id?: string;
  title?: string;
  visible?: boolean;
  blueprint_id?: number;
  print_provider_id?: number;
  variants?: Variant[];
};
type ShopPage = { data?: ShopProduct[]; last_page?: number };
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

/** Read-only supplier template lookup. Never creates an order or publishes a product. */
async function verifiedProductionCost(sku: ApprovedMerchSku): Promise<number> {
  const { shopId } = getPrintifyConfig();
  // Approved SKUs belong to the unpriced-cost-template workflow, not the
  // separate legacy checkout-candidate template workflow. Match only the
  // dedicated hidden price-verification template for the approved style.
  const expectedTitle=sku.title==="Two-Sided Ceramic Ornament"
    ? "NOVÉA INTERNAL CERAMIC 2-SIDE DO NOT PRINT — Ceramic Ornaments, 2-Side Print"
    : (isSpecialtyVariant(sku.variantId)
        ? "NOVÉA INTERNAL SPECIALTY DO NOT PRINT — "
        : "NOVÉA INTERNAL UNPRICED DO NOT PRINT — ") + sku.title;
  const matched: ShopProduct[] = [];
  for (let page = 1; page <= MAX_PRINTIFY_PAGES; page++) {
    const result = await printifyRequest<ShopPage>(
      "/shops/" + shopId + "/products.json?page=" + page + "&limit=50"
    );
    if (!Array.isArray(result?.data) || !Number.isSafeInteger(result.last_page) ||
        (result.last_page ?? 0) < 1)
      throw new Error("Cannot verify current supplier production costs.");
    matched.push(...result.data.filter(product => product.title === expectedTitle));
    if (page >= result.last_page!) break;
    if (page === MAX_PRINTIFY_PAGES) throw new Error("Supplier inventory exceeds review limit.");
  }
  if (matched.length !== 1) throw new Error("Supplier price template is missing or duplicated.");
  const product = matched[0];
  if (!product.id || product.visible !== false ||
      product.blueprint_id !== sku.blueprintId ||
      product.print_provider_id !== sku.providerId)
    throw new Error("Supplier price template does not match this product.");

  const variants = product.variants?.filter(v => v.id === sku.variantId) ?? [];
  const selected = variants.length === 1 ? variants[0] : null;
  if (!selected || selected.is_enabled !== true || selected.is_available === false ||
      !Number.isSafeInteger(selected.cost) || (selected.cost ?? 0) <= 0)
    throw new Error("Supplier production cost cannot be verified.");
  return selected.cost as number;
}

/**
 * Read-only live cost, variant and US shipping review before Stripe checkout.
 * No customer charges, Printify writes, or manufacturing occur here.
 */
export async function verifyCurrentSupplierSku(sku: ApprovedMerchSku) {
  const { token } = getPrintifyConfig();
  const base = "/catalog/blueprints/" + sku.blueprintId +
    "/print_providers/" + sku.providerId;
  const [catalog, shipping, productionCostCents] = await Promise.all([
    get<Variants>("https://api.printify.com/v1" + base + "/variants.json", token),
    get<Rates>("https://api.printify.com/v2" + base +
      "/shipping/" + sku.shippingMethod + ".json", token),
    verifiedProductionCost(sku),
  ]);
  const variants = list(catalog).filter(v => v.id === sku.variantId);
  if (variants.length !== 1 || variants[0].is_available === false ||
      !(sku.printPositions??[sku.printPosition]).every(position=>
        variants[0].placeholders?.some(p=>p.position===position &&
          p.width===sku.printWidth && p.height===sku.printHeight)))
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
  if (rates.length < 1 ||
      Math.max(...rates) > sku.estimatedShippingCents ||
      productionCostCents > sku.productionCostCents)
    throw new Error("Supplier costs have exceeded the approved allowance.");

  const maxQuotedShipping = Math.max(...rates);
  const estimatedFee = Math.ceil((sku.itemPriceCents +
    sku.estimatedShippingCents) * 0.029) + 30;
  if (sku.itemPriceCents - productionCostCents - estimatedFee < 500)
    throw new Error("Supplier price margin requires review.");

  return {
    supplierShippingCents: maxQuotedShipping,
    productionCostCents,
    variantAvailable: true,
  };
}
