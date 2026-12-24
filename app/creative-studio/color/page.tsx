import type { Metadata } from "next";
import ColorClient from "./ColorClient";
import { COLORING_DESIGNS } from "../../../lib/coloring-designs";

// Search Console (12/24): each coloring page names itself as its main address
// (?design=…), instead of all 145 pointing at the bare /creative-studio/color.
type Search = Record<string, string | string[] | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const q = await searchParams;
  const raw = Array.isArray(q.design) ? q.design[0] : q.design;
  const d = COLORING_DESIGNS.find(x => x.id === raw);
  const path = "/creative-studio/color";
  if (!d) return { alternates: { canonical: path } };
  return {
    title: `Color ${d.name} Online — Free Coloring Page | NOVÉA ODELIS`,
    description: `Color the ${d.name} page online for free, then print it or put it on a personalized gift.`,
    alternates: { canonical: `${path}?design=${d.id}` },
  };
}

export default function Page() {
  return <ColorClient />;
}
