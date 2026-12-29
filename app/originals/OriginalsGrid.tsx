"use client";
import { useEffect, useState } from "react";
import { loadPulledDesigns, type PulledDesign } from "../../lib/pulled-designs";
import { startWithDesign } from "../creative-studio/products/PulledShowcase";

/** Owner 12/28: every product she designs in Printify and pulls in shows here
 * automatically, newest first, with no categories. */
const plum = "#652C46";
export default function OriginalsGrid() {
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
    try { if (d.readyId) await startWithDesign("ready:" + d.readyId); else if (d.design) await startWithDesign(d.design); } catch { /* open plain */ }
    window.location.assign(d.variantId && d.blueprintId
      ? `/creative-studio/products/editor?variant=${d.variantId}&blueprintId=${d.blueprintId}`
      : "/creative-studio/products?q=" + encodeURIComponent(d.title));
  }
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 16 }}>
    {list.map(d => <button key={d.id} type="button" onClick={() => void open(d)} disabled={!!busy}
      style={{ display: "flex", flexDirection: "column", gap: 6, padding: 0, border: "1px solid #EADDE3", borderRadius: 14, background: "#fff",
        cursor: "pointer", overflow: "hidden", textAlign: "left", opacity: busy && busy !== d.id ? .6 : 1 }}>
      <img src={d.mockups[0]} alt={d.title} loading="lazy" style={{ width: "100%", aspectRatio: "1/1", objectFit: "cover", background: "#F4F2F0" }} />
      <span style={{ padding: "0 12px", fontSize: 15, fontWeight: 700, color: "#2B1D23" }}>{busy === d.id ? "Opening…" : d.title}</span>
      <span style={{ margin: "0 12px 12px", color: plum, fontWeight: 700, fontSize: 14 }}>Personalize it →</span>
    </button>)}
  </div>;
}
