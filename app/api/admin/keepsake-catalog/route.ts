import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { printifyRequest } from "../../../../lib/printify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Blueprint = { id: number; title: string; brand?: string; model?: string };
type Provider = { id: number; title: string };
const targets = [
  { name: "T-Shirts", match: /t.?shirt|\btee\b|v[\s-]*neck/i },
  { name: "Car Coasters", match: /soapstone.*coaster|car coaster/i, selected: [1463, 28] },
  { name: "Home Coasters", match: /coaster/i, exclude: /car coaster|soapstone/i },
  { name: "Keychains", match: /key.?chain|key.?ring|key fob/i },
  { name: "Magnets", match: /magnet/i, selected: [428, 1] },
  { name: "Ornaments", match: /ornament/i },
  { name: "Puzzles", match: /puzzle/i, selected: [1149, 28] },
  { name: "Mouse Pads", match: /mouse\s*pad/i, selected: [608, 28] },
  { name: "Stickers", match: /sticker/i, selected: [400, 1] },
  { name: "Tote Bags", match: /tote|weekender/i, selected: [1313, 29] },
  { name: "Trivets", match: /trivet|hot pad|hot plate|pot holder|potholder/i },
];
const headers = { "Cache-Control": "private, no-store" };
function matches(b: Blueprint, t: typeof targets[number]) {
  return t.match.test(b.title) && !t.exclude?.test(b.title);
}
async function details(blueprintId: number, providerId: number) {
  const base = `/catalog/blueprints/${blueprintId}/print_providers/${providerId}`;
  const [variants, shipping] = await Promise.allSettled([
    printifyRequest<unknown>(`${base}/variants.json`),
    printifyRequest<unknown>(`${base}/shipping.json`),
  ]);
  return { blueprintId, providerId,
    variants: variants.status === "fulfilled" ? variants.value : null,
    shipping: shipping.status === "fulfilled" ? shipping.value : null,
    variantsError: variants.status === "rejected" ? String(variants.reason) : null,
    shippingError: shipping.status === "rejected" ? String(shipping.reason) : null,
  };
}
export async function GET(request: Request) {
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!owner || !url || !key || !token) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });
  const auth = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== owner) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers });
  try {
    const catalog = await printifyRequest<Blueprint[]>("/catalog/blueprints.json");
    const params = new URL(request.url).searchParams;
    if (params.has("blueprint") || params.has("provider")) {
      const b = Number(params.get("blueprint"));
      const p = Number(params.get("provider"));
      if (!Number.isSafeInteger(b) || !Number.isSafeInteger(p) || b <= 0 || p <= 0 || !catalog.some(x => x.id === b && targets.some(t => matches(x,t)))) return NextResponse.json({ error: "Unsupported selection" }, { status: 400, headers });
      const [specifications, productInfo] = await Promise.all([details(b,p), printifyRequest<unknown>(`/catalog/blueprints/${b}.json`)]);
      return NextResponse.json({ readOnly: true, ...specifications, productInfo }, { headers });
    }
    if (params.get("mode") === "discovery") {
      return NextResponse.json({ readOnly: true, categories: targets.map(t => ({
        name: t.name, products: catalog.filter(b => matches(b,t)).map(b => ({
          id: b.id, title: b.title, brand: b.brand, model: b.model
        }))
      })) }, { headers });
    }
    if (params.get("mode") === "checkout-readiness") {
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!serviceKey) return NextResponse.json({ error: "Database service configuration missing." }, { status: 503, headers });
      const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error: dbError } = await db.from("products").select("id,title,price,status").limit(200);
      if (dbError) return NextResponse.json({ error: "Product records could not be inspected." }, { status: 502, headers });
      return NextResponse.json({ readOnly: true, products: (data ?? []).map(p => ({ id: p.id, name: p.title + " [" + p.status + "]", price: p.price })) }, { headers });
    }
    if (params.get("mode") === "providers") {
      const id = Number(params.get("id"));
      if (!Number.isSafeInteger(id) || !catalog.some(b => b.id === id && targets.some(t => matches(b,t)))) return NextResponse.json({ error: "Unsupported selection" }, { status: 400, headers });
      const providers = await printifyRequest<Provider[]>(`/catalog/blueprints/${id}/print_providers.json`);
      return NextResponse.json({ readOnly: true, blueprintId: id, providers }, { headers });
    }
    const selections = [
      { blueprintId: 6, providerId: 29, name: "Classic Crew Neck" },
      { blueprintId: 12, providerId: 29, name: "Premium Crew Neck" },
      { blueprintId: 48, providerId: 29, name: "Premium V-Neck" },
      { blueprintId: 972, providerId: 39, name: "Classic Women's V-Neck" },
    ];
    const results = [];
    for (const selection of selections) {
      const [specifications, info] = await Promise.all([
        details(selection.blueprintId, selection.providerId),
        printifyRequest<unknown>(`/catalog/blueprints/${selection.blueprintId}.json`),
      ]);
      results.push({ ...selection, ...specifications, productInfo: info });
    }
    return NextResponse.json({ readOnly: true, catalogVersion: "tshirt-specifications-1", results,
      note: "Manufacturing costs and current stock require separate verification." }, { headers });
  } catch {
    return NextResponse.json({ error: "Catalog lookup failed." }, { status: 502, headers });
  }
}
