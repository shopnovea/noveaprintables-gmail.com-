"use client";
import { useEffect, useState } from "react";
import { loadPulledDesigns, type PulledDesign } from "../../lib/pulled-designs";
import { startWithDesign } from "../creative-studio/products/PulledShowcase";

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
 * name, so new designs still need no sorting by hand. First match wins. */
const GROUPS: Array<[string, RegExp]> = [
  ["Cards & Invitations", /\b(?:cards?|postcards?|invitations?|announcements?|stationery)\b/i],
  ["Pets", /\b(?:pets?|dogs?|cats?|bandanas?|collars?|leash)\b/i],
  ["Baby & Kids", /\b(?:baby|babies|kids?|toddler|youth|onesies?|bodysuits?|infant)\b/i],
  ["Mugs & Drinkware", /\b(?:mugs?|tumblers?|bottles?|glass(?:es)?|coolers?|cups?|koozies?|can holders?)\b/i],
  ["Bags & Totes", /\b(?:totes?|bags?|pouch(?:es)?|backpacks?|duffels?)\b/i],
  ["Clothing", /\b(?:t-?shirts?|tees?|hoodies?|sweatshirts?|crewnecks?|hats?|caps?|beanies?|socks?|aprons?)\b/i],
  ["Home & Decor", /\b(?:pillows?|blankets?|beds?|towels?|curtains?|mats?|signs?|posters?|canvas|coasters?|ornaments?|candles?|puzzles?|prints?)\b/i],
];
export const groupOf = (d: { title: string; designName?: string }) =>
  GROUPS.find(([, re]) => re.test(d.title))?.[0] ?? GROUPS.find(([, re]) => re.test(d.designName ?? ""))?.[0] ?? "More gifts";

export default function OriginalsGrid() {
  const [pick, setPick] = useState("All");
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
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
  useEffect(() => {
    void loadPulledDesigns().then(l => setList(l.filter(d => d.showInShop !== false && d.mockups[0])
      .sort((a, b) => String(b.added).localeCompare(String(a.added)))));
  }, []);
  if (list === null) return <p style={{ textAlign: "center" }}>Loading…</p>;
  if (!list.length) return <p style={{ textAlign: "center" }}>New designs are on the way. Check back soon!</p>;
  async function open(d: PulledDesign) {
    setBusy(d.id);
    // Owner 12/30: never bring back an older unfinished design (her truck and
    // license plate came back). Cards with no saved design open clean too.
    try { sessionStorage.setItem("novea-skip-draft-v1", "1"); } catch { /* ignore */ }
    try { if (d.readyId) await startWithDesign("ready:" + d.readyId); else if (d.design) await startWithDesign(d.design, d.place, d.texts); } catch { /* open plain */ }
    window.location.assign(d.variantId && d.blueprintId
      ? `/creative-studio/products/editor?variant=${d.variantId}&blueprintId=${d.blueprintId}`
      : "/creative-studio/products?q=" + encodeURIComponent(d.title));
  }
  const groups = [...GROUPS.map(([g]) => g), "More gifts"].filter(g => list.some(d => groupOf(d) === g));
  const current = pick !== "All" && groups.includes(pick) ? pick : "All";
  const shown = current === "All" ? list : list.filter(d => groupOf(d) === current);
  const chip = (g: string, n: number) => <button key={g} type="button" onClick={() => choose(g)} aria-pressed={current === g}
    style={{ border: "2px solid " + plum, borderRadius: 22, padding: "8px 14px", minHeight: 40, fontWeight: 700, fontSize: 14, cursor: "pointer",
      background: current === g ? plum : "#fff", color: current === g ? "#fff" : plum, font: "inherit" }}>{g} <span style={{ opacity: .75, fontWeight: 400 }}>({n})</span></button>;
  return <>
  {groups.length > 1 && <div role="group" aria-label="Show a category" style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", margin: "0 0 18px" }}>
    {chip("All", list.length)}
    {groups.map(g => chip(g, list.filter(d => groupOf(d) === g).length))}
  </div>}
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 14, alignItems: "stretch" }}>
    {shown.map(d => <button key={d.id} type="button" onClick={() => void open(d)} disabled={!!busy}
      style={{ display: "flex", flexDirection: "column", gap: 6, padding: 0, border: "1px solid #EADDE3", borderRadius: 14, background: "#fff",
        cursor: "pointer", overflow: "hidden", textAlign: "left", font: "inherit" }}>
      <img src={d.mockups[0]} alt={shortName(d)} loading="lazy" style={{ width: "100%", aspectRatio: "1/1", objectFit: "contain", background: "#F7F5F3", padding: 6, boxSizing: "border-box" }} />
      <span style={{ padding: "0 12px", fontSize: 14, fontWeight: 700, color: "#2B1D23", lineHeight: 1.3, minHeight: "2.6em",
        display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{shortName(d)}</span>
      <span style={{ margin: "auto 12px 12px", color: plum, fontWeight: 700, fontSize: 13 }}>{busy === d.id ? "Opening…" : "Personalize it →"}</span>
    </button>)}
  </div></>;
}
