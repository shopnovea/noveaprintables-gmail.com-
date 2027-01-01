"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { loadPulledDesigns, type PulledDesign } from "../../../lib/pulled-designs";

/** Owner 12/27: "New designs" row on the shop page, from designs she pulled in
 * from Printify. Tapping one puts the design on whichever product the shopper picks. */
const plum = "#652C46";
export default function PulledShowcase({ query = "", onOpen }: { query?: string; onOpen?: (blueprintId: number) => boolean }) {
  const [list, setList] = useState<PulledDesign[]>([]);
  const [busy, setBusy] = useState(""), [error, setError] = useState("");
  useEffect(() => { void loadPulledDesigns().then(l => setList(l.filter(d => d.showInShop && d.mockups.length))); }, []);
  // Owner 12/27: while searching, show only designs whose name matches (e.g. "valentine"), not on "tumbler".
  const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  const shown = words.length ? list.filter(d => words.some(w => d.title.toLowerCase().includes(w.replace(/s$/, "")))) : list;
  if (!shown.length) return null;
  async function use(d: PulledDesign) {
    setBusy(d.id); setError("");
    try {
      const img = new Image(); img.crossOrigin = "anonymous"; img.src = d.design; await img.decode();
      const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext("2d")!.drawImage(img, 0, 0);
      const src = c.toDataURL("image/png");
      if (src.length > 4_500_000) throw Error("This design is too large to open. Please try another.");
      sessionStorage.setItem("novea-studio-product-handoff-v1", JSON.stringify({ src, width: c.width, height: c.height, created: Date.now() }));
      sessionStorage.removeItem("novea-studio-coloring-handoff-v1");
      sessionStorage.removeItem("novea-studio-ready-handoff-v1");
      // Owner 12/27: open that product's details first (photos, sizes, price); the design waits
      // and appears when the shopper taps Customize. Otherwise pick a product from the list.
      if (d.blueprintId && onOpen?.(d.blueprintId)) { setBusy(""); return; }
      window.location.assign("/creative-studio/products?fromStudio=1");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not open this design."); setBusy(""); }
  }
  return <section aria-label="New designs" style={{ margin: "6px 0 18px" }}>
    <h2 style={{ fontFamily: "Georgia, serif", color: plum, margin: "0 0 4px", fontSize: 22 }}>New designs</h2>
    <p style={{ margin: "0 0 10px", fontSize: 14 }}>Tap one to start with that design. You can switch to any product.</p>
    {error && <p role="alert" style={{ color: "#8a1f3d", fontWeight: 700 }}>{error}</p>}
    <div style={{ display: "grid", gridAutoFlow: "column", gridAutoColumns: "minmax(150px,190px)", gap: 12, overflowX: "auto", paddingBottom: 6 }}>
      {shown.map(d => <button key={d.id} type="button" onClick={() => void use(d)} disabled={!!busy}
        style={{ display: "flex", flexDirection: "column", gap: 6, padding: 0, border: "1px solid #EADDE3", borderRadius: 12, background: "#fff", cursor: "pointer", overflow: "hidden", textAlign: "left", opacity: busy && busy !== d.id ? .6 : 1 }}>
        <img src={d.mockups[0]} alt="" loading="lazy" style={{ width: "100%", aspectRatio: "1/1", objectFit: "cover", background: "#F4F2F0" }} />
        <span style={{ padding: "0 10px 10px", fontSize: 13, fontWeight: 700, color: "#2B1D23" }}>{busy === d.id ? "Opening…" : d.title}</span>
      </button>)}
    </div>
  </section>;
}

/** Owner 12/27: her Printify mockups also show on that same product.
 *  12/31: newest designs first, ahead of the plain photos; the same design pulled twice shows once;
 *  "Show photos on the product" off hides them. */
let mockupCache: Record<number, string[]> | null = null;
const designByMockup: Record<string, string> = {};
const namesByMockup: Record<string, string> = {};
/** Owner 1/1: what the shopper searched, so a card opens on her design that matches it
 *  ("valentine" shows the Valentine mug, not a newer mug design). */
export const PulledSearchContext = createContext("");
const plain = (t: string) => t.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export const pulledNames = (d: PulledDesign) => plain(d.title + " " + (d.designName ?? ""));
/** "valentine's day gifts" means the same as "valentine". */
export function simplerSearch(query: string): string {
  const q = plain(query);
  return /\bvalentines?\b/.test(q) ? q.replace(/\bvalentines?\b/g, "valentine").replace(/\b(?:s|day|gifts?)\b/g, " ").replace(/\s+/g, " ").trim() : q;
}
/** Every word typed must start a word in the design's name ("pet" is not in "carpet"). */
export function pulledMatch(names: string, query: string): boolean {
  const words = simplerSearch(query).split(" ").filter(w => w.length > 2).map(w => w.replace(/s$/, ""));
  const have = names.split(" ");
  return words.length > 0 && words.every(w => have.some(h => h.startsWith(w)));
}
/** The first of her photos whose design matches the search, if any. */
export function pulledSearchPhoto(urls: string[], query: string): string | undefined {
  return query.trim() ? urls.find(u => pulledMatch(namesByMockup[u] ?? "", query)) : undefined;
}
const placeByDesign: Record<string, NonNullable<PulledDesign["place"]>> = {};
const textsByDesign: Record<string, NonNullable<PulledDesign["texts"]>> = {};
let mockupWait: Promise<Record<number, string[]>> | null = null;
const newestByBlueprint: Record<number, number> = {};
/** Owner 12/31: when her newest design for a product was added (ms), so it can beat an older "Make first" pick. */
export function pulledNewestAt(blueprintId?: number): number {
  return blueprintId ? newestByBlueprint[blueprintId] ?? 0 : 0;
}
export function usePulledMockups(blueprintId?: number): string[] {
  const [map, setMap] = useState<Record<number, string[]>>(mockupCache ?? {});
  useEffect(() => {
    if (mockupCache) return;
    mockupWait ??= loadPulledDesigns().then(list => {
      const m: Record<number, string[]> = {};
      const seen = new Set<string>();
      const newest = [...list].sort((a, b) => (Date.parse(b.added) || 0) - (Date.parse(a.added) || 0));
      for (const d of newest) {
        const twin = d.blueprintId && d.designHash ? d.blueprintId + ":" + d.designHash : "";
        const shown = d.showInShop !== false && !(twin && seen.has(twin));
        if (twin) seen.add(twin);
        if (shown && d.blueprintId && d.mockups.length) { (m[d.blueprintId] ??= []).push(...d.mockups); newestByBlueprint[d.blueprintId] = Math.max(newestByBlueprint[d.blueprintId] ?? 0, Date.parse(d.added) || 0); }
        for (const u of d.mockups) namesByMockup[u] = pulledNames(d);
        if (d.readyId || d.design) for (const u of d.mockups) designByMockup[u] = d.readyId ? "ready:" + d.readyId : d.design;
        if (d.design && d.place) placeByDesign[d.design] = d.place;
        if (d.design && d.texts?.length) textsByDesign[d.design] = d.texts;
      }
      mockupCache = m; return m;
    });
    void mockupWait.then(setMap);
  }, []);
  const query = useContext(PulledSearchContext);
  const off = useContext(PulledOffContext);
  return useMemo(() => {
    if (off) return [];
    const own = blueprintId ? map[blueprintId] ?? [] : [];
    if (!query.trim()) return own;
    const hit = (u: string) => pulledMatch(namesByMockup[u] ?? "", query);
    return [...own.filter(hit), ...own.filter(u => !hit(u))];
  }, [map, blueprintId, query, off]);
}

/** Owner 12/27: the design behind one of her mockup photos (so shoppers can customize it). */
export function designForMockup(url?: string | null): string | undefined {
  return url ? designByMockup[url] : undefined;
}
/** Hand the design to the editor; it appears there when the product opens. */
export async function startWithDesign(design: string, place?: PulledDesign["place"], texts?: PulledDesign["texts"]): Promise<void> {
  place = place ?? placeByDesign[design];
  texts = texts ?? textsByDesign[design];
  // Owner 12/29: tapping a design must open THAT design, never an older
  // unfinished one left on the same product.
  try { sessionStorage.setItem("novea-skip-draft-v1", "1"); } catch { /* ignore */ }
  // Owner 12/29: a product set to open as a personalizable ready design.
  if (design.startsWith("ready:")) {
    sessionStorage.removeItem("novea-studio-product-handoff-v1");
    sessionStorage.setItem("novea-open-ready-v1", design.slice(6));
    return;
  }
  const img = new Image(); img.crossOrigin = "anonymous"; img.src = design; await img.decode();
  const w = img.naturalWidth, h = img.naturalHeight;
  // Owner 12/30: big photos (her truck puzzle) were too large to hand over, so the
  // product opened blank. Big ones go by link instead, at full print quality.
  let src = "";
  if (w * h <= 4_000_000) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d")!.drawImage(img, 0, 0);
    src = c.toDataURL("image/png");
  }
  if (!src || src.length > 4_400_000) src = design;
  sessionStorage.setItem("novea-studio-product-handoff-v1", JSON.stringify({ src, width: w, height: h, created: Date.now(), place, texts }));
  sessionStorage.removeItem("novea-studio-coloring-handoff-v1");
  sessionStorage.removeItem("novea-studio-ready-handoff-v1");
}

