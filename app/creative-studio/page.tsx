import Link from "next/link";
import {CATEGORY_NAMES} from "../../lib/category-names";

export const metadata = {
  title: "Creative Studio | Create & Personalize Gifts | NOVÉA ODELIS",
  description: "Color online, create your own artwork, or upload a photo. Then put it on personalized clothing, mugs, ornaments, totes and more at NOVÉA ODELIS.",
};

const SHOP = "/creative-studio/products";
// Same 12 categories, same names and order as the homepage and shop.
const CATEGORIES = ["Clothing","Home","Kids","Ornaments","Accessories","Bags","Tech","Art","Pets","Candles","Stationery","Games"];

const WAYS = [
  {icon:"🎨",title:"Color a design",text:"Pick a NOVÉA coloring page and add your own colors.",cta:"Start coloring",href:"/creative-studio/gallery"},
  {icon:"✏️",title:"Create your own",text:"Start with a blank canvas: words, names, drawings.",cta:"Start creating",href:"/creative-studio/editor"},
  {icon:"📷",title:"Upload a photo",text:"Use a favorite photo, a child's drawing or your own art.",cta:"Upload",href:"/creative-studio/editor?mode=upload"},
  {icon:"▶",title:"How it works",text:"Short guides to create, save and order your design.",cta:"View guides",href:"/creative-studio/how-to"},
];

export default function CreativeStudioPage() {
  return (
    <main className="cs">
      <div className="cs-wrap">
        <nav aria-label="Breadcrumb" className="cs-crumbs">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <span aria-current="page">Creative Studio</span>
          <Link href="/my-designs" className="cs-saved">My Designs</Link>
        </nav>

        <section className="cs-hero" aria-labelledby="cs-title">
          <div>
            <h1 id="cs-title">Create it. Make it theirs.</h1>
            <p>Color, draw or upload a photo, then put it on a gift. Designing is always free. You only pay if you order.</p>
            <div className="cs-buttons">
              <Link className="cs-btn" href="/creative-studio/editor">Create a design</Link>
              <Link className="cs-btn cs-btn-outline" href={SHOP}>Shop gifts</Link>
            </div>
            <p className="cs-perks">Free customization · Free U.S. shipping</p>
          </div>
        </section>

        <section aria-labelledby="cs-ways" className="cs-section">
          <h2 id="cs-ways">Start your design</h2>
          <div className="cs-ways">
            {WAYS.map(w => (
              <Link key={w.title} href={w.href} className="cs-way">
                <span className="cs-icon" aria-hidden="true">{w.icon}</span>
                <b>{w.title}</b>
                <span>{w.text}</span>
                <span className="cs-link">{w.cta} →</span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="cs-cats" className="cs-section">
          <h2 id="cs-cats">Put it on something</h2>
          <div className="cs-cats">
            {CATEGORIES.map(c => (
              <Link key={c} href={SHOP + "?category=" + encodeURIComponent(c)}>{CATEGORY_NAMES[c] ?? c}</Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="cs-steps" className="cs-section">
          <h2 id="cs-steps">How it works</h2>
          <ol className="cs-steps">
            <li><b>Create</b><span>Make a design, color a page or upload a photo.</span></li>
            <li><b>Choose a product</b><span>Pick the item, size and color.</span></li>
            <li><b>Order</b><span>Review it and check out. We make it and ship it to you.</span></li>
          </ol>
        </section>

        <p className="cs-contact">Questions? <a href="mailto:noveaprintables@gmail.com">noveaprintables@gmail.com</a></p>
      </div>

      <style>{`
        .cs{background:#FFFFFF;color:#2B1D23;font-family:Arial,sans-serif}
        .cs a{text-decoration:none}
        .cs-wrap{max-width:1120px;margin:0 auto;padding:12px 16px 40px}
        .cs-crumbs{display:flex;align-items:center;gap:9px;font-size:14px;color:#69565e;padding:6px 0 4px}
        .cs-crumbs a{color:#652C46;font-weight:700}
        .cs-crumbs [aria-current]{font-weight:700;color:#3d3037}
        .cs-saved{margin-left:auto}
        .cs-crumbs a:hover{text-decoration:underline}
        .cs-hero{background:#F4F2F0;border-radius:18px;padding:40px 32px;margin:10px 0 28px}
        .cs-hero h1{margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;color:#652C46;font-size:clamp(32px,4.4vw,48px);line-height:1.1}
        .cs-hero p{margin:0;font-size:17px;line-height:1.55;max-width:640px;color:#4a3a41}
        .cs-buttons{display:flex;gap:12px;flex-wrap:wrap;margin:22px 0 14px}
        .cs-btn{background:#652C46;color:#FFFFFF!important;font-weight:700;padding:14px 26px;border-radius:26px;font-size:16px;display:inline-block}
        .cs-btn-outline{background:#FFFFFF;color:#652C46!important;border:2px solid #652C46;padding:12px 24px}
        .cs-perks{font-size:14px!important;font-weight:700;color:#247A43!important}
        .cs-section{margin:0 0 32px}
        .cs-section h2{font-family:Georgia,'Times New Roman',serif;color:#652C46;font-size:28px;margin:0 0 14px}
        .cs-ways{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
        .cs-way{display:flex;flex-direction:column;gap:6px;border:1px solid #E6E1DD;border-radius:14px;padding:20px;color:#3b2a31;background:#FFFFFF}
        .cs-way:hover{border-color:#652C46}
        .cs-way b{font-size:18px;color:#652C46}
        .cs-way span{font-size:15px;line-height:1.45}
        .cs-icon{font-size:28px}
        .cs-link{margin-top:auto;font-weight:700;color:#652C46}
        .cs-cats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
        .cs-cats a{display:flex;align-items:center;justify-content:center;min-height:52px;border:1px solid #E6E1DD;border-radius:12px;font-weight:700;color:#652C46;background:#FFFFFF;text-align:center;padding:8px}
        .cs-cats a:hover{border-color:#652C46;background:#F4F2F0}
        .cs-steps{list-style:none;counter-reset:s;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
        .cs-steps li{counter-increment:s;background:#F4F2F0;border-radius:14px;padding:20px;display:flex;flex-direction:column;gap:6px}
        .cs-steps li::before{content:counter(s);width:32px;height:32px;border-radius:50%;background:#652C46;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700}
        .cs-steps b{color:#652C46;font-size:17px}
        .cs-contact{text-align:center;font-size:14px;color:#652C46}
        .cs-contact a{color:#652C46;font-weight:700}
        @media (max-width:640px){.cs-hero{padding:28px 20px}}
      `}</style>
    </main>
  );
}
