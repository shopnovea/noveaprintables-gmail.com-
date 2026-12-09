import Link from "next/link";
import GalleryThumbnail from "./gallery-thumbnail";

export const metadata = {
  title: "Free Online Coloring Pages | NOVÉA Creative Studio",
  description: "Color online for free with 20 NOVÉA coloring designs, from Christmas and cozy scenes to flowers and animals. Save your artwork or explore personalized gifts.",
  alternates: { canonical: "/creative-studio/gallery" },
  openGraph: {
    title: "Free Online Coloring Pages | NOVÉA ODELIS",
    description: "Choose a coloring page, color it online for free, and make your artwork your own. Personalized gifts are optional.",
    url: "https://noveaodelis.com/creative-studio/gallery",
    type: "website",
  },
};

const designs = [
  {
    "name": "Butterfly Garden",
    "id": "butterfly-garden",
    "category": "Everyday",
    "image": "/freebies/downloads/butterfly-garden.png"
  },
  {
    "name": "Cheerful Snowman",
    "id": "cheerful-snowman-new",
    "category": "Winter",
    "image": "/api/coloring-gallery/cheerful-snowman"
  },
  {
    "name": "Christmas Bells and Blooms",
    "id": "christmas-bells-and-blooms",
    "category": "Christmas",
    "image": "/api/coloring-gallery/christmas-bells-and-blooms?v=20261207-art-refresh"
  },
  {
    "name": "Christmas Cottage",
    "id": "christmas-cottage-2026",
    "category": "Christmas",
    "image": "/creative-studio/designs/christmas-cottage-2026.webp"
  },
  {
    "name": "Christmas Fireside Cat",
    "id": "christmas-fireside-cat",
    "category": "Christmas",
    "image": "/api/coloring-gallery/christmas-fireside-cat"
  },
  {
    "name": "Christmas Magic",
    "id": "christmas-magic",
    "category": "Christmas",
    "image": "/freebies/downloads/christmas-magic.png"
  },
  {
    "name": "Christmas Snowy Cabin",
    "id": "christmas-snowy-cabin",
    "category": "Christmas",
    "image": "/api/coloring-gallery/christmas-snowy-cabin"
  },
  {
    "name": "Christmas Tree Companions",
    "id": "christmas-tree-companions",
    "category": "Christmas",
    "image": "/api/coloring-gallery/christmas-tree-companions?v=20261207-art-refresh"
  },
  {
    "name": "Christmas Woodland Friends",
    "id": "christmas-woodland-friends-2026",
    "category": "Christmas",
    "image": "/creative-studio/designs/christmas-woodland-friends-2026.webp"
  },
  {
    "name": "Cozy Cat Reading Nook",
    "id": "cozy-cat-reading-nook",
    "category": "Cozy Moments",
    "image": "/creative-studio/designs/cozy-cat-reading-nook-novea.png"
  },
  {
    "name": "Cozy Cup of Cocoa",
    "id": "cozy-cup-of-cocoa",
    "category": "Cozy Moments",
    "image": "/creative-studio/designs/cozy-cup-of-cocoa-approved.png"
  },
  {
    "name": "Cozy Winter Cottage",
    "id": "cozy-winter-cottage",
    "category": "Winter",
    "image": "/freebies/downloads/cozy-winter-cottage.png"
  },
  {
    "name": "Daisy Meadow",
    "id": "daisy-meadow",
    "category": "Nature",
    "image": "/creative-studio/designs/daisy-meadow-approved.png"
  },
  {
    "name": "Holiday Ornaments",
    "id": "holiday-ornaments",
    "category": "Christmas",
    "image": "/creative-studio/designs/holiday-ornaments-approved.png"
  },
  {
    "name": "Lighthouse by the Sea",
    "id": "lighthouse-by-the-sea",
    "category": "Seaside",
    "image": "/creative-studio/designs/lighthouse-by-the-sea-approved.png"
  },
  {
    "name": "Midnight Celebration",
    "id": "midnight-celebration",
    "category": "New Year's",
    "image": "/api/coloring-gallery/midnight-celebration?v=20261210-organic"
  },
  {
    "name": "Midnight Village Fireworks",
    "id": "midnight-village-fireworks",
    "category": "New Year's",
    "image": "/creative-studio/designs/midnight-village-fireworks-novea.png"
  },
  {
    "name": "New Year's Celebration",
    "id": "new-years-celebration-2026",
    "category": "New Year's",
    "image": "/creative-studio/designs/new-years-celebration-2026.webp"
  },
  {
    "name": "New Year's Eve Fireworks",
    "id": "new-years-eve-fireworks-2026",
    "category": "New Year's",
    "image": "/creative-studio/designs/new-years-eve-fireworks-2026.webp"
  },
  {
    "name": "Owl in the Pines",
    "id": "owl-in-the-pines",
    "category": "Woodland",
    "image": "/creative-studio/designs/owl-in-the-pines-approved.png"
  },
  {
    "name": "Seaside Escape",
    "id": "seaside-escape",
    "category": "Seaside",
    "image": "/creative-studio/designs/seaside-escape-approved.png"
  },
  {
    "name": "Snowy Holiday Bakery",
    "id": "snowy-holiday-bakery",
    "category": "Winter",
    "image": "/creative-studio/designs/snowy-holiday-bakery-novea.png"
  },
  {
    "name": "Winter Woodland Fox",
    "id": "winter-woodland-fox",
    "category": "Woodland",
    "image": "/creative-studio/designs/winter-woodland-fox-novea.png"
  },
  {
    "name": "Woodland Fox",
    "id": "woodland-fox",
    "category": "Animals",
    "image": "/freebies/downloads/woodland-fox.png"
  }
];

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
        <h1>Color a Design</h1><p><strong>24 pictures to choose from · A–Z</strong></p>
        <p>Explore 24 coloring pages, alphabetically arranged: Christmas and New Year celebrations, cozy winter moments, animals and nature. Pick a picture to color online.</p><p>Tap <strong>Start Coloring</strong> to fill or draw online, then put your finished art on a personalized NOVÉA product.</p>
        <p>No printing or payment needed to color. Merchandise is optional and priced separately; purchase availability depends on the product.</p>
      </header>

      <section className="gallery-grid">
        {designs.map((design) => (
          <Link
            key={design.id}
            href={`/creative-studio/editor?design=${design.id}`}
            className="design-card"
          >
<div className="design-art-frame">
              <GalleryThumbnail id={design.id} image={design.image} name={design.name} />
            </div>
            <span className="design-category">{design.category}</span><h2>{design.name}</h2>
            <span className="color-button">Start Coloring</span>
          </Link>
        ))}
      </section>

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

        .design-category { display: inline-block; padding: 5px 10px; margin-top: 12px; background: #F5EDE3; border-radius: 99px; font-size: 12px; color: #652C46; font-weight: 700; }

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
