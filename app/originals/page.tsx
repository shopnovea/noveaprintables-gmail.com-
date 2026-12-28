import type { Metadata } from "next";
import OriginalsGrid from "./OriginalsGrid";

export const metadata: Metadata = {
  title: "NOVÉA Originals: Our Own Designs | NOVÉA ODELIS",
  description: "Shirts, mugs, totes, candles and more with NOVÉA ODELIS original designs. Add a name or make it yours.",
  alternates: { canonical: "https://noveaodelis.com/originals" },
};
const plum = "#652C46";
export default function OriginalsPage() {
  return <main style={{ maxWidth: 1100, margin: "0 auto", padding: "36px 20px 60px", color: "#2B1D23", fontFamily: "Arial, Helvetica, sans-serif" }}>
    <section style={{ background: "#F7EEF1", borderRadius: 18, padding: "28px 24px", textAlign: "center", marginBottom: 26 }}>
      <h1 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 38, margin: "0 0 8px" }}>NOVÉA Originals</h1>
      <p style={{ fontSize: 17, lineHeight: 1.6, margin: "0 auto", maxWidth: 640 }}>
        Our own designs, ready to go. Tap one to add a name or make it yours.</p>
    </section>
    <OriginalsGrid />
  </main>;
}
