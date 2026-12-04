import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { printifyRequest } from "../../../../lib/printify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Blueprint = { id: number; title: string; brand?: string; model?: string };
type Provider = { id: number; title: string };
const targets = [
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
      return NextResponse.json({ readOnly: true, ...await details(b,p) }, { headers });
    }
    const results = [];
    for (const t of targets) {
      const found = catalog.filter(b => matches(b,t));
      const allMatches = found.map(({id,title,brand,model}) => ({id,title,brand,model}));
      if (t.selected) {
        const [b,p] = t.selected;
        const blueprint = found.find(x => x.id === b);
        results.push({ product: t.name, allMatches, selected: blueprint ? { title: blueprint.title, ...await details(b,p) } : null, error: blueprint ? null : "Selected blueprint no longer found" });
      } else {
        const candidates = [];
        for (const b of found.slice(0, 4)) {
          try {
            const providers = await printifyRequest<Provider[]>(`/catalog/blueprints/${b.id}/print_providers.json`);
            candidates.push({ id: b.id, title: b.title, providers });
          } catch (err) {
            candidates.push({ id: b.id, title: b.title, error: String(err) });
          }
        }
        results.push({ product: t.name, allMatches, candidates, totalMatches: found.length, providerLookupLimited: found.length > 4 });
      }
    }
    return NextResponse.json({ readOnly: true, results, note: "Catalog variant and shipping data do not guarantee current manufacturing cost, stock or final order shipping. New categories require supplier selection." }, { headers });
  } catch {
    return NextResponse.json({ error: "Catalog lookup failed." }, { status: 502, headers });
  }
}
