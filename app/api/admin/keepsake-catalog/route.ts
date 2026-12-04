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
    const jobs = [
  {
    "product": "Home Coasters",
    "id": 480,
    "providerId": 70
  },
  {
    "product": "Home Coasters",
    "id": 510,
    "providerId": 48
  },
  {
    "product": "Home Coasters",
    "id": 1523,
    "providerId": 23
  },
  {
    "product": "Home Coasters",
    "id": 1667,
    "providerId": 72
  },
  {
    "product": "Home Coasters",
    "id": 2764,
    "providerId": 59
  },
  {
    "product": "Keychains",
    "id": 674,
    "providerId": 23
  },
  {
    "product": "Keychains",
    "id": 790,
    "providerId": 59
  },
  {
    "product": "Keychains",
    "id": 2673,
    "providerId": 332
  },
  {
    "product": "Keychains",
    "id": 2716,
    "providerId": 332
  },
  {
    "product": "Keychains",
    "id": 2738,
    "providerId": 332
  },
  {
    "product": "Keychains",
    "id": 5341,
    "providerId": 80
  },
  {
    "product": "Ornaments",
    "id": 531,
    "providerId": 59
  },
  {
    "product": "Ornaments",
    "id": 537,
    "providerId": 41
  },
  {
    "product": "Ornaments",
    "id": 697,
    "providerId": 23
  },
  {
    "product": "Ornaments",
    "id": 813,
    "providerId": 94
  },
  {
    "product": "Ornaments",
    "id": 1310,
    "providerId": 104
  },
  {
    "product": "Ornaments",
    "id": 1362,
    "providerId": 70
  },
  {
    "product": "Ornaments",
    "id": 1600,
    "providerId": 48
  },
  {
    "product": "Tote Bags",
    "id": 5100,
    "providerId": 217
  },
  {
    "product": "Tote Bags",
    "id": 5101,
    "providerId": 217
  },
  {
    "product": "Tote Bags",
    "id": 5108,
    "providerId": 217
  }
];
    const results: unknown[] = [];
    for (let i = 0; i < jobs.length; i += 4) {
      const batch = await Promise.all(jobs.slice(i, i + 4).map(async job => {
        const blueprint = catalog.find(b => b.id === job.id);
        if (!blueprint) return { ...job, error: "Blueprint not found" };
        const [specs, info] = await Promise.allSettled([
          details(job.id, job.providerId),
          printifyRequest<unknown>(`/catalog/blueprints/${job.id}.json`),
        ]);
        return { ...job, title: blueprint.title,
          specifications: specs.status === "fulfilled" ? specs.value : null,
          productInfo: info.status === "fulfilled" ? info.value : blueprint,
          infoError: info.status === "rejected" ? String(info.reason) : null };
      }));
      results.push(...batch);
    }
    return NextResponse.json({ readOnly: true, catalogVersion: "additional-specifications-1", results, note: "Manufacturing costs and stock still require verification." }, { headers });
  } catch {
    return NextResponse.json({ error: "Catalog lookup failed." }, { status: 502, headers });
  }
}
