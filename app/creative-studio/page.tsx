
import Link from "next/link";
import "./studio.css";

export const metadata = {
  title: "Creative Studio | Create & Personalize Gifts | NOVÉA ODELIS",
  description: "Color online, create your own artwork, or upload a photo. Explore personalized T-shirts, puzzles, ornaments, totes and other thoughtful gifts at NOVÉA ODELIS.",
};

const inspiration = [
  {
    title: "T-Shirts",
    image: "https://images.printify.com/66d81786ae1f0775ec0aef82",
    alt: "Classic crew-neck T-shirt product reference",
  },
  {
    title: "Puzzles",
    image: "https://images.printify.com/66d577f15dc25f4b0f00e7a5",
    alt: "Jigsaw puzzle product reference",
  },
  {
    title: "Ornaments",
    image: "https://images.printify.com/66d6e0d0333cb662f000fa9c",
    alt: "Ceramic ornament product reference",
  },
  {
    title: "Tote Bags",
    image: "https://images.printify.com/66cdad7e4535d849640e155b",
    alt: "Canvas tote bag product reference",
  },
];

const pathways = [
  {
    symbol: "🎨",
    title: "Color a Design",
    description: "Choose a NOVÉA coloring page and add your own colors online.",
    callToAction: "Start Coloring",
    href: "/creative-studio/gallery",
    css: "studio-path--color",
  },
  {
    symbol: "🖍️",
    title: "Create Your Own",
    description: "Begin with a blank canvas and bring your ideas to life.",
    callToAction: "Start Creating",
    href: "/creative-studio/editor",
    css: "studio-path--draw",
  },
  {
    symbol: "📷",
    title: "Upload Your Artwork",
    description: "Personalize a favorite photo, a child's drawing, or artwork you made.",
    callToAction: "Upload Artwork",
    href: "/creative-studio/editor?mode=upload",
    css: "studio-path--upload",
  },
];

export default function CreativeStudioPage() {
  return (
    <main className="novea-studio">
      <div className="studio-wrap">
        <nav className="studio-topbar" aria-label="Creative Studio navigation">
          <Link className="studio-back" href="/">← Back to NOVÉA</Link>
          <Link className="studio-saved" href="/my-designs">My Designs</Link>
        </nav>

        <section className="studio-hero" aria-labelledby="studio-hero-title">
          <div>
            <span className="studio-kicker">Welcome to NOVÉA Creative Studio</span>
            <h1 id="studio-hero-title">Imagine it. <em>Create it.</em> Make it yours.</h1>
            <p className="studio-lede">
              Color online, draw something new, or turn a favorite photo into your own creation.
              Then explore thoughtfully priced personalized gifts that bring your artwork into everyday life.
            </p>
            <div className="studio-actions">
              <Link className="studio-button studio-button-primary" href="/creative-studio/editor">
                Start Creating →
              </Link>
              <Link className="studio-button studio-button-secondary" href="/creative-studio/products">
                Shop Personalized Gifts
              </Link>
            </div>
            <p className="studio-smallprint">
              Create, color, or upload your artwork. Personalized products are sold separately.
              Sign in to save editable designs.
            </p>
          </div>

          <div className="studio-showcase" aria-label="Personalized product inspiration">
            <div className="studio-showcase-label">Your ideas can become gifts</div>
            <div className="studio-showcase-grid">
              {inspiration.map((item) => (
                <div className="studio-preview" key={item.title}>
                  <div className="studio-preview-photo">
                    <img src={item.image} alt={item.alt} loading="lazy" />
                  </div>
                  <p>{item.title}</p>
                </div>
              ))}
            </div>
            <p className="studio-showcase-note">
              Product references for inspiration. Final designs and previews depend on the selected product.
            </p>
          </div>
        </section>
      </div>

      <section className="studio-section" aria-labelledby="studio-choose-title">
        <div className="studio-wrap">
          <div className="studio-section-heading">
            <h2 id="studio-choose-title">How would you like to create?</h2>
            <p>No experience needed. Pick the way you enjoy creating most.</p>
          </div>
          <div className="studio-pathways">
            {pathways.map((path) => (
              <Link key={path.title} href={path.href} className={`studio-path ${path.css}`}>
                <span className="studio-path-icon" aria-hidden="true">{path.symbol}</span>
                <h3>{path.title}</h3>
                <p>{path.description}</p>
                <span className="studio-path-link">{path.callToAction} →</span>
              </Link>
            ))}
          </div>

          <section className="studio-gift" aria-labelledby="studio-gift-title">
            <div>
              <h3 id="studio-gift-title">Give your creativity a place in the world. 🎁</h3>
              <p>
                Turn a child's drawing, a family photo, or your own design into a thoughtful
                gift. Explore ornaments, T-shirts, totes, puzzles, and more.
              </p>
            </div>
            <Link className="studio-button studio-button-primary" href="/creative-studio/products">
              Explore Personalized Gifts →
            </Link>
          </section>
        </div>
      </section>

      <section className="studio-steps-section" aria-labelledby="studio-how-title">
        <div className="studio-wrap">
          <div className="studio-section-heading">
            <h2 id="studio-how-title">From idea to keepsake</h2>
            <p>Three simple steps to make something uniquely yours.</p>
          </div>
          <div className="studio-steps">
            <div className="studio-step">
              <span className="studio-step-number">1</span>
              <h3>Create or upload</h3>
              <p>Make a design, color a picture, or use artwork you already love.</p>
            </div>
            <div className="studio-step">
              <span className="studio-step-number">2</span>
              <h3>Choose a product</h3>
              <p>Explore personalized gifts and preview how your artwork could look.</p>
            </div>
            <div className="studio-step">
              <span className="studio-step-number">3</span>
              <h3>Review and order</h3>
              <p>Check the selected design, product options, and total before paying.</p>
            </div>
          </div>
        </div>
      </section>

      <p className="studio-bottom">Your creativity. Your colors. Your imagination. ♡</p>
      <p style={{textAlign:"center",fontSize:14,padding:"0 18px 28px",margin:0,color:"#652C46"}}>
        Contact Us: <a href="mailto:noveaprintables@gmail.com" style={{textDecoration:"underline",color:"inherit"}}>noveaprintables@gmail.com</a>
      </p>
    </main>
  );
}
