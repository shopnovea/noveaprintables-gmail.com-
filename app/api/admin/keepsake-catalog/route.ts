import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { printifyRequest } from "../../../../lib/printify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Blueprint = { id: number; title: string; brand?: string; model?: string };
type Provider = { id: number; title: string };
const targets = [
  { name: "Car Coasters", match: /soapstone.*coaster|car coaster/i, provider: /District Photo/i },
  { name: "Magnets", match: /magnet/i, provider: /SPOKE/i },
  { name: "Puzzles", match: /puzzle/i, provider: /District Photo/i },
  { name: "Stickers", match: /kiss.cut sticker/i, provider: /./ },
  { name: "Tote Bags", match: /cotton canvas tote/i, provider: /Monster Digital/i },
];

export async function GET(request: Request) {
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  const headers = { "Cache-Control": "private, no-store" };
  if (!owner || !url || !key || !token) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });
  const auth = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== owner) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers });
  try {
    const catalog = await printifyRequest<Blueprint[]>("/catalog/blueprints.json");
    const params = new URL(request.url).searchParams;
    const blueprintId = Number(params.get("blueprint"));
    const providerId = Number(params.get("provider"));
    if (blueprintId > 0 && providerId > 0 && Number.isSafeInteger(blueprintId) && Number.isSafeInteger(providerId)) {
      if (!catalog.some(b => b.id === blueprintId && targets.some(t => t.match.test(b.title)))) return NextResponse.json({ error: "Unsupported blueprint" }, { status: 400, headers });
      const base = `/catalog/blueprints/${blueprintId}/print_providers/${providerId}`;
      const [variants, shipping] = await Promise.allSettled([printifyRequest<unknown>(`${base}/variants.json`), printifyRequest<unknown>(`${base}/shipping.json`)]);
      return NextResponse.json({ blueprintId, providerId, variants: variants.status === "fulfilled" ? variants.value : null, shipping: shipping.status === "fulfilled" ? shipping.value : null }, { headers });
    }
    const results = await Promise.all(targets.map(async t => {
      const matches = catalog.filter(b => t.match.test(b.title));
      const candidates = await Promise.all(matches.slice(0, 6).map(async b => {
        try {
          const providers = await printifyRequest<Provider[]>(`/catalog/blueprints/${b.id}/print_providers.json`);
          return { ...b, providers, preferredProviders: providers.filter(p => t.provider.test(p.title)) };
        } catch { return { ...b, providers: [], error: "Provider lookup failed" }; }
      }));
      return { product: t.name, totalMatches: matches.length, allMatches: matches.map(b => ({ id: b.id, title: b.title })), candidates };
    }));
    return NextResponse.json({ readOnly: true, results }, { headers });
  } catch {
    return NextResponse.json({ error: "Catalog lookup failed." }, { status: 502, headers });
  }
}
