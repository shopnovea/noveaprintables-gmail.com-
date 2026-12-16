import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { KEEPSAKE_CHECKOUT_CANDIDATES } from "../../../../lib/keepsake-checkout-candidates";
import { getApprovedMerchCatalog } from "../../../../lib/keepsake-approved-merch";
import { getPrintifyConfig, printifyRequest } from "../../../../lib/printify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store" };
type CatalogVariant = {
  id: number;
  is_available?: boolean;
  placeholders?: Array<{position?: string;width?: number;height?: number}>;
};
type VariantResponse = CatalogVariant[] | { variants?: CatalogVariant[] };
type ShopVariant = { id: number; cost?: number; is_enabled?: boolean; is_available?: boolean };
type ShopProduct = {
  id?: string; title?: string; visible?: boolean; blueprint_id?: number;
  print_provider_id?: number; variants?: ShopVariant[];
};
type ShopPage = { data?: ShopProduct[]; last_page?: number };
type ShippingResponse = { data?: Array<{ attributes?: {
  shippingType?: string; country?: {code?: string}; variantId?: number;
  shippingCost?: {firstItem?: {amount?: number;currency?: string}};
}}> };
type Method = "economy"|"standard";
function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers });
}
function variantsOf(data: VariantResponse): CatalogVariant[] {
  return Array.isArray(data) ? data : Array.isArray(data?.variants) ? data.variants : [];
}
async function shippingRates(token: string, blueprint: number, provider: number, method: Method) {
  const path = "https://api.printify.com/v2/catalog/blueprints/" + blueprint +
    "/print_providers/" + provider + "/shipping/" + method + ".json";
  const response = await fetch(path, {
    headers: {Authorization: "Bearer " + token, Accept: "application/json"},
    cache: "no-store",
    signal: AbortSignal.timeout(13000),
  });
  if (!response.ok) return new Map<number, number>();
  const body = await response.json() as ShippingResponse;
  const rates = new Map<number, number>();
  for (const item of body.data ?? []) {
    const row = item.attributes;
    const value = row?.shippingCost?.firstItem;
    if (row?.shippingType !== method || row?.country?.code !== "US" ||
        value?.currency !== "USD" || !Number.isSafeInteger(row.variantId) ||
        !Number.isSafeInteger(value.amount) || (value.amount ?? -1) < 0) continue;
    rates.set(row.variantId!, Math.max(rates.get(row.variantId!) ?? 0, value.amount!));
  }
  return rates;
}
async function currentTemplateCosts(
  shopId: string, blueprint: number, provider: number, title: string
) {
  const costs = new Map<number, Set<number>>();
  let matched = 0;
  const prefix = "NOVÉA INTERNAL TEMPLATE — " + title;
  for (let page = 1; page <= MAX_PRINTIFY_PAGES; page++) {
    const result = await printifyRequest<ShopPage>(
      "/shops/" + shopId + "/products.json?page=" + page + "&limit=50"
    );
    if (!Array.isArray(result.data) || !Number.isSafeInteger(result.last_page) ||
        result.last_page! < 1) throw new Error("Cannot verify existing Printify templates.");
    for (const product of result.data) {
      if (product.title !== prefix &&
          !product.title?.startsWith(prefix + " [Part ")) continue;
      if (!product.id || product.visible !== false ||
          product.blueprint_id !== blueprint || product.print_provider_id !== provider ||
          !Array.isArray(product.variants))
        throw new Error("Existing supplier template is inconsistent.");
      matched++;
      for (const v of product.variants) {
        if (!Number.isSafeInteger(v.id) || !Number.isSafeInteger(v.cost) ||
            (v.cost ?? 0) <= 0 || v.is_enabled !== true || v.is_available === false)
          continue;
        const existing = costs.get(v.id) ?? new Set<number>();
        existing.add(v.cost!);
        costs.set(v.id, existing);
      }
    }
    if (page >= result.last_page!) break;
    if (page === MAX_PRINTIFY_PAGES) throw new Error("More than 500 supplier products require manual review.");
  }
  return { costs, matched };
}
function proposedPrice(cents: number) {
  return Math.ceil((cents + 1) / 100) * 100 - 1;
}
/** Owner-only, read-only audit of one previously unapproved merchandise style.
 * No database writes, Stripe sessions, Printify creates, or manufacturing.
 */
