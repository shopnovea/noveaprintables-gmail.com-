import Link from "next/link";
import GalleryThumbnail from "./gallery-thumbnail";
import { artCredit, COLORING_DESIGNS } from "../../../lib/coloring-designs";

export const metadata = {
  title: "Free Online Coloring Pages | NOVÉA Creative Studio",
  description: `Color online for free with ${COLORING_DESIGNS.length} NOVÉA coloring pages: Valentine's, St. Patrick's Day, Christmas, Thanksgiving, flowers, ocean friends, cozy moments and more. Save your artwork or explore personalized gifts.`,
  alternates: { canonical: "/creative-studio/gallery" },
  openGraph: {
    title: "Free Online Coloring Pages | NOVÉA ODELIS",
    description: "Choose a coloring page, color it online for free, and make your artwork your own. Personalized gifts are optional.",
    url: "https://noveaodelis.com/creative-studio/gallery",
    type: "website",
  },
};

const N = COLORING_DESIGNS.length;
// Theme order (owner 12/22: grouped so 100+ pages stay easy to browse).
const ORDER = ["Valentine's", "St. Patrick's Day", "New Year's", "Christmas", "Winter", "Cozy Moments", "Thanksgiving", "Flowers", "Farm Animals", "Woodland", "Ocean Friends", "Animals", "Everyday"];
const cats = [...new Set(COLORING_DESIGNS.map(d => d.category))].sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
const slug = (c: string) => c.toLowerCase().replace(/[^a-z]+/g, "-");

export default function GalleryPage() {
  return (
    <main className="studio-gallery">
      <nav className="gallery-navigation" aria-label="Back navigation">
        <Link href="/creative-studio" className="back-link">
          Creative Studio
        </Link>
        <Link href="/" className="back-link">
          Home
        </Link>
      </nav>

      <header className="gallery-heading">
        <h1>Color a Design</h1><p><strong>{N} pictures to choose from</strong></p>
        <p>Explore {N} coloring pages: Valentine's, St. Patrick's Day, Christmas, Thanksgiving, flowers, ocean friends, cozy moments and more. Pick a picture to color online.</p><p>Tap <strong>Start Coloring</strong> to fill or draw online, then put your finished art on a personalized NOVÉA product.</p>
        <p>No printing or payment needed to color. Merchandise is optional and priced separately; purchase availability depends on the product.</p>
        <p><a href="/free-coloring-pages" style={{color:"#652C46",fontWeight:700,textDecoration:"underline"}}>🎨 Rather print? Get free coloring pages by email, as many as you like →</a></p>
      </header>

      <nav className="gallery-themes" aria-label="Jump to a theme">
        {cats.map(c => <a key={c} href={`#${slug(c)}`}>{c} <span>{COLORING_DESIGNS.filter(d => d.category === c).length}</span></a>)}
      </nav>

      {cats.map(c => (
      <section key={c} id={slug(c)} className="gallery-theme">
        <h2 className="gallery-theme-title">{c}</h2>
        <div className="gallery-grid">
        {COLORING_DESIGNS.filter(d => d.category === c).sort((a, b) => a.name.localeCompare(b.name)).map((design) => (
          <Link
            key={design.id}
            href={`/creative-studio/color?design=${design.id}`}
            className="design-card"
          >
<div className="design-art-frame">
              <GalleryThumbnail id={design.id} image={design.image} name={design.name} />
            </div>
            <h2>{design.name}</h2>{artCredit(design.id)&&<span className="design-credit" style={{display:"block",fontSize:13,fontStyle:"italic",color:"#652C46"}}>{artCredit(design.id)}</span>}
            <span className="color-button">Start Coloring</span>
          </Link>
        ))}
        </div>
      </section>
      ))}

      <style>{`
        .studio-gallery {
          max-width: 1200px;
          margin: auto;
          padding: 24px 20px 40px;
          color: #652C46;
        }

        .gallery-navigation {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px 24px;
        }

        .back-link {
          color: #652C46;
          font-weight: 600;
          text-decoration: none;
          display: inline-block;
          padding: 12px 0;
        }

        .back-link:hover {
          text-decoration: underline;
        }

        .gallery-heading {
          text-align: center;
          margin: 12px 0 28px;
        }

        .gallery-heading h1 {
          font-family: Georgia, serif;
          font-size: clamp(28px, 5vw, 40px);
          margin: 8px 0;
        }

        .gallery-heading p {
          margin: 6px 0;
          line-height: 1.5;
        }

        .gallery-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
        }

        .design-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          min-width: 0;
          width: 100%;
          overflow: hidden;
          box-sizing: border-box;
          background: #FFFFFF;
          border: 0;
          box-shadow: 0 1px 8px #652C4614;
          border-radius: 14px;
          padding: 14px;
          text-align: center;
          text-decoration: none;
          color: #652C46;
          transition: box-shadow .2s;
        }

        .design-card:hover {
          box-shadow: 0 5px 18px #652C4622;
        }

        .design-art-frame{
          position:relative;width:100%;aspect-ratio:3 / 4;
          min-width:0;overflow:hidden;background:#fff;
          display:grid;place-items:center;
        }
        .design-art-frame img{
          display:block;width:100%;height:100%;
          max-width:100%;object-fit:contain;background:#fff;
        }

        .gallery-themes { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 22px; }
        .gallery-themes a { padding: 7px 13px; border: 1px solid #e3d3da; border-radius: 99px; color: #652C46; text-decoration: none; font-weight: 700; font-size: 14px; background: #fff; }
        .gallery-themes a span { font-weight: 400; opacity: .7; }
        .gallery-theme { scroll-margin-top: 90px; margin-bottom: 30px; }
        .gallery-theme-title { font-family: Georgia, serif; font-size: 26px; margin: 8px 0 12px; color: #652C46; }
        .design-category { display: inline-block; padding: 5px 10px; margin-top: 12px; background: #F4F1EE; border-radius: 99px; font-size: 12px; color: #652C46; font-weight: 700; }

        .design-card h2 {
          font-family: Georgia, serif;
          font-size: 19px;
          margin: 14px 0;
          flex: 1;
        }

        .color-button {
          display: block;
          background: #652C46;
          color: #FFFFFF;
          border-radius: 24px;
          padding: 12px 16px;
          font-weight: 600;
          font-size: 14px;
          width: 100%;
          box-sizing: border-box;
        }

        @media (max-width: 800px) {
          .gallery-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
          }
        }

        @media (max-width: 480px) {
          .studio-gallery {
            padding: 14px 12px 28px;
          }

          .design-card {
            padding: 8px;
          }

          .design-card h2 {
            font-size: 16px;
          }

          .color-button {
            padding: 10px 6px;
            font-size: 13px;
          }

          .gallery-navigation {
            gap: 4px 16px;
            font-size: 14px;
          }
        }
      `}</style>
    </main>
  );
}
