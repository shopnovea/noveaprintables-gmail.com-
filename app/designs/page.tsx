import type { Metadata } from "next";
import { READY_DESIGNS } from "../../lib/ready-designs";
import ReadyGrid from "./ReadyGrid";

export const metadata: Metadata = {
  title: "Ready-Made Designs | NOVÉA ODELIS",
  description: "Full-color designs by NOVÉA artists, ready to put on mugs, shirts, ornaments and more. Free U.S. shipping.",
  alternates: { canonical: "/designs" },
};

export default function DesignsPage() {
  const plum = "#652C46";
  return <main style={{ maxWidth: 1100, margin: "0 auto", padding: "36px 20px 60px", color: "#2B1D23" }}>
    <h1 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 38, margin: "0 0 8px" }}>Ready-made designs</h1>
    <p style={{ fontSize: 17, lineHeight: 1.6, margin: "0 0 24px", maxWidth: 720 }}>
      Finished, full-color art by our artists. Pick one, put it on a mug, shirt, ornament or tote, add a name if you like, and you&apos;re done.
      Every sale supports the artist.</p>
    {READY_DESIGNS.length ? <ReadyGrid /> :
      <div style={{ background: "#FAF6F8", border: "1px solid #EADDE3", borderRadius: 16, padding: 24 }}>
        <h2 style={{ fontFamily: "Georgia, serif", color: plum, margin: "0 0 6px" }}>New designs coming soon</h2>
        <p style={{ margin: "0 0 12px", lineHeight: 1.6 }}>Our first artist designs are on the way. In the meantime, <a href="/creative-studio/gallery" style={{ color: plum }}>color a page yourself</a> and put it on a gift.</p>
        <p style={{ margin: 0 }}>Are you an artist? <a href="/artists" style={{ color: plum, fontWeight: 700 }}>Submit your art</a> and earn on every sale.</p>
      </div>}
  </main>;
}
