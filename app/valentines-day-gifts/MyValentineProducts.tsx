"use client";
import { useEffect, useState } from "react";
import { loadPulledDesigns, type PulledDesign } from "../../lib/pulled-designs";
import { startWithDesign } from "../creative-studio/products/PulledShowcase";

/** Owner 12/28: her own Valentine products (made in Printify), with her photos.
 * Tapping one opens that product with the design ready to personalize. */
const plum = "#652C46";
export default function MyValentineProducts() {
  const [list, setList] = useState<PulledDesign[]>([]);
  const [busy, setBusy] = useState("");
  useEffect(() => { void loadPulledDesigns().then(l => setList(l.filter(d => /valentin/i.test(d.title) && d.mockups[0]))); }, []);
  if (!list.length) return null;
  async function open(d: PulledDesign) {
    setBusy(d.id);
    try { if (d.design) await startWithDesign(d.design); } catch { /* open plain */ }
    window.location.assign(d.variantId && d.blueprintId
      ? `/creative-studio/products/editor?variant=${d.variantId}&blueprintId=${d.blueprintId}`
      : "/creative-studio/products?q=valentine");
  }
  return <section style={{ marginTop: 30 }}>
    <h2 style={{ fontFamily: "Georgia, serif", color: plum, margin: "0 0 6px" }}>Ready to gift</h2>
    <p style={{ margin: "0 0 14px", lineHeight: 1.6 }}>Our Valentine designs, ready to go. Tap one to add a name or make it yours.</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 14 }}>
      {list.map(d => <button key={d.id} type="button" onClick={() => void open(d)} disabled={!!busy}
        style={{ display: "flex", flexDirection: "column", gap: 6, padding: 0, border: "1px solid #EADDE3", borderRadius: 12, background: "#fff", cursor: "pointer", overflow: "hidden", textAlign: "left", opacity: busy && busy !== d.id ? .6 : 1 }}>
        <img src={d.mockups[0]} alt={d.title} loading="lazy" style={{ width: "100%", aspectRatio: "1/1", objectFit: "cover", background: "#F4F2F0" }} />
        <span style={{ padding: "0 10px 10px", fontSize: 14, fontWeight: 700, color: "#2B1D23" }}>{busy === d.id ? "Opening…" : d.title}</span>
      </button>)}
    </div>
  </section>;
}
