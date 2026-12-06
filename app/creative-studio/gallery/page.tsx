import Link from "next/link";

export const metadata = {
  title: "Color a Design | NOVÉA Creative Studio",
  description: "Choose a free coloring design and bring it to life online.",
};

const designs = [
  {
    "name": "Butterfly Garden",
    "id": "butterfly-garden",
    "category": "Everyday",
    "image": "/freebies/downloads/butterfly-garden.png"
  },
  {
    "name": "Christmas Magic",
    "id": "christmas-magic",
    "category": "Christmas",
    "image": "/freebies/downloads/christmas-magic.png"
  },
  {
    "name": "Cozy Winter Cottage",
    "id": "cozy-winter-cottage",
    "category": "Winter",
    "image": "/freebies/downloads/cozy-winter-cottage.png"
  },
  {
    "name": "Woodland Fox",
    "id": "woodland-fox",
    "category": "Animals",
    "image": "/freebies/downloads/woodland-fox.png"
  },
  {
    "name": "Snowman Smiles",
    "id": "online-christmas-snowman",
    "category": "Christmas",
    "image": "/creative-studio/designs/online-christmas-snowman.svg"
  },
  {
    "name": "Holiday Stocking",
    "id": "online-christmas-stocking",
    "category": "Christmas",
    "image": "/creative-studio/designs/online-christmas-stocking.svg"
  },
  {
    "name": "Cozy Christmas Cocoa",
    "id": "online-christmas-cocoa",
    "category": "Christmas",
    "image": "/creative-studio/designs/online-christmas-cocoa.svg"
  },
  {
    "name": "New Year's Fireworks",
    "id": "online-nye-fireworks",
    "category": "New Year's Eve",
    "image": "/creative-studio/designs/online-nye-fireworks.svg"
  },
  {
    "name": "Midnight Party Hats",
    "id": "online-nye-party-hats",
    "category": "New Year's Eve",
    "image": "/creative-studio/designs/online-nye-party-hats.svg"
  },
  {
    "name": "New Year's City",
    "id": "online-nye-city",
    "category": "New Year's Eve",
    "image": "/creative-studio/designs/online-nye-city.svg"
  },
  {
    "name": "Peace & Hope Dove",
    "id": "online-mlk-peace",
    "category": "MLK Day",
    "image": "/creative-studio/designs/online-mlk-peace.svg"
  },
  {
    "name": "Dream Big, Be Kind",
    "id": "online-mlk-together",
    "category": "MLK Day",
    "image": "/creative-studio/designs/online-mlk-together.svg"
  }
];

export default function GalleryPage() {
  return (
    <main className="studio-gallery">
      <nav className="gallery-navigation" aria-label="Back navigation">
        <Link href="/creative-studio" className="back-link">
          ← Back to Creative Studio
        </Link>
        <Link href="/" className="back-link">
          ← Back to Shop
        </Link>
      </nav>

      <header className="gallery-heading">
        <h1>Color a Design</h1>
        <p>Choose from 12 free designs: Christmas, New Year’s Eve, MLK Day and everyday favorites.</p><p>Tap <strong>Start Coloring</strong> to fill or draw online, then put your finished art on a personalized NOVÉA product.</p>
        <p>No printing or payment needed to color. Merchandise is optional and priced separately; purchase availability depends on the product.</p>
      </header>

      <section className="gallery-grid">
        {designs.map((design) => (
          <Link
            key={design.id}
            href={`/creative-studio/editor?design=${design.id}`}
            className="design-card"
          >
            <img
              src={design.image}
              alt={design.name}
            />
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
          background: #FFFFFF;
          border: 1px solid #EADBC8;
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

        .design-card img {
          width: 100%;
          aspect-ratio: 3 / 4;
          object-fit: contain;
          background: white;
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
