import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig, printifyRequest } from "../../../../lib/printify";
import { KEEPSAKE_PRODUCTS } from "../../../../lib/keepsake-config";
import { KEEPSAKE_CHECKOUT_CANDIDATES } from "../../../../lib/keepsake-checkout-candidates";
import { HISTORIC_SUPPLIER_COSTS } from "../../../../lib/keepsake-historic-costs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store" };

type Blueprint = { id: number; title: string };
type Provider = { id: number; title: string };
type Variant = { id: number };
type Profile = { variant_ids?: number[]; countries?: string[]; first_item?: {currency?: string; cost?: number} };
type VariantsResponse = { variants?: Variant[] } | Variant[];
type ShippingResponse = { profiles?: Profile[] };
type ShopProduct = {
  blueprint_id?: number;
  print_provider_id?: number;
  variants?: { id: number; cost?: number }[];
};
type ShopProductPage = {
  data?: ShopProduct[];
  current_page?: number;
  last_page?: number;
};


function variantsOf(value: VariantsResponse): Variant[] {
  return Array.isArray(value) ? value : Array.isArray(value?.variants) ? value.variants : [];
}

export async function GET(request: Request) {
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];

  if (!owner || !url || !anonKey || !serviceKey || !token) {
    return NextResponse.json({ error: "Checkout audit is not configured." }, { status: 401, headers });
  }
  const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await auth.auth.getUser(token);
  if (authError || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== owner) {
    return NextResponse.json({ error: "Owner access required." }, { status: 403, headers });
  }

  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: mousePad, error: mousePadError } = await db.from("products")
    .select("id,seller_id").eq("id", KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if (mousePadError || !mousePad?.seller_id) {
    return NextResponse.json({ error: "Existing store owner record could not be validated." }, { status: 503, headers });
  }
  const titles = KEEPSAKE_CHECKOUT_CANDIDATES.map(c => c.title);
  const { data: dbRows, error: dbError } = await db.from("products")
    .select("id,title,price,status").eq("seller_id", mousePad.seller_id).in("title", titles);
  if (dbError) {
    return NextResponse.json({ error: "Could not audit registered products." }, { status: 503, headers });
  }
  const rows = new Map((dbRows ?? []).map(row => [row.title as string, row]));

  let blueprints: Blueprint[];
  try {
    blueprints = await printifyRequest<Blueprint[]>("/catalog/blueprints.json");
  } catch {
    return NextResponse.json({ error: "Printify catalog cannot be checked right now." }, { status: 502, headers });
  }

  // Read-only supplier checks, limited concurrency to respect Printify rate limits.
  const uniquePairs = new Map<string, {blueprintId:number;providerId:number}>();
  for (const candidate of KEEPSAKE_CHECKOUT_CANDIDATES) {
    if (candidate.blueprintId !== null && candidate.providerId !== null) {
      uniquePairs.set(candidate.blueprintId + ":" + candidate.providerId, { blueprintId:candidate.blueprintId, providerId:candidate.providerId });
    }
  }
  type SupplierAudit = {
    providerName: string | null;
    providerVerified: boolean;
    variantIds: number[];
    shippingProfiles: Profile[];
    error?: string;
  };
  const audits = new Map<string, SupplierAudit>();
  const pairs = [...uniquePairs.entries()];
  for (let i = 0; i < pairs.length; i += 3) {
    await Promise.all(pairs.slice(i, i + 3).map(async ([key, pair]) => {
      const result: SupplierAudit = {providerName:null,providerVerified:false,variantIds:[],shippingProfiles:[]};
      if (!blueprints.some(bp => bp.id === pair.blueprintId)) {
        result.error = "Blueprint missing from current catalog";
        audits.set(key, result);
        return;
      }
      try {
        const providers = await printifyRequest<Provider[]>(`/catalog/blueprints/${pair.blueprintId}/print_providers.json`);
        const provider = providers.find(p => p.id === pair.providerId);
        if (!provider) {
          result.error = "Proposed provider does not offer this blueprint";
          audits.set(key, result);
          return;
        }
        result.providerVerified = true;
        result.providerName = provider.title;
        const base = `/catalog/blueprints/${pair.blueprintId}/print_providers/${pair.providerId}`;
        const [variants, shipping] = await Promise.allSettled([
          printifyRequest<VariantsResponse>(base + "/variants.json"),
          printifyRequest<ShippingResponse>(base + "/shipping.json"),
        ]);
        if (variants.status === "fulfilled") {
          result.variantIds = variantsOf(variants.value).map(v => v.id).filter(Number.isSafeInteger);
        } else {
          result.error = "Supplier variant lookup unavailable";
        }
        if (shipping.status === "fulfilled") {
          result.shippingProfiles = Array.isArray(shipping.value?.profiles) ? shipping.value.profiles : [];
        } else {
          result.error = [result.error, "Shipping lookup unavailable"].filter(Boolean).join("; ");
        }
      } catch {
        result.error = "Supplier lookup failed";
      }
      audits.set(key,result);
    }));
  }

  // Printify's shop Product resource exposes fulfillment cost per variant.
  // Its catalog variant endpoint does not. Read only existing shop templates:
  // never create a Printify product, print image, or production order here.
  const shopCosts = new Map<string, Set<number>>();
  let scannedShopProducts = 0;
  let shopCostsWarning: string | null = null;
  try {
    const { shopId } = getPrintifyConfig();
    for (let page = 1; page <= 5; page++) {
      const result = await printifyRequest<ShopProductPage>(
        `/shops/${shopId}/products.json?page=${page}&limit=50`
      );
      if (!Array.isArray(result.data)) throw new Error("Invalid Printify shop product list");
      scannedShopProducts += result.data.length;
      for (const product of result.data) {
        if (!Number.isSafeInteger(product.blueprint_id) ||
            !Number.isSafeInteger(product.print_provider_id) ||
            !Array.isArray(product.variants)) continue;
        for (const v of product.variants) {
          if (!Number.isSafeInteger(v.id) || !Number.isSafeInteger(v.cost) ||
              (v.cost ?? 0) <= 0) continue;
          const key = `${product.blueprint_id}:${product.print_provider_id}:${v.id}`;
          const values = shopCosts.get(key) ?? new Set<number>();
          values.add(v.cost as number);
          shopCosts.set(key, values);
        }
      }
      if (!Number.isSafeInteger(result.last_page) ||
          page >= (result.last_page ?? 0)) break;
      if (page === 5) shopCostsWarning = "Shop cost lookup reached its 5-page limit";
    }
  } catch {
    shopCostsWarning = "Existing Printify shop product costs could not be read";
  }

  const historicCosts = new Map(HISTORIC_SUPPLIER_COSTS.map(v => [v.product + ":" + v.variantId, v.costCents]));
  const products = KEEPSAKE_CHECKOUT_CANDIDATES.map(c => {
    const row = rows.get(c.title);
    const key = c.blueprintId !== null && c.providerId !== null ? c.blueprintId + ":" + c.providerId : "";
    const audit = audits.get(key);
    const inStock = new Set(audit?.variantIds ?? []);
    const matchedIds = c.variants.map(v => v.variantId).filter(id => inStock.has(id));
    const profiles = audit?.shippingProfiles ?? [];
    const usa = profiles.filter(p => Array.isArray(p.countries) && p.countries.includes("US") &&
      p.first_item?.currency === "USD" && Number.isSafeInteger(p.first_item?.cost) && (p.first_item?.cost ?? 0) > 0);
    const usSupported = new Set(usa.flatMap(p => p.variant_ids ?? []));
    const shippingMatched = matchedIds.filter(id => usSupported.has(id)).length;
    // For a variant to have an indicative margin, both supplier cost and
    // US first-item shipping cost must be unique and available.
    const usShipping = new Map<number, Set<number>>();
    for (const profile of usa) {
      const ship = profile.first_item?.cost;
      if (!Number.isSafeInteger(ship) || ship === undefined || ship < 0) continue;
      for (const id of profile.variant_ids ?? []) {
        const values = usShipping.get(id) ?? new Set<number>();
        values.add(ship);
        usShipping.set(id, values);
      }
    }
    let costVariantsMatched = 0;
    const marginCents: number[] = [];
    const marginsBelowFiveDollars: number[] = [];
    const provisionalMargins: number[] = [];
    let historicCostsMatched = 0;
    for (const variant of c.variants) {
      if (!inStock.has(variant.variantId)) continue;
      const costValues = shopCosts.get(`${c.blueprintId}:${c.providerId}:${variant.variantId}`);
      const shippingValues = usShipping.get(variant.variantId);
      const historicCost = historicCosts.get(c.title + ":" + variant.variantId);
      if (historicCost !== undefined) {
        historicCostsMatched++;
        // Maximum eligible US first-item rate is a conservative planning assumption,
        // not a real-time quote or approved fulfillment cost.
        if (shippingValues?.size && variant.priceCents > 0) {
          const maximumShipping = Math.max(...shippingValues);
          const fee = Math.round(variant.priceCents * 0.029) + 30;
          provisionalMargins.push(variant.priceCents - historicCost - maximumShipping - fee);
        }
      }
      if (costValues?.size === 1) costVariantsMatched++;
      if (costValues?.size !== 1 || shippingValues?.size !== 1) continue;
      const productionCents = [...costValues][0];
      const shipCents = [...shippingValues][0];
      const assumedStripeFeeCents = Math.round(variant.priceCents * 0.029) + 30;
      const contribution = variant.priceCents - productionCents - shipCents - assumedStripeFeeCents;
      marginCents.push(contribution);
      if (contribution < 500) marginsBelowFiveDollars.push(variant.variantId);
    }
    const errors: string[] = [];
    if (!row) errors.push("Not registered");
    else if (row.status !== "draft") errors.push("Unexpected database status");
    if (c.blueprintId === null || c.providerId === null) errors.push("Supplier selection required");
    else if (!audit?.providerVerified) errors.push(audit?.error ?? "Supplier provider not verified");
    if (audit?.providerVerified && matchedIds.length !== c.variants.length) errors.push("Some editor variants missing from selected supplier");
    if (audit?.providerVerified && shippingMatched !== matchedIds.length) errors.push("US shipping incomplete or not verified");
    if (audit?.error && audit.providerVerified) errors.push(audit.error);
    if (costVariantsMatched !== c.variants.length)
      errors.push(`Manufacturing costs available for ${costVariantsMatched}/${c.variants.length} editor variants from existing shop products`);
    if (marginCents.length !== c.variants.length)
      errors.push("Complete production plus US shipping margin review still required");
    if (marginsBelowFiveDollars.length)
      errors.push(`${marginsBelowFiveDollars.length} variants below the provisional $5 margin target`);
    errors.push("Manufacturing and shipping costs require final approval; taxes and surcharges excluded");
    errors.push("Checkout and payment verification not configured for this style");
    return {
      title:c.title, databaseId:row?.id ?? null, status:row?.status ?? "missing",
      blueprintId:c.blueprintId,providerId:c.providerId,providerName:audit?.providerName ?? null,
      editorVariants:c.variants.length,inStockVariantsMatched:matchedIds.length,
      usShippingVariantsMatched:shippingMatched,
      manufacturingCostsMatched:costVariantsMatched,
      marginsCalculated:marginCents.length,
      lowestMarginCents:marginCents.length ? Math.min(...marginCents) : null,
      highestMarginCents:marginCents.length ? Math.max(...marginCents) : null,
      belowFiveDollarMarginCount:marginsBelowFiveDollars.length,
      historicCostsMatched,
      provisionalMarginsCalculated:provisionalMargins.length,
      lowestProvisionalMarginCents:provisionalMargins.length ? Math.min(...provisionalMargins) : null,
      highestProvisionalMarginCents:provisionalMargins.length ? Math.max(...provisionalMargins) : null,
      blockers:errors,
      readyForCheckout:false,
    };
  });

  return NextResponse.json({ readOnly:true, products, total:products.length,
    registered:products.filter(p => p.databaseId).length,
    scannedShopProducts, shopCostsWarning,
    marginAssumption:"Calculated from existing Printify shop template cost, first-item US catalog shipping, and assumed 2.9% + $0.30 card fee; excludes taxes, surcharges, refunds, and supplier price changes.",
    historicCostNote:"Historic owner-reported supplier prices are used only for provisional planning. They are not current verified manufacturing costs and do not authorize payments. Provisional margins assume the highest matching US first-item shipping rate and an illustrative Stripe fee.",
    note:"Read-only planning data. No payments, supplier orders, production approvals, database writes, or checkout enablement." }, { headers });
}
