import Link from "next/link";
import FreePagesForm from "./FreePagesForm";
import { COLORING_DESIGNS } from "../../lib/coloring-designs";

export const metadata = {
  title: "Free Coloring Pages | NOVÉA ODELIS",
  description: "Get every NOVÉA printable free by email: as many coloring pages as you like, activities and puzzles, cursive worksheets and 2027 calendars. Color online for free or print at home.",
  alternates: { canonical: "/free-coloring-pages" },
};
// Seasonal picks (owner 1/1): Valentine's first, then St. Patrick's Day.
const PAGES = [
  ["puppy-love-heart-balloons","Puppy Love Balloons"],["cuddling-cats-valentine-window","Cuddling Cats by the Window"],
  ["teddy-bear-with-chocolates","Teddy Bear with Chocolates"],["valentine-bunny-bouquet","Bunny Bouquet"],
  ["lovebirds-rose-heart-wreath","Lovebirds in a Rose Wreath"],["valentine-bakery-window","Valentine Bakery Window"],
  ["floral-heart","Floral Heart"],
  ["lucky-shamrock","Lucky Shamrock"],["pot-of-gold","Pot of Gold"],["lucky-teddy-bear","Lucky Teddy Bear"],
] as const;
const plum = "#652C46";

export default function FreeColoringPages() {
  return <main style={{ maxWidth: 1000, margin: "0 auto", padding: "28px 18px 60px", color: "#3a2a31" }}>
    <section style={{ textAlign: "center", marginBottom: 26 }}>
      <h1 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 38, margin: "0 0 8px" }}>Free printables, your pick</h1>
      <p style={{ fontSize: 17, margin: "0 auto 18px", maxWidth: 620 }}>As many coloring pages as you like, plus 120 activities and puzzles, 39 cursive worksheets and five 2027 calendars. Pick what you&apos;d like, enter your email, and we&apos;ll send you a link to download them, ready to print.</p>
      <FreePagesForm />
    </section>
    <section aria-labelledby="fp-online" style={{ borderTop: "1px solid #eadde3", paddingTop: 22, textAlign: "center" }}>
      <h2 id="fp-online" style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 26, margin: "0 0 4px" }}>Or color one online right now</h2>
      <p style={{ margin: "0 0 16px" }}>No email needed. Tap a picture to color it on your screen, then put it on a mug, tote or ornament if you like.{" "}
        <Link href="/creative-studio/gallery" style={{ color: plum, fontWeight: 700 }}>See all {COLORING_DESIGNS.length} pages →</Link></p>
    </section>
    <section aria-label="Some of the free pages" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 14 }}>
      {PAGES.map(([id, name]) => <Link key={id} href={`/creative-studio/color?design=${id}`} style={{ textDecoration: "none", color: "#3a2a31",
        border: "1px solid #eadde3", borderRadius: 12, padding: 10, background: "#fff", textAlign: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/creative-studio/designs/v2/${id}.png`} alt={`${name} coloring page`} loading="lazy"
          style={{ width: "100%", aspectRatio: "3 / 4", objectFit: "contain", background: "#fff" }} />
        <div style={{ fontFamily: "Georgia, serif", color: plum, fontWeight: 700, marginTop: 6 }}>{name}</div>
        <div style={{ fontSize: 12, marginTop: 2 }}>Color online →</div>
      </Link>)}
    </section>
    <p style={{ textAlign: "center", fontSize: 13, color: "#6b5a62", marginTop: 22 }}>Free for personal use. Love your coloring? Put it on a mug, tote, ornament and more at NOVÉA ODELIS.</p>
  </main>;
}
