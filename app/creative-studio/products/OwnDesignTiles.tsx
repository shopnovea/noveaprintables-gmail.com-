"use client";
import { useState } from "react";
import type { PulledDesign } from "../../../lib/pulled-designs";
import { shortName } from "../../originals/OriginalsGrid";
import { startWithDesign } from "./PulledShowcase";

/** Owner 1/1: her own designs that match a search but whose product has no full card in the
 * results (her floral sticker). Opens that product with the design on it, like NOVÉA Originals. */
const plum = "#652C46";
export default function OwnDesignTiles({ designs }: { designs: PulledDesign[] }) {
  const [busy, setBusy] = useState("");
  async function open(d: PulledDesign) {
    setBusy(d.id);
    try { sessionStorage.setItem("novea-skip-draft-v1", "1"); } catch { /* ignore */ }
    try { if (d.readyId) await startWithDesign("ready:" + d.readyId); else if (d.design) await startWithDesign(d.design, d.place, d.texts); } catch { /* open plain */ }
    window.location.assign(`/creative-studio/products/editor?variant=${d.variantId}&blueprintId=${d.blueprintId}`);
  }
  return <>{designs.map(d => <div key={"own-" + d.id} className="novea-product-grid-item"><button type="button" onClick={() => void open(d)} disabled={!!busy}
    style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%", height: "100%", padding: 0, border: "1px solid #EADDE3", borderRadius: 14, background: "#fff",
      cursor: "pointer", overflow: "hidden", textAlign: "left", font: "inherit" }}>
    <img src={d.mockups[0]} alt={shortName(d)} loading="lazy" style={{ width: "100%", aspectRatio: "1/1", objectFit: "contain", background: "#F7F5F3" }} />
    <span style={{ padding: "0 14px", fontSize: 17, fontWeight: 700, color: "#2B1D23", lineHeight: 1.3 }}>{shortName(d)}</span>
    <span style={{ margin: "auto 14px 14px", color: plum, fontWeight: 700 }}>{busy === d.id ? "Opening…" : "Personalize it →"}</span>
  </button></div>)}</>;
}
