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
    // Batch discovery: keep previously retrieved specifications, and discover
    // providers for additional printable styles without creating products.
    const groups = [
      { product: "Home Coasters", ids: [480, 510, 1523, 1667, 2764] },
      { product: "Keychains", ids: [674, 790, 2673, 2716, 2738, 5341] },
      { product: "Ornaments", ids: [531, 537, 697, 813, 1310, 1362, 1600] },
      { product: "Tote Bags", ids: [5100, 5101, 5108] },
    ];
    const jobs = groups.flatMap(g => g.ids.map(id => ({ product: g.product, id })));
    const results: unknown[] = [];
    for (let i = 0; i < jobs.length; i += 4) {
      const batch = await Promise.all(jobs.slice(i, i + 4).map(async job => {
        const blueprint = catalog.find(b => b.id === job.id);
        if (!blueprint) return { ...job, error: "Blueprint not found" };
        try {
          const providers = await printifyRequest<Provider[]>(`/catalog/blueprints/${job.id}/print_providers.json`);
          return { ...job, title: blueprint.title, providers };
        } catch (err) {
          return { ...job, title: blueprint.title, error: String(err) };
        }
      }));
      results.push(...batch);
    }
    return NextResponse.json({ readOnly: true, catalogVersion: "additional-options-1", results, note: "Provider discovery only. Variant dimensions, costs, stock and shipping must be verified before activation." }, { headers });
  } catch {
    return NextResponse.json({ error: "Catalog lookup failed." }, { status: 502, headers });
  }
}