/** What to look for when her design's own product can't be opened. */
function kindWord(title: string): string {
  const kinds: Array<[RegExp, string]> = [[/sticker|decal/i, "sticker"], [/hoodie/i, "hoodie"], [/sweatshirt|crewneck/i, "sweatshirt"], [/tank/i, "tank"],
    [/\btees?\b|shirt/i, "shirt"], [/tote/i, "tote"], [/mug/i, "mug"], [/tumbler/i, "tumbler"], [/necklace|bracelet|pendant/i, "necklace"], [/pillow/i, "pillow"],
    [/puzzle/i, "puzzle"], [/candle/i, "candle"], [/blanket/i, "blanket"], [/pouch/i, "pouch"], [/macbook|laptop/i, "laptop"], [/ornament/i, "ornament"]];
  return kinds.find(([re]) => re.test(title))?.[1] ?? "";
}
/** Owner 1/1: the one way to open one of her designs. Anything left from a design tapped earlier is
 *  cleared first (her cake mug opened with the snowman). If its product isn't sold here, the editor
 *  sends the shopper on to pick another product, with the design kept. */
export async function openPulledDesign(d: PulledDesign): Promise<void> {
  try {
    for (const k of ["novea-studio-product-handoff-v1", "novea-studio-coloring-handoff-v1", "novea-studio-ready-handoff-v1", "novea-open-ready-v1"]) sessionStorage.removeItem(k);
    sessionStorage.setItem("novea-skip-draft-v1", "1");
  } catch { /* ignore */ }
  try {
    if (d.readyId) await startWithDesign("ready:" + d.readyId);
    else if (d.design) await startWithDesign(d.design, d.place, d.texts);
    // Words typed in Printify have no picture: bring just the words.
    else if (d.texts?.length) sessionStorage.setItem("novea-studio-product-handoff-v1", JSON.stringify({ wordsOnly: true, created: Date.now(), texts: d.texts }));
  } catch { /* open plain */ }
  const q = kindWord(d.title);
  window.location.assign(d.variantId && d.blueprintId
    ? `/creative-studio/products/editor?variant=${d.variantId}&blueprintId=${d.blueprintId}&own=${q || "1"}`
    : "/creative-studio/products?fromStudio=1&unavailable=1" + (q ? "&q=" + q : ""));
}
/** On while a shopper is picking a product for a design they already have: her photos (and their
 *  "Customize this design" button) would swap that design for another one. */
export const PulledOffContext = createContext(false);

/** Owner 12/28: her pulled designs, so searching "valentine" finds those products.
 *  1/1: her "Design name" counts too, not just the Printify title. */
export function usePulledDesigns(): PulledDesign[] {
  const [list, setList] = useState<PulledDesign[]>([]);
  useEffect(() => { void loadPulledDesigns().then(setList); }, []);
  return list;
}
