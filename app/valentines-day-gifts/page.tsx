import type { Metadata } from "next";
import ValentineBoxes from "./ValentineBoxes";
import MyValentineProducts from "./MyValentineProducts";

export const metadata: Metadata = {
  title: "Personalized Valentine's Day Gifts | NOVÉA ODELIS",
  description: "Personalized Valentine's gifts for her, for him and for kids: mugs, shirts, totes, ornaments and more with your photo, name or colored design.",
  alternates: { canonical: "https://noveaodelis.com/valentines-day-gifts" },
};

const SHOP = "/creative-studio/products";
const plum = "#652C46";
export default function ValentinesPage() {
  return <main style={{ maxWidth: 1100, margin: "0 auto", padding: "36px 20px 60px", color: "#2B1D23", fontFamily: "Arial, Helvetica, sans-serif" }}>
    <section style={{ background: "#F7EEF1", borderRadius: 18, padding: "30px 24px", textAlign: "center", marginBottom: 28 }}>
      <svg width="44" height="40" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21s-8.5-5.3-10.7-10.2C-.4 6.6 2.4 2 6.6 2 9 2 10.8 3.4 12 5.2 13.2 3.4 15 2 17.4 2c4.2 0 7 4.6 5.3 8.8C20.5 15.7 12 21 12 21z" fill={plum} /></svg>
      <h1 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 40, margin: "8px 0 8px" }}>Valentine&apos;s gifts they&apos;ll keep</h1>
      <p style={{ fontSize: 17, lineHeight: 1.6, margin: "0 auto 18px", maxWidth: 640 }}>
        Add a photo, a name, or one of our Valentine designs. Every gift is made just for them.
        Because each one is made to order, order early.</p>
      <a href={SHOP} style={{ background: plum, color: "#fff", textDecoration: "none", borderRadius: 24, padding: "12px 24px", fontWeight: 700, display: "inline-block" }}>Shop all gifts</a>
    </section>
    <ValentineBoxes />
    {/* Owner 12/28: her own Valentine products; no coloring pages on this page. */}
    <MyValentineProducts />
  </main>;
}
