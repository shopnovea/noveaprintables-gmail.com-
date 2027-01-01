"use client";
import { useEffect, useState } from "react";
import { READY_DESIGNS, readyImage } from "../../lib/ready-designs";
import { loadPulledDesigns, type PulledDesign } from "../../lib/pulled-designs";

const plum = "#652C46";
export const READY_HANDOFF = "novea-studio-ready-handoff-v1";

export default function ReadyGrid() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  // Owner 12/27: designs pulled in from her saved Printify products show here too.
  const [pulled, setPulled] = useState<PulledDesign[]>([]);
  useEffect(() => { void loadPulledDesigns().then(l => setPulled(l.filter(d => d.design && d.inReady !== false))); }, []);
  async function use(id: string, remote?: string) {
    setBusy(id); setError("");
    try {
      const img = new Image(); if (remote) img.crossOrigin = "anonymous"; img.src = remote ?? readyImage(id); await img.decode();
      const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext("2d")!.drawImage(img, 0, 0);
      const src = c.toDataURL("image/png");
      if (src.length > 4_500_000) throw Error("This design is too large to open. Please try another.");
      sessionStorage.setItem("novea-studio-product-handoff-v1", JSON.stringify({ src, width: c.width, height: c.height, created: Date.now() }));
      sessionStorage.removeItem("novea-studio-coloring-handoff-v1");
      if (remote) sessionStorage.removeItem(READY_HANDOFF); else sessionStorage.setItem(READY_HANDOFF, JSON.stringify({ readyId: id }));
      window.location.assign("/creative-studio/products?fromStudio=1");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not open this design."); setBusy(null); }
  }
  return <>
    {error && <p role="alert" style={{ color: "#8a1f3d", fontWeight: 700 }}>{error}</p>}
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))", gap: 20 }}>
      {READY_DESIGNS.map(d => <div key={d.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ aspectRatio: "1/1", background: "#F4F2F0", borderRadius: 14, overflow: "hidden" }}>
          <img src={readyImage(d.id)} alt={d.name} loading="lazy" style={{ width: "100%", height: "100%", objectFit: "contain", padding: 10, boxSizing: "border-box" }} /></div>
        <b style={{ fontSize: 15 }}>{d.name}</b>
        {d.artist && <span style={{ fontSize: 13, fontStyle: "italic", color: plum }}>Art by {d.artist}</span>}
        <button type="button" onClick={() => void use(d.id)} disabled={!!busy}
          style={{ marginTop: 4, background: plum, color: "#fff", border: 0, borderRadius: 22, padding: "11px 16px", fontWeight: 700, cursor: "pointer", opacity: busy && busy !== d.id ? .6 : 1 }}>
          {busy === d.id ? "Opening…" : "🎁 Put it on a gift"}</button>
      </div>)}
      {pulled.map(d => <div key={d.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ aspectRatio: "1/1", background: "#F4F2F0", borderRadius: 14, overflow: "hidden" }}>
          <img src={d.mockups[0] ?? d.design} alt={d.title} loading="lazy" style={{ width: "100%", height: "100%", objectFit: d.mockups[0] ? "cover" : "contain", padding: d.mockups[0] ? 0 : 10, boxSizing: "border-box" }} /></div>
        <b style={{ fontSize: 15 }}>{d.title}</b>
        <button type="button" onClick={() => void use("p-" + d.id, d.design)} disabled={!!busy}
          style={{ marginTop: 4, background: plum, color: "#fff", border: 0, borderRadius: 22, padding: "11px 16px", fontWeight: 700, cursor: "pointer", opacity: busy && busy !== "p-" + d.id ? .6 : 1 }}>
          {busy === "p-" + d.id ? "Opening…" : "🎁 Put it on a gift"}</button>
      </div>)}
    </div>
  </>;
}
