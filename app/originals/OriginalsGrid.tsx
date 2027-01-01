"use client";
import { useEffect, useState } from "react";
import { typeRank } from "../../lib/product-types";
import { LEGACY_BLUEPRINT_BY_TITLE } from "../../lib/legacy-blueprints";
import { loadPulledDesigns, type PulledDesign } from "../../lib/pulled-designs";
import { openPulledDesign } from "../creative-studio/products/PulledShowcase";

/** Owner 12/28: every product she designs in Printify and pulls in shows here
 * automatically, newest first. 12/30: with clickable categories picked automatically. */
const plum = "#652C46";
/** Owner 12/29 ("why is the name so big"): show the design's name, or a short
 * product name without order numbers, sizes or colors. */
export function shortName(d: { title: string; designName?: string }) {
  if (d.designName?.trim()) return d.designName.trim();
  return d.title.replace(/^NOVÉA Personalized\s+/i, "").replace(/\s+-\s+[0-9a-f]{8}-[0-9a-f-]{20,}$/i, "")
    .replace(/\s+—\s+.*$/, "").replace(/\s*\((?:envelopes?[^)]*|AOP)\)/gi, "").replace(/®/g, "").trim() || d.title;
}
/** Owner 12/30: clickable categories. Picked automatically from the product
 * name, so new designs still need no sorting by hand. First match wins.
 * Owner 1/1: jewelry, stickers, puzzles, tech and hats have their own (they sat in "More gifts"). */
const GROUPS: Array<[string, RegExp]> = [
  ["Stickers", /\b(?:stickers?|decals?)\b/i],
  ["Cards & Invitations", /\b(?:greeting cards?|cards?|postcards?|invitations?|announcements?|stationery)\b(?! holder)/i],
  ["Jewelry", /\b(?:necklaces?|bracelets?|earrings?|pendants?|lockets?|anklets?|bangles?)\b/i],
  ["Pets", /\b(?:pets?|dogs?|cats?|bandanas?|collars?|leash)\b/i],
  ["Baby & Kids", /\b(?:baby|babies|kids?|toddler|youth|onesies?|bodysuits?|infant)\b/i],
  ["Mugs & Drinkware", /\b(?:mugs?|tumblers?|bottles?|glass(?:es)?|cups?|koozies?|can holders?)\b/i],
  ["Bags & Totes", /\b(?:totes?|bags?|pouch(?:es)?|backpacks?|duffels?|coolers?)\b/i],
  ["Hats & Caps", /\b(?:hats?|caps?|beanies?|visors?)\b/i],
  ["Clothing", /\b(?:t-?shirts?|shirts?|tees?|hoodies?|sweatshirts?|crewnecks?|tanks?|tank tops?|socks?|aprons?)\b/i],
  ["Puzzles & Games", /\b(?:puzzles?|games?)\b/i],
  ["Phone & Tech", /\b(?:phone|macbook|laptop|airpods?|mouse pads?|tablet)\b/i],
  ["Home & Decor", /\b(?:pillows?|pillowcases?|blankets?|beds?|towels?|curtains?|mats?|signs?|posters?|canvas|coasters?|ornaments?|candles?|prints?)\b/i],
];
const SHOWN = ["Mugs & Drinkware", "Clothing", "Hats & Caps", "Bags & Totes", "Jewelry", "Stickers", "Home & Decor", "Puzzles & Games", "Phone & Tech", "Baby & Kids", "Pets", "Cards & Invitations", "More gifts"];
/** Shop category whose "similar items together" order fits each group. */
const SHOP_CATEGORY: Record<string, string> = { "Mugs & Drinkware": "Home", Clothing: "Clothing", "Bags & Totes": "Bags", Jewelry: "Jewelry", "Home & Decor": "Home", "Phone & Tech": "Tech", "Baby & Kids": "Kids", Pets: "Pets", "Cards & Invitations": "Stationery" };
export const groupOf = (d: { title: string; designName?: string }) =>
  GROUPS.find(([, re]) => re.test(d.title))?.[0] ?? GROUPS.find(([, re]) => re.test(d.designName ?? ""))?.[0] ?? "More gifts";

