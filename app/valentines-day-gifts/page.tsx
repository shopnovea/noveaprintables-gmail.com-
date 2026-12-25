import type { Metadata } from "next";
import { COLORING_DESIGNS } from "../../lib/coloring-designs";
import { READY_DESIGNS, readyImage } from "../../lib/ready-designs";
import ValentineBoxes from "./ValentineBoxes";

export const metadata: Metadata = {
  title: "Personalized Valentine's Day Gifts | NOVÉA ODELIS",
  description: "Personalized Valentine's gifts for her, for him and for kids: mugs, shirts, totes, ornaments and more with your photo, name or colored design.",
  alternates: { canonical: "https://noveaodelis.com/valentines-day-gifts" },
};

const SHOP = "/creative-studio/products";
const plum = "#652C46";
export default function ValentinesPage() {
  const valentinePages = COLORING_DESIGNS.filter(d => /valentine/i.test(d.category));
  return <main style={{ maxWidth: 1100, margin: "0 auto", padding: "36px 20px 60px", color: "#2B1D23", fontFamily: "Arial, Helvetica, sans-serif" }}>
    <section style={{ background: "#F7EEF1", borderRadius: 18, padding: "30px 24px", textAlign: "center", marginBottom: 28 }}>
      <svg width="44" height="40" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21s-8.5-5.3-10.7-10.2C-.4 6.6 2.4 2 6.6 2 9 2 10.8 3.4 12 5.2 13.2 3.4 15 2 17.4 2c4.2 0 7 4.6 5.3 8.8C20.5 15.7 12 21 12 21z" fill={plum} /></svg>
      <h1 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 40, margin: "8px 0 8px" }}>Valentine&apos;s gifts they&apos;ll keep</h1>
      <p style={{ fontSize: 17, lineHeight: 1.6, margin: "0 auto 18px", maxWidth: 640 }}>
        Add a photo, a name, or a picture you colored yourself. Every gift is made just for them.
        Because each one is made to order, order early.</p>
      <a href={SHOP} style={{ background: plum, color: "#fff", textDecoration: "none", borderRadius: 24, padding: "12px 24px", fontWeight: 700, display: "inline-block" }}>Shop all gifts</a>
    </section>
    <ValentineBoxes />
    {READY_DESIGNS.some(d => /valentine/i.test(d.category)) && <section style={{ marginTop: 30 }}>
      <h2 style={{ fontFamily: "Georgia, serif", color: plum, margin: "0 0 6px" }}>Ready to gift</h2>
      <p style={{ margin: "0 0 14px", lineHeight: 1.6 }}>Pick a finished Valentine design and put it on a mug, shirt or tote. Add a name if you like.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: 14 }}>
        {READY_DESIGNS.filter(d => /valentine/i.test(d.category)).map(d => <a key={d.id} href="/designs" style={{ textDecoration: "none", color: "#2B1D23" }}>
          <img src={readyImage(d.id)} alt={d.name} loading="lazy" style={{ width: "100%", aspectRatio: "1/1", objectFit: "contain", background: "#F4F2F0", borderRadius: 12, padding: 8, boxSizing: "border-box" }} />
          <span style={{ display: "block", fontSize: 14, fontWeight: 700, marginTop: 4 }}>{d.name}</span></a>)}
      </div>
    </section>}
    <section style={{ marginTop: 30, border: "1px solid #EADDE3", borderRadius: 16, padding: 22, background: "#FAF6F8" }}>
      <h2 style={{ fontFamily: "Georgia, serif", color: plum, margin: "0 0 6px" }}>Make it from your heart</h2>
      <p style={{ margin: "0 0 14px", lineHeight: 1.6 }}>Color a page online for free, then put it on a mug, tote or shirt. A gift no one else will have.</p>
      {valentinePages.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 12, marginBottom: 14 }}>
        {valentinePages.map(d => <a key={d.id} href={"/creative-studio/color?design=" + d.id} style={{ textDecoration: "none", color: "#2B1D23" }}>
          <img src={d.image} alt={d.name + " coloring page"} loading="lazy" style={{ width: "100%", aspectRatio: "3/4", objectFit: "contain", background: "#fff", borderRadius: 10, border: "1px solid #EADDE3" }} />
          <span style={{ display: "block", fontSize: 14, fontWeight: 700, marginTop: 4 }}>{d.name}</span></a>)}
      </div>}
      <a href="/creative-studio/gallery" style={{ color: plum, fontWeight: 700 }}>{valentinePages.length ? "See all coloring pages" : "Pick a page to color"}</a>
    </section>
  </main>;
}
