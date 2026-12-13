
import Link from "next/link";
import "./studio.css";

export const metadata = {
  title: "Creative Studio | Create & Personalize Gifts | NOVÉA ODELIS",
  description: "Color online, create your own artwork, or upload a photo. Explore personalized T-shirts, puzzles, ornaments, totes and other thoughtful gifts at NOVÉA ODELIS.",
};

// Match the product shop's category navigation on desktop and mobile.
const giftCategories = [
  "Accessories",
  "Baby & Kids",
  "Candles",
  "Clothing",
  "Coasters",
  "Gift Wrap & Packaging",
  "Keychains",
  "Magnets",
  "Mouse Pads",
  "Ornaments",
  "Phone Cases & Accessories",
  "Puzzles",
  "Stickers",
  "Tote Bags",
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
  {
    symbol: "▶",
    title: "How To",
    description: "Learn how to create, personalize, save and order your designs.",
    callToAction: "View Tutorials",
    href: "/creative-studio/how-to",
    css: "studio-path--upload",
  },
];

export default function CreativeStudioPage() {
  return (
    <main className="novea-studio">
      <div className="studio-wrap">
        <div className="studio-topbar">
          <nav aria-label="Breadcrumb" style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",color:"#69565e",fontSize:14,fontWeight:650}}>
            <Link className="studio-back" href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" style={{color:"#49333b",fontWeight:800}}>Creative Studio</span>
          </nav>
          <Link className="studio-saved" href="/my-designs">My Designs</Link>
        </div>

        <section className="studio-hero" aria-labelledby="studio-hero-title">
          <div>
            <span className="studio-kicker">Welcome to NOVÉA Creative Studio</span>
            <h1 id="studio-hero-title">Imagine it. <em>Create it.</em> Make it yours.</h1>
            <p className="studio-lede">
              Color online, draw something new, or turn a favorite photo into your own creation.
              Then explore personalized gifts that bring your artwork into everyday life.
            </p>
            <div className="studio-actions">
              <Link className="studio-button studio-button-primary" href="/creative-studio/editor">
                Create a Design
              </Link>
              <Link className="studio-button studio-button-secondary" href="/creative-studio/products">
                Shop Personalized Products
              </Link>
            </div>
            <p className="studio-smallprint">
              Creating, coloring, and uploading are free. The prices shown in our product shop
              are for finished personalized items, not design fees. You pay only if you order.
              Sign in to save editable designs. <span className="novea-free-shipping-text">FREE U.S. SHIPPING</span> is included with eligible personalized products.
            </p>
          </div>

          <div className="studio-showcase" aria-label="Explore all personalized product categories">
            <div className="studio-showcase-label">Shop Personalized Products</div>
            <h2 style={{fontFamily:"Georgia, serif",fontSize:"clamp(1.7rem, 3vw, 2.45rem)",fontWeight:400,lineHeight:1.2,color:"#652C46",textAlign:"center",margin:"14px 0 12px"}}>
              Your art belongs on so much more.
            </h2>
            <p style={{fontSize:16,lineHeight:1.6,textAlign:"center",color:"#604F55",margin:"0 auto 22px",maxWidth:460}}>
              Choose from personalized candles, clothing, ornaments, tote bags and more. Every orderable product option is checked against its current U.S. supplier.
            </p>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:10}}>
              {giftCategories.map((category) => (
                <Link key={category}
                  href={"/creative-studio/products?category="+encodeURIComponent(category)}
                  style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:48,background:"#fffdf9",border:"1px solid #e5d5d2",borderRadius:14,padding:"14px 10px",textAlign:"center",fontSize:15,fontWeight:700,color:"#652C46",textDecoration:"none"}}>
                  {category}
                </Link>
              ))}
            </div>
            <Link className="studio-button studio-button-primary" href="/creative-studio/products" style={{display:"flex",width:"100%",marginTop:22}}>
              Shop Personalized Products
            </Link>
            <p className="studio-showcase-note" style={{fontSize:13,lineHeight:1.5}}>
              Supplier style previews are not available to order until U.S. shipping, options, and prices are confirmed.
            </p>
          </div>
        </section>
      </div>

      <section className="studio-section" aria-labelledby="studio-choose-title">
        <div className="studio-wrap">
          <div className="studio-section-heading">
            <h2 id="studio-choose-title">Create a Design</h2>
            <p>No experience needed. Pick the way you enjoy creating most.</p>
          </div>
          <div className="studio-pathways">
            {pathways.map((path) => (
              <Link key={path.title} href={path.href} className={`studio-path ${path.css}`}>
                <span className="studio-path-icon" aria-hidden="true">{path.symbol}</span>
                <h3>{path.title}</h3>
                <p>{path.description}</p>
                <span className="studio-path-link">{path.callToAction} </span>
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
              Shop Personalized Products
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