export async function GET(request: Request) {
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!owner || !url || !anon || !token)
    return reply({ error: "Owner authentication is required." }, 401);
  const auth = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: {user}, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at ||
      user.email?.trim().toLowerCase() !== owner)
    return reply({ error: "Owner access required." }, 403);

  const raw = new URL(request.url).searchParams.get("styleIndex");
  if (!raw || !/^(0|[1-9][0-9]?)$/.test(raw))
    return reply({ error: "Select a numbered supplier style." }, 400);
  const index = Number(raw);
  const candidate = KEEPSAKE_CHECKOUT_CANDIDATES[index];
  if (!candidate || candidate.blueprintId === null || candidate.providerId === null)
    return reply({ error: "This style lacks a configured supplier." }, 409);
  if (getApprovedMerchCatalog().some(v => v.title === candidate.title))
    return reply({ error: "This style is already in the approved supplier catalog." }, 409);

  const { token: printifyToken, shopId } = getPrintifyConfig();
  try {
    const blueprint = candidate.blueprintId, provider = candidate.providerId;
    const base = "/catalog/blueprints/" + blueprint +
      "/print_providers/" + provider;
    const [catalog, economy, standard, templates] = await Promise.all([
      printifyRequest<VariantResponse>(base + "/variants.json"),
      shippingRates(printifyToken, blueprint, provider, "economy"),
      shippingRates(printifyToken, blueprint, provider, "standard"),
      currentTemplateCosts(shopId, blueprint, provider, candidate.title),
    ]);
    const currentVariants = variantsOf(catalog);
    const results = candidate.variants.map(v => {
      const offered = currentVariants.filter(x => x.id === v.variantId);
      const printAreaOK = offered.length === 1 && offered[0].is_available !== false &&
        !!offered[0].placeholders?.some(area =>
          area.position === v.printPosition &&
          area.width === v.printWidth && area.height === v.printHeight);
      const costs = templates.costs.get(v.variantId);
      const cost = costs?.size === 1 ? [...costs][0] : null;
      const method: Method | null = economy.has(v.variantId) ? "economy" :
        standard.has(v.variantId) ? "standard" : null;
      const shipping = method === "economy" ? economy.get(v.variantId)! :
        method === "standard" ? standard.get(v.variantId)! : null;
      let suggestedRetailCents: number | null = null;
      let contributionCents: number | null = null;
      if (printAreaOK && cost !== null && shipping !== null) {
        // Item + customer-paid US shipping; conservative 2.9% + $0.30 fee
        // on both parts. Round up to a retail price ending in .99.
        let floor = Math.max(100, v.priceCents,
          Math.ceil((cost + 530 + shipping * 0.029) / 0.971));
        while (floor - cost - (Math.ceil((floor + shipping) * 0.029) + 30) < 500)
          floor++;
        suggestedRetailCents = proposedPrice(floor);
        while (suggestedRetailCents - cost -
          (Math.ceil((suggestedRetailCents + shipping) * 0.029) + 30) < 500)
          suggestedRetailCents += 100;
        contributionCents = suggestedRetailCents - cost -
          (Math.ceil((suggestedRetailCents + shipping) * 0.029) + 30);
      }
      return {
        variantId: v.variantId, option: v.option, priceCurrentlyShownCents: v.priceCents,
        printAreaOK, productionCostCents: cost, usShippingMethod: method,
        usShippingCents: shipping, proposedRetailCents: suggestedRetailCents,
        modeledContributionCents: contributionCents,
        eligibleForOwnerPriceReview: suggestedRetailCents !== null,
      };
    });
    const ready = results.filter(v => v.eligibleForOwnerPriceReview);
    return reply({
      readOnly: true, styleIndex: index, title: candidate.title,
      totalStyles: KEEPSAKE_CHECKOUT_CANDIDATES.length,
      variantsChecked: results.length, supplierTemplatesFound: templates.matched,
      variantsWithPriceProposals: ready.length, incompleteVariants: results.length - ready.length,
      allVariantsReadyForOwnerPriceReview: ready.length === results.length,
      variants: results, checkoutEnabled: false,
      paymentMade: false, printifyWrites: false, productionOrders: 0,
      note: "Read-only verification and indicative retail proposals. Owner approval, order processing, taxes, and destination shipping remain separate."
    });
  } catch (err) {
    return reply({
      readOnly: true, styleIndex: index, title: candidate.title,
      variantsChecked: 0, variantsWithPriceProposals: 0,
      error: err instanceof Error ? err.message.slice(0, 180) : "Supplier audit unavailable",
      paymentMade: false, printifyWrites: false, productionOrders: 0,
    }, 503);
  }
}