export default function OriginalsGrid() {
  const [pick, setPick] = useState("All");
  useEffect(() => {
    let c = new URLSearchParams(window.location.search).get("c");
    // Owner 1/1: Instagram can encode a shared link twice ("Mugs %26 Drinkware"); undo it.
    try { for (let i = 0; c && i < 3 && /%[0-9a-f]{2}/i.test(c); i++) c = decodeURIComponent(c).replace(/\+/g, " "); } catch { /* keep as is */ }
    if (c) setPick(c);
  }, []);
  function choose(g: string) {
    setPick(g);
    const u = new URL(window.location.href);
    if (g === "All") u.searchParams.delete("c"); else u.searchParams.set("c", g);
    window.history.replaceState(null, "", u.toString());
  }
  const [list, setList] = useState<PulledDesign[] | null>(null);
  const [busy, setBusy] = useState("");
  // Owner only: which of these products the shop doesn't sell right now.
  const [sold, setSold] = useState<Set<number> | null>(null);
  useEffect(() => {
    try { if (localStorage.getItem("novea-owner-browser") !== "1") return; } catch { return; }
    void fetch("/api/expansion-catalog", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(j => {
      if (!Array.isArray(j?.items)) return;
      const hidden = new Set<number>(Array.isArray(j.hiddenIds) ? j.hiddenIds : []);
      setSold(new Set<number>([...j.items.map((i: { blueprintId: number }) => i.blueprintId), ...Object.values(LEGACY_BLUEPRINT_BY_TITLE)].filter(i => !hidden.has(i))));
    }).catch(() => { /* no note */ });
  }, []);
  useEffect(() => {
    void loadPulledDesigns().then(l => setList(l.filter(d => d.showInShop !== false && d.mockups[0])
      .sort((a, b) => String(b.added).localeCompare(String(a.added)))));
  }, []);
  if (list === null) return <p style={{ textAlign: "center" }}>Loading…</p>;
  if (!list.length) return <p style={{ textAlign: "center" }}>New designs are on the way. Check back soon!</p>;
  async function open(d: PulledDesign) {
    setBusy(d.id);
    await openPulledDesign(d);
  }
  const groups = SHOWN.filter(g => list.some(d => groupOf(d) === g));
  const current = pick !== "All" && groups.includes(pick) ? pick : "All";
  // Owner 1/1: similar items together (all mugs, then all clothing…), newest first within each kind.
  const inGroup = (g: string) => list.filter(d => groupOf(d) === g)
    .sort((a, b) => typeRank(SHOP_CATEGORY[g] ?? "", a.title) - typeRank(SHOP_CATEGORY[g] ?? "", b.title));
  const sections = (current === "All" ? groups : [current]).map(g => ({ g, items: inGroup(g) }));
  const chip = (g: string, n: number) => <button key={g} type="button" onClick={() => choose(g)} aria-pressed={current === g}
    style={{ border: "2px solid " + plum, borderRadius: 22, padding: "8px 14px", minHeight: 40, fontWeight: 700, fontSize: 14, cursor: "pointer",
      background: current === g ? plum : "#fff", color: current === g ? "#fff" : plum, font: "inherit" }}>{g} <span style={{ opacity: .75, fontWeight: 400 }}>({n})</span></button>;
  return <>
  {groups.length > 1 && <div role="group" aria-label="Show a category" style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", margin: "0 0 18px" }}>
    {chip("All", list.length)}
    {groups.map(g => chip(g, list.filter(d => groupOf(d) === g).length))}
  </div>}
  {sections.map(({ g, items }) => <section key={g} aria-label={g} style={{ marginBottom: 28 }}>
  {groups.length > 1 && <h2 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 24, margin: "0 0 10px" }}>{g}</h2>}
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 14, alignItems: "stretch" }}>
    {items.map(d => <button key={d.id} type="button" onClick={() => void open(d)} disabled={!!busy}
      style={{ display: "flex", flexDirection: "column", gap: 6, padding: 0, border: "1px solid #EADDE3", borderRadius: 14, background: "#fff",
        cursor: "pointer", overflow: "hidden", textAlign: "left", font: "inherit" }}>
      <img src={d.mockups[0]} alt={shortName(d)} loading="lazy" style={{ width: "100%", aspectRatio: "1/1", objectFit: "contain", background: "#F7F5F3", padding: 6, boxSizing: "border-box" }} />
      <span style={{ padding: "0 12px", fontSize: 14, fontWeight: 700, color: "#2B1D23", lineHeight: 1.3, minHeight: "2.6em",
        display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{shortName(d)}</span>
      <span style={{ margin: "auto 12px 12px", color: plum, fontWeight: 700, fontSize: 13 }}>{busy === d.id ? "Opening…" : "Personalize it →"}</span>
      {sold && !(d.blueprintId && sold.has(d.blueprintId)) && <span style={{ margin: "0 12px 12px", fontSize: 12, color: "#8a1f3d" }}>Owner note: this product isn't in your shop, so shoppers pick another one for this design.</span>}
    </button>)}
  </div></section>)}</>;
}
