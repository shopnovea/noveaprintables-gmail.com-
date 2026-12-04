import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { printifyRequest } from "../../../../lib/printify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Blueprint = { id: number; title: string; brand?: string; model?: string };
type Provider = { id: number; title: string };
const targets = [
  { name: "T-Shirts", match: /t.?shirt|\btee\b/i },
  { name: "Car Coasters", match: /soapstone.*coaster|car coaster/i, selected: [1463, 28] },
  { name: "Home Coasters", match: /coaster/i, exclude: /car coaster|soapstone/i },
  { name: "Keychains", match: /key.?chain|key.?ring|key fob/i },
  { name: "Magnets", match: /magnet/i, selected: [428, 1] },
  { name: "Ornaments", match: /ornament/i },
  { name: "Puzzles", match: /puzzle/i, selected: [1149, 28] },
  { name: "Stickers", match: /kiss.cut sticker/i, selected: [400, 1] },
  { name: "Tote Bags", match: /cotton canvas tote/i, selected: [1313, 29] },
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
    const shirts = catalog.filter(b => (/\b5000\b|\b3001\b/.test(`${b.model || ""} ${b.title}`) || /unisex heavy cotton tee|unisex jersey short sleeve tee/i.test(b.title)) && /t.?shirt|\btee\b/i.test(b.title));
    const results = await Promise.all(shirts.map(async b => {
      const [info, providers] = await Promise.allSettled([
        printifyRequest<unknown>(`/catalog/blueprints/${b.id}.json`),
        printifyRequest<Provider[]>(`/catalog/blueprints/${b.id}/print_providers.json`),
      ]);
      return { ...b, productInfo: info.status === "fulfilled" ? info.value : null,
        providers: providers.status === "fulfilled" ? providers.value : null,
        infoError: info.status === "rejected" ? String(info.reason) : null,
        providersError: providers.status === "rejected" ? String(providers.reason) : null };
    }));
    return NextResponse.json({ readOnly: true, catalogVersion: "tshirt-discovery-1", results,
      note: "Provider selection, variant specifications, manufacturing costs and stock require separate verification." }, { headers });
  } catch {
    return NextResponse.json({ error: "Catalog lookup failed." }, { status: 502, headers });
  }
}
