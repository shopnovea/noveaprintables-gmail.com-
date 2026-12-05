import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { printifyRequest } from "../../../../lib/printify";
import { KEEPSAKE_CHECKOUT_CANDIDATES } from "../../../../lib/keepsake-checkout-candidates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const headers = { "Cache-Control": "private, no-store" };
type Blueprint = { id: number; title: string };
type Provider = { id: number; title: string };
type Variant = { id: number; placeholders?: { position: string; width: number; height: number }[] };
type Variants = { variants?: Variant[] } | Variant[];
function unpack(data: Variants): Variant[] {
  return Array.isArray(data) ? data : Array.isArray(data?.variants) ? data.variants : [];
}

const definitions = [
  { title: "Rectangle Photo Keyring", match: /key.?ring|key.?chain|key.?fob/i, limit: 8 },
  { title: "Cotton Canvas Tote", match: /tote/i, limit: 8 },
] as const;
function rank(b: Blueprint, title: string): number {
  const t = b.title.toLowerCase();
  if (title === "Rectangle Photo Keyring") {
    return (/key.?ring/.test(t) ? 2 : 0) +
      (/rectangle/.test(t) ? 8 : 0) + (/photo/.test(t) ? 4 : 0);
  }
  return (b.id === 1313 ? 12 : 0) + (/canvas/.test(t) ? 7 : 0) +
    (/cotton/.test(t) ? 5 : 0) + (/tote/.test(t) ? 2 : 0);
}

export async function GET(request: Request) {
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!owner || !url || !anonKey || !token) {
    return NextResponse.json({ error: "Supplier discovery is not configured." }, { status: 401, headers });
  }
  const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== owner) {
    return NextResponse.json({ error: "Owner access required." }, { status: 403, headers });
  }

  let blueprints: Blueprint[];
  try {
    blueprints = await printifyRequest<Blueprint[]>("/catalog/blueprints.json");
    if (!Array.isArray(blueprints)) throw new Error("Invalid catalog");
  } catch {
    return NextResponse.json({ error: "Printify catalog lookup unavailable." }, { status: 502, headers });
  }

  // Bound requests to avoid catalog rate limits. This action is strictly read only.
  const results = [];
  for (const definition of definitions) {
    const selected = KEEPSAKE_CHECKOUT_CANDIDATES.find(c => c.title === definition.title);
    if (!selected) continue;
    const wanted = new Map(selected.variants.map(v => [v.variantId, v]));
    const ordered = blueprints.filter(b => definition.match.test(b.title))
      .sort((a,b) => rank(b,definition.title) - rank(a,definition.title))
      .slice(0, definition.limit);
    const candidates: {
      blueprintId: number; blueprintName: string; providerId: number; providerName: string;
      matchedVariants: number; availableVariants: number; printAreaCompatible: number;
      matchingIds: number[];
    }[] = [];
    let checkedProviders = 0;
    let errors = 0;
    for (const blueprint of ordered) {
      let providers: Provider[];
      try {
        providers = await printifyRequest<Provider[]>(`/catalog/blueprints/${blueprint.id}/print_providers.json`);
      } catch { errors++; continue; }
      // Stop before any request-heavy provider (max four per blueprint).
      for (const provider of providers.slice(0,4)) {
        checkedProviders++;
        const base = `/catalog/blueprints/${blueprint.id}/print_providers/${provider.id}/variants.json`;
        try {
          const [available, all] = await Promise.all([
            printifyRequest<Variants>(base),
            printifyRequest<Variants>(base + "?show-out-of-stock=1"),
          ]);
          const stock = new Set(unpack(available).map(v => v.id));
          const matching = unpack(all).filter(v => wanted.has(v.id));
          if (!matching.length) continue;
          const compatible = matching.filter(v => {
            const expected = wanted.get(v.id);
            return !!expected && (v.placeholders ?? []).some(p =>
              p.position === expected.printPosition &&
              p.width === expected.printWidth &&
              p.height === expected.printHeight);
          });
          candidates.push({
            blueprintId: blueprint.id, blueprintName: blueprint.title,
            providerId:provider.id, providerName:provider.title,
            matchedVariants: matching.length,
            availableVariants: matching.filter(v => stock.has(v.id)).length,
            printAreaCompatible: compatible.length,
            matchingIds: matching.map(v => v.id),
          });
        } catch { errors++; }
      }
    }
    candidates.sort((a,b) => b.availableVariants-a.availableVariants ||
      b.printAreaCompatible-a.printAreaCompatible || b.matchedVariants-a.matchedVariants);
    results.push({ title:definition.title, desiredVariants:wanted.size,
      blueprintsChecked:ordered.length, providersChecked:checkedProviders,
      results:candidates.slice(0,5), lookupErrors:errors,
      status:candidates.length ? "Candidate mappings found; shipping and pricing still require verification" : "No matching supplier mapping found in this limited search" });
  }
  return NextResponse.json({
    readOnly:true, products:results,
    note:"Lookup candidates only; no product is approved, activated or sent to Printify.",
  }, { headers });
}
