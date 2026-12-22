import type { Metadata } from "next";
import { AGREEMENT, AGREEMENT_VERSION } from "../../../lib/artist-agreement";

export const metadata: Metadata = {
  title: "Artist Agreement | NOVÉA ODELIS",
  description: "The terms for artists who submit original pictures to NOVÉA ODELIS.",
  alternates: { canonical: "/artists/agreement" },
};

export default function ArtistAgreementPage() {
  return <main style={{ maxWidth: 760, margin: "0 auto", padding: "36px 20px 60px", color: "#2B1D23", lineHeight: 1.65 }}>
    <p><a href="/artists" style={{ color: "#652C46" }}>← Submit your art</a></p>
    <h1 style={{ fontFamily: "Georgia, serif", color: "#652C46" }}>NOVÉA ODELIS Artist Agreement</h1>
    <p style={{ fontSize: 14, color: "#604f55" }}>Version {AGREEMENT_VERSION}</p>
    {AGREEMENT.map(s => <section key={s.h}>
      <h2 style={{ fontFamily: "Georgia, serif", color: "#652C46", fontSize: 20, marginTop: 26 }}>{s.h}</h2>
      {s.p.map((t, i) => <p key={i} style={{ margin: t.startsWith("•") ? "2px 0 2px 14px" : "8px 0" }}>{t}</p>)}
    </section>)}
  </main>;
}
