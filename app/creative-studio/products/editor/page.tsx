import type { Metadata } from "next";
import EditorClient from "./EditorClient";
import { GOOGLE_FEED_ENTRIES } from "../../../../lib/google-feed-entries";

// Google Search Console (12/24): "Duplicate without user-selected canonical".
// Each product address names its own main address: only the part that picks
// the product (variant, or babyStyle / blueprintId) is kept, so extra bits
// like ?saved=… never look like separate pages.
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const SITE = "https://noveaodelis.com";

// Google Merchant Center (12/26, "User cannot complete purchase"): products
// sent to Google Shopping get their own name, price and stock in the page
// itself, the same numbers the feed sends, so Google can match the page.
function feedEntry(q: Search) {
  const variant = Number(one(q.variant));
  return GOOGLE_FEED_ENTRIES.find(e => e.variantId === variant) ?? null;
}
async function todaysPrice(variantId: number): Promise<number | null> {
  try {
    const r = await fetch(SITE + "/api/merch-availability?variantId=" + variantId,
      { next: { revalidate: 1800 }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const a = await r.json() as { available?: boolean; variantId?: number; itemPriceCents?: number; includedBasicUSShipping?: boolean };
    const cents = Number(a.itemPriceCents);
    return a.available === true && a.variantId === variantId && a.includedBasicUSShipping === true &&
      Number.isSafeInteger(cents) && cents > 0 ? cents : null;
  } catch { return null; }
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const q = await searchParams;
  const path = "/creative-studio/products/editor";
  const variant = one(q.variant), baby = one(q.babyStyle), bp = one(q.blueprintId);
  const canonical = /^[1-9][0-9]{0,9}$/.test(variant) ? `${path}?variant=${variant}`
    : /^[A-Za-z0-9_-]{1,60}$/.test(baby) ? `${path}?babyStyle=${encodeURIComponent(baby)}`
    : /^[1-9][0-9]{0,6}$/.test(bp) ? `${path}?blueprintId=${bp}`
    : path;
  const entry = feedEntry(q);
  // Owner 12/28 (Search Console "Duplicate without user-selected canonical"):
  // design pages look alike to Google, so only the Google Shopping products
  // are listed in search. Links are still followed.
  if (!entry) return { alternates: { canonical }, robots: { index: false, follow: true } };
  return { alternates: { canonical }, title: entry.title + " | NOVÉA ODELIS", description: entry.description,
    openGraph: { title: entry.title, description: entry.description, images: [entry.image], type: "website" } };
}

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  const entry = feedEntry(await searchParams);
  const cents = entry ? await todaysPrice(entry.variantId) : null;
  const data = entry ? {
    "@context": "https://schema.org", "@type": "Product",
    name: entry.title, description: entry.description, image: [entry.image],
    sku: "novea-us-" + entry.variantId, brand: { "@type": "Brand", name: "NOVÉA ODELIS" },
    offers: {
      "@type": "Offer", url: SITE + entry.url, priceCurrency: "USD",
      ...(cents ? { price: (cents / 100).toFixed(2) } : {}),
      availability: cents ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      shippingDetails: { "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: "0.00", currency: "USD" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "US" } },
    },
  } : null;
  return <>
    {data && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />}
    <EditorClient />
  </>;
}
