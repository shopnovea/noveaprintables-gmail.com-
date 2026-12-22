import type { Metadata } from "next";
import ArtistSubmitForm from "./ArtistSubmitForm";
import { ARTIST_SHARE } from "../../lib/artist-agreement";

export const metadata: Metadata = {
  title: "Submit Your Art | NOVÉA ODELIS",
  description: "Artists: send us your original line art. If we use it, you earn on every item sold with your picture.",
  alternates: { canonical: "/artists" },
};

export default function ArtistsPage() {
  const plum = "#652C46";
  return <main style={{ maxWidth: 820, margin: "0 auto", padding: "36px 20px 60px", color: "#2B1D23" }}>
    <h1 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 38, margin: "0 0 8px" }}>Submit your art</h1>
    <p style={{ fontSize: 17, lineHeight: 1.6, margin: "0 0 22px" }}>
      Love drawing? Send us your original line art or finished color designs. If we accept it, people can color your line art,
      or put your color design straight on mugs, shirts, ornaments and more, and <b>you earn {ARTIST_SHARE} on every item sold with your accepted picture.</b>
    </p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12, margin: "0 0 26px" }}>
      {[["✏️ Send", "Upload a PNG, JPG or PDF of your drawing and sign the artist agreement."],
        ["👀 We review", "We look at every picture and email you either way."],
        ["💸 You earn", "If we accept your picture: 5% of every sale with it (at least $1.00 per item), paid every 3 months. You keep your copyright."],
        ["🖋️ You get credit", "\"Art by [your name]\" shows wherever your picture appears on our site. Prefer to stay anonymous? Just tell us."]].map(([h, t]) =>
        <div key={h} style={{ background: "#FAF6F8", border: "1px solid #EADDE3", borderRadius: 14, padding: 16 }}>
          <b style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 18 }}>{h}</b>
          <p style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.5 }}>{t}</p></div>)}
    </div>
    <h2 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 22 }}>What we&apos;re looking for</h2>
    <ul style={{ lineHeight: 1.7, margin: "0 0 26px" }}>
      <li><b>Line art for coloring:</b> black-and-white, with closed outlines (no gaps) so every area can be filled.</li>
      <li><b>Finished color designs:</b> full-color art that looks great on a mug or shirt. A see-through (transparent) background PNG is best.</li>
      <li>Drawn by you: not traced, not copied, and not made with AI image tools.</li>
      <li>No characters, logos or brands that belong to someone else.</li>
      <li>Large and sharp: at least 2400 pixels on the long side, or a PDF.</li>
    </ul>
    <ArtistSubmitForm />
  </main>;
}
