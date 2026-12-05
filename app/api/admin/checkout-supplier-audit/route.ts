import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { printifyRequest } from "../../../../lib/printify";
import { KEEPSAKE_PRODUCTS } from "../../../../lib/keepsake-config";
import { KEEPSAKE_CHECKOUT_CANDIDATES } from "../../../../lib/keepsake-checkout-candidates";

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
    const errors: string[] = [];
    if (!row) errors.push("Not registered");
    else if (row.status !== "draft") errors.push("Unexpected database status");
    if (c.blueprintId === null || c.providerId === null) errors.push("Supplier selection required");
    else if (!audit?.providerVerified) errors.push(audit?.error ?? "Supplier provider not verified");
    if (audit?.providerVerified && matchedIds.length !== c.variants.length) errors.push("Some editor variants missing from selected supplier");
    if (audit?.providerVerified && shippingMatched !== matchedIds.length) errors.push("US shipping incomplete or not verified");
    if (audit?.error && audit.providerVerified) errors.push(audit.error);
    errors.push("Production costs not independently approved");
    errors.push("Checkout and payment verification not configured for this style");
    return {
      title:c.title, databaseId:row?.id ?? null, status:row?.status ?? "missing",
      blueprintId:c.blueprintId,providerId:c.providerId,providerName:audit?.providerName ?? null,
      editorVariants:c.variants.length,inStockVariantsMatched:matchedIds.length,
      usShippingVariantsMatched:shippingMatched, blockers:errors,
      readyForCheckout:false,
    };
  });

  return NextResponse.json({ readOnly:true, products, total:products.length,
    registered:products.filter(p => p.databaseId).length,
    note:"No payments, supplier orders, production approvals, database writes, or checkout enablement are performed by this audit." }, { headers });
}
