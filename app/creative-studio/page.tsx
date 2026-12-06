import Link from "next/link";
import "./studio.css";

export const metadata = {
  title: "Creative Studio | NOVÉA ODELIS",
  description: "Create, color and upload your artwork online for free, then explore personalized gifts. Make something yours in NOVÉA Creative Studio.",
};

const ways = [
  {
    number: "01",
    title: "Color a design",
    description: "Choose a NOVÉA coloring page and fill it with your own colors.",
    href: "/creative-studio/gallery",
    action: "Start coloring",
    symbol: "◉",
  },
  {
    number: "02",
    title: "Start with a blank canvas",
    description: "Draw, add text, and turn your ideas into something original.",
    href: "/creative-studio/editor",
    action: "Open the editor",
    symbol: "✳",
  },
  {
    number: "03",
    title: "Upload your own",
    description: "Make something with a photo, a child's drawing, or your artwork.",
    href: "/creative-studio/editor?mode=upload",
    action: "Upload artwork",
    symbol: "↥",
  },
];

const gifts = [
  { name: "T-Shirts", photo: "https://images.printify.com/66d81786ae1f0775ec0aef82", subtitle: "Wear your design" },
  { name: "Puzzles", photo: "https://images.printify.com/66d577f15dc25f4b0f00e7a5", subtitle: "Make a memory" },
  { name: "Ornaments", photo: "https://images.printify.com/66d6e0d0333cb662f000fa9c", subtitle: "Celebrate a moment" },
  { name: "Tote Bags", photo: "https://images.printify.com/66cdad7e4535d849640e155b", subtitle: "Carry your creativity" },
];

export default function CreativeStudioPage() {
  return (
    <main className="novea-modern-studio">
      <header className="ns-header">
        <Link className="ns-logo" href="/">NOVÉA<span>.</span><small>ODELIS</small></Link>
        <nav className="ns-header-links" aria-label="Creative Studio navigation">
          <Link className="ns-header-current" href="/creative-studio" aria-current="page">Creative Studio</Link>
          <Link href="/creative-studio/products">Shop Gifts</Link>
          <Link href="/my-designs">My Designs</Link>
        </nav>
      </header>

      <section className="ns-hero" aria-labelledby="ns-hero-title">
        <div className="ns-hero-content">
          <p className="ns-eyebrow"><span className="ns-line" /> WELCOME TO YOUR CREATIVE SPACE</p>
          <h1 id="ns-hero-title">Create freely.<br /><em>Make it yours.</em></h1>
          <p className="ns-lead">
            An idea, a favorite photo, a little drawing. Start wherever you like.
            Explore a free space to create, and turn your artwork into a personalized gift if you choose.
          </p>
          <div className="ns-buttons">
            <Link href="/creative-studio/editor" className="ns-button ns-button-primary">Start Creating — Free <span aria-hidden="true">↗</span></Link>
            <Link href="/creative-studio/products" className="ns-button ns-button-outline">Explore Gifts <span aria-hidden="true">→</span></Link>
          </div>
          <p className="ns-meta">Artwork creation is free. Physical products cost extra. Sign in to save editable designs.</p>
        </div>
        <div className="ns-hero-art">
          <div className="ns-visual-title"><span /> FROM IDEA TO SOMETHING REAL</div>
          <div className="ns-visual-grid">
            <div className="ns-visual-product ns-visual-main">
              <img src="https://images.printify.com/66d81786ae1f0775ec0aef82" alt="T-shirt product reference" />
              <strong>YOUR DESIGN. YOUR STYLE.</strong>
            </div>
            <div className="ns-visual-product">
              <img src="https://images.printify.com/66d577f15dc25f4b0f00e7a5" alt="Jigsaw puzzle product reference" />
              <strong>PUZZLES</strong>
            </div>
            <div className="ns-visual-product">
              <img src="https://images.printify.com/66d6e0d0333cb662f000fa9c" alt="Ornament product reference" />
              <strong>KEEPSAKES</strong>
            </div>
          </div>
          <p className="ns-photo-note">Supplier product examples, not completed personalized designs.</p>
        </div>
      </section>

      <section className="ns-create" aria-labelledby="ns-create-title">
        <div className="ns-inner">
          <div className="ns-heading">
            <div>
              <p className="ns-eyebrow">PICK YOUR STARTING POINT</p>
              <h2 id="ns-create-title">There's no one way<br />to be creative.</h2>
            </div>
            <p>Choose whatever feels right. Each option opens a free creative tool.</p>
          </div>
          <div className="ns-way-grid">
            {ways.map((way) => (
              <Link key={way.number} href={way.href} className="ns-way">
                <span className="ns-way-top"><b>{way.number}</b><span className="ns-way-symbol" aria-hidden="true">{way.symbol}</span></span>
                <h3>{way.title}</h3>
                <p>{way.description}</p>
                <span className="ns-way-action">{way.action}<span aria-hidden="true">↗</span></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="ns-products" aria-labelledby="ns-products-title">
        <div className="ns-inner">
          <div className="ns-heading">
            <div>
              <p className="ns-eyebrow">THE PERSONALIZED GIFT SHOP</p>
              <h2 id="ns-products-title">Don't just make it.<br /><em>Keep it. Gift it.</em></h2>
            </div>
            <div className="ns-shop-copy">
              <p>Turn a child's drawing, a family photo, or something you made into a product they can hold onto.</p>
              <Link href="/creative-studio/products" className="ns-button ns-button-primary">Shop Personalized Gifts <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
          <div className="ns-gift-grid">
            {gifts.map((gift) => (
              <Link className="ns-gift-card" href="/creative-studio/products" key={gift.name}>
                <div className="ns-gift-photo"><img src={gift.photo} alt={gift.name + " product reference"} loading="lazy" /></div>
                <strong>{gift.name}<span aria-hidden="true">↗</span></strong>
                <small>{gift.subtitle}</small>
              </Link>
            ))}
          </div>
          <p className="ns-product-note">Product images are illustrative references. Personalization, options, and checkout availability depend on the selected product.</p>
        </div>
      </section>

      <section className="ns-how" aria-labelledby="ns-how-title">
        <div className="ns-inner">
          <div className="ns-heading">
            <div>
              <p className="ns-eyebrow">THE SIMPLE PROCESS</p>
              <h2 id="ns-how-title">Three steps. All yours.</h2>
            </div>
          </div>
          <div className="ns-step-grid">
            <div><span>01 / CREATE</span><h3>Make it or upload it.</h3><p>Start with a blank canvas, a coloring page, or your own art.</p></div>
            <div><span>02 / PERSONALIZE</span><h3>Find its perfect place.</h3><p>Browse products and position your artwork on the design surface.</p></div>
            <div><span>03 / REVIEW</span><h3>Make the final call.</h3><p>Check the product, design, and total before deciding to order.</p></div>
          </div>
        </div>
      </section>

      <div className="ns-finish">
        <div><strong>Made by you. Made for someone.</strong><p>Ready for your next little idea?</p></div>
        <Link href="/creative-studio/editor" className="ns-button ns-button-primary">Open the Editor <span aria-hidden="true">↗</span></Link>
      </div>
      <footer className="ns-footer">
        <span>© 2026 NOVÉA ODELIS</span>
        <div><Link href="/">Home</Link><Link href="/creative-studio/products">Personalized Gifts</Link><Link href="/privacy-policy">Privacy</Link><a href="mailto:noveaprintables@gmail.com">Contact Us: noveaprintables@gmail.com</a></div>
      </footer>
    </main>
  );
}
