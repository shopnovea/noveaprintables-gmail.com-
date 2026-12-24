import type { Metadata } from "next";
import EditorClient from "./EditorClient";

// Google Search Console (12/24): "Duplicate without user-selected canonical".
// Each product address names its own main address: only the part that picks
// the product (variant, or babyStyle / blueprintId) is kept, so extra bits
// like ?saved=… never look like separate pages.
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const q = await searchParams;
  const path = "/creative-studio/products/editor";
  const variant = one(q.variant), baby = one(q.babyStyle), bp = one(q.blueprintId);
  const canonical = /^[1-9][0-9]{0,9}$/.test(variant) ? `${path}?variant=${variant}`
    : /^[A-Za-z0-9_-]{1,60}$/.test(baby) ? `${path}?babyStyle=${encodeURIComponent(baby)}`
    : /^[1-9][0-9]{0,6}$/.test(bp) ? `${path}?blueprintId=${bp}`
    : path;
  return { alternates: { canonical } };
}

export default function Page() {
  return <EditorClient />;
}
