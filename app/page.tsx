"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const products = [
  { name: "Activity Center", category: "Activity Center", emoji: "🧩", color: "#C4ACD3", href: "/activity-center" },
  { name: "Calendars", category: "Calendars", emoji: "📅", color: "#EADBC8", href: "/calendars" },
  { name: "Coloring Pages", category: "Coloring Pages", emoji: "🖍️", color: "#ADD4C6", href: "/coloring-pages" },
  { name: "Creative Studio", category: "Creative Studio", emoji: "🎨", color: "#EADCE5", href: "/creative-studio" },
  { name: "Personalized Gifts", category: "Personalized Gifts", emoji: "🎁", color: "#F3DFCA", href: "/creative-studio/products" },
  { name: "Free Printables", category: "Free Printables", emoji: "🎁", color: "#BFD3E3", href: "/free-printables" },
];

export default function Home() {
  const [accountLabel, setAccountLabel] = useState("SIGN IN");

  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  async function signOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
      setAccountLabel("SIGN IN");
    } catch {
      setSignOutError("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  useEffect(() => {
    let active = true;
    let revision = 0;
    let timer: ReturnType<typeof setTimeout>;

    const refreshAccount = async () => {
      const current = ++revision;
      const { data: { session } } = await supabase.auth.getSession();
      if (!active || current !== revision) return;
      if (!session?.user) {
        setAccountLabel("SIGN IN");
        return;
      }
      setAccountLabel("MY ACCOUNT");
      const { data, error } = await supabase
        .from("saved_designs")
        .select("id")
        .eq("user_id", session.user.id)
        .limit(1);
      if (active && current === revision && !error && data?.length) {
        setAccountLabel("MY DESIGNS");
      }
    };

    const scheduleRefresh = () => {
      ++revision;
      clearTimeout(timer);
      timer = setTimeout(() => { void refreshAccount(); }, 0);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!session) setAccountLabel("SIGN IN");
        scheduleRefresh();
      }
    );
    scheduleRefresh();
    window.addEventListener("pageshow", scheduleRefresh);
    window.addEventListener("focus", scheduleRefresh);
    return () => {
      active = false;
      clearTimeout(timer);
      subscription.unsubscribe();
      window.removeEventListener("pageshow", scheduleRefresh);
      window.removeEventListener("focus", scheduleRefresh);
    };
  }, []);

  return (
    <main id="home">
      <div className="announcement">
      SHOP SMALL ✦ CREATE BIG ✦ THOUGHTFUL PRICES
      </div>

      <header className="header">
        <a href="#home" className="logo">NOVÉA ODELIS<span className="logo-subtitle">PRINTABLES</span></a>
        <p className="brand-tagline">Beautifully Personal. Refreshingly Affordable.</p>

        <nav aria-label="Main navigation">
          <a href="/activity-center">ACTIVITY CENTER</a>
          <a href="/calendars">CALENDARS</a>
          <a href="/coloring-pages">COLORING PAGES</a>
          <a href="/creative-studio">CREATIVE STUDIO</a>
          <a href="/creative-studio/products">PERSONALIZED GIFTS</a>
          <a href="/pricing">PRICING</a>
          <a href="#about">ABOUT</a>
          <a href="/free-printables">FREE PRINTABLES</a>
          <a href="/my-designs">{accountLabel}</a>
          {accountLabel !== "SIGN IN" && (
            <button type="button" className="account-sign-out" onClick={signOut} disabled={signingOut}>
              {signingOut ? "SIGNING OUT…" : "SIGN OUT"}
            </button>
          )}
        </nav>
        {signOutError && <p role="alert">{signOutError}</p>}
        <a className="pinterest-header" href="https://www.pinterest.com/noveaodelis/" target="_blank" rel="noopener noreferrer" aria-label="Follow NOVÉA on Pinterest (opens in a new tab)"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0a12 12 0 0 0-4.37 23.18c-.06-.95-.01-2.09.24-3.12l1.54-6.51s-.38-.78-.38-1.93c0-1.81 1.05-3.16 2.35-3.16 1.11 0 1.65.83 1.65 1.83 0 1.11-.71 2.78-1.08 4.32-.31 1.29.65 2.35 1.92 2.35 2.3 0 4.07-2.43 4.07-5.93 0-3.1-2.23-5.27-5.42-5.27-3.69 0-5.85 2.77-5.85 5.63 0 1.12.43 2.32.97 2.97.11.13.12.24.09.37l-.36 1.47c-.06.24-.19.29-.44.17-1.64-.76-2.66-3.16-2.66-5.09 0-4.14 3.01-7.95 8.68-7.95 4.56 0 8.1 3.25 8.1 7.59 0 4.53-2.85 8.18-6.81 8.18-1.33 0-2.58-.69-3.01-1.5l-.82 3.11c-.3 1.14-1.11 2.57-1.65 3.44A12 12 0 1 0 12 0Z"/></svg> Pinterest</a>
      </header>

      <section className="keepsake-feature" aria-labelledby="keepsake-headline">
        <span className="keepsake-kicker">CREATE SOMETHING PERSONAL</span>
        <h1 id="keepsake-headline">Your Artwork. <em>Their Favorite Gift.</em></h1>
        <p>Color online, upload a family photo or use a child's drawing. Creating is free — and when you're ready, explore thoughtfully priced gifts that make your artwork personal.</p>
        <div className="keepsake-choices">
          <a href="/creative-studio/products#budget-friendly" className="keepsake-link">Shop Affordable Gift Ideas <span aria-hidden="true">→</span></a>
          <a href="/creative-studio/gallery" className="keepsake-link keepsake-link-outline">Color Online for Free</a>
        </div>
        <div className="keepsake-examples" aria-label="Personalized gift ideas">
          <a href="/creative-studio/products">
            <img src="https://images.printify.com/66d81786ae1f0775ec0aef82" alt="T-shirt product example" loading="lazy" />
            <span>T-Shirts</span>
          </a>
          <a href="/creative-studio/products">
            <img src="https://images.printify.com/66d577f15dc25f4b0f00e7a5" alt="Jigsaw puzzle product example" loading="lazy" />
            <span>Puzzles</span>
          </a>
          <a href="/creative-studio/products">
            <img src="https://images.printify.com/66d6e0d0333cb662f000fa9c" alt="Christmas ornament product example" loading="lazy" />
            <span>Ornaments</span>
          </a>
          <a href="/creative-studio/products">
            <img src="https://images.printify.com/66cdad7e4535d849640e155b" alt="Tote bag product example" loading="lazy" />
            <span>Tote Bags</span>
          </a>
        </div>
        <p className="keepsake-samples-note">Illustrative supplier product examples — add your own artwork in the studio.</p>
      </section>


      <section aria-labelledby="novea-gift-ideas-heading" style={{maxWidth:1090,margin:"24px auto 40px",padding:"26px 24px",background:"#F5EDE3",border:"1px solid #E5D8CF",borderRadius:18,display:"flex",gap:18,alignItems:"center",justifyContent:"space-between",flexWrap:"wrap"}}>
        <div style={{flex:"1 1 320px",minWidth:0}}>
          <p style={{margin:"0 0 8px",fontSize:12,fontWeight:800,letterSpacing:2,color:"#80546B"}}>NEW · PERSONALIZED GIFT IDEAS</p>
          <h2 id="novea-gift-ideas-heading" style={{fontFamily:"Georgia,serif",fontSize:"clamp(24px,3vw,34px)",fontWeight:400,margin:"0 0 8px",color:"#652C46"}}>Make a little gift with a big meaning.</h2>
          <p style={{margin:0,lineHeight:1.6}}>Turn a photo or your free online coloring into a magnet, ornament, keychain, and more. Choose a product, add your art, and see the preview before you decide to order.</p>
        </div>
        <a href="/gift-ideas" style={{display:"inline-block",textAlign:"center",padding:"15px 24px",background:"#652C46",borderRadius:28,color:"#FFF7ED",fontWeight:700,textDecoration:"none",flex:"0 1 auto"}}>See Gift Ideas →</a>
      </section>

      <section className="shop-small-callout" aria-labelledby="shop-small-heading">
        <span className="shop-small-heart" aria-hidden="true">♡</span>
        <div>
          <h2 id="shop-small-heading">Beautifully Personal. <em>Refreshingly Affordable.</em></h2>
          <p>At NOVÉA, thoughtful gifts don't need a big budget. Color or create online for free, then choose an optional personalized keepsake at a price that makes sense to you. Product prices and shipping are shown before payment.</p>
        </div>
      </section>

      <section className="shop-section" id="shop">

        <div className="product-grid">
          {products.map((product) => (
            <article className="product" key={product.name}>
              <a href={product.href} className="product-link" aria-label={`View ${product.category}`}>
                <div className="product-art" style={{ backgroundColor: product.color }}>
                  <span className="product-emoji" aria-hidden="true">{product.emoji}</span>
                  <span className="collection-label">{product.category}</span>
                </div>
              </a>
            </article>
          ))}
        </div>



      </section>

      <footer>
        <a href="#home" className="logo">NOVÉA ODELIS<span className="logo-subtitle">PRINTABLES</span></a>
        <section className="about" id="about">
          <h2>Inspired by Life. <em>Created with Love.</em></h2>
          <p>At NOVÉA ODELIS, we believe the little things make a beautiful difference. Create and color online for free, explore personalized gifts with thoughtful prices, and find creativity for every age, season and chapter of life.</p>
          <div className="about-heart" aria-hidden="true">♡</div>
        </section>
        <a className="pinterest-footer" href="https://www.pinterest.com/noveaodelis/" target="_blank" rel="noopener noreferrer"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0a12 12 0 0 0-4.37 23.18c-.06-.95-.01-2.09.24-3.12l1.54-6.51s-.38-.78-.38-1.93c0-1.81 1.05-3.16 2.35-3.16 1.11 0 1.65.83 1.65 1.83 0 1.11-.71 2.78-1.08 4.32-.31 1.29.65 2.35 1.92 2.35 2.3 0 4.07-2.43 4.07-5.93 0-3.1-2.23-5.27-5.42-5.27-3.69 0-5.85 2.77-5.85 5.63 0 1.12.43 2.32.97 2.97.11.13.12.24.09.37l-.36 1.47c-.06.24-.19.29-.44.17-1.64-.76-2.66-3.16-2.66-5.09 0-4.14 3.01-7.95 8.68-7.95 4.56 0 8.1 3.25 8.1 7.59 0 4.53-2.85 8.18-6.81 8.18-1.33 0-2.58-.69-3.01-1.5l-.82 3.11c-.3 1.14-1.11 2.57-1.65 3.44A12 12 0 1 0 12 0Z"/></svg> Follow us on Pinterest</a>
        <p style={{textAlign:"center",margin:"10px auto 16px"}}><a href="https://www.instagram.com/noveaodelis/" target="_blank" rel="noopener noreferrer" style={{color:"#652C46",textDecoration:"underline",fontWeight:700}}>Follow NOVÉA on Instagram</a></p>
        <div className="footer-policies" role="navigation" aria-label="Website policies">
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms-of-use">Terms of Use</a>
          <a href="/refund-policy">Refund Policy</a>
        </div>
        <p className="footer-questions"><strong>QUESTIONS</strong><br />
          <a href="mailto:noveaprintables@gmail.com">noveaprintables@gmail.com</a>
        </p>
        <span>© 2026 NOVÉA ODELIS PRINTABLES. ALL RIGHTS RESERVED.</span>
      </footer>

      <style>{`
        * { box-sizing: border-box; }
        html { scroll-behavior: smooth; }

        body {
          margin: 0;
          color: #492D35;
          background: #FFF7ED;
          font-family: Arial, sans-serif;
        }

        a { text-decoration: none; color: inherit; }

        .announcement {
          text-align: center;
          padding: 11px;
          background: #EADBC8;
          font-size: 0.875rem;
          letter-spacing: 2px;
        }

        .header {
          min-height: 82px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px 7%;
          gap: 20px;
          background: #FFF7ED;
        }

        .logo {
          font-family: Georgia, serif;
          font-size: clamp(1.25rem, 3vw, 2rem);
          letter-spacing: 2px;
          max-width: 100%;
          overflow-wrap: anywhere;
          font-weight: bold;
        }

        .logo-subtitle { display: block; font-family: Arial, sans-serif; font-size: .875rem; letter-spacing: .25em; text-align: center; }

        nav {
          display: flex;
          gap: 25px;
          flex-wrap: wrap;
          font-size: 1rem;
          letter-spacing: 1px;
          font-weight: 600;
        }

        .cart, .primary-button {
          background: #492D35;
          color: #FFF7ED;
          padding: 14px 20px;
          border-radius: 30px;
          font-size: 1rem;
          letter-spacing: 1px;
          display: inline-block;
        }

        .primary-button {
          transition: background 0.2s, transform 0.2s;
        }

        .primary-button:hover {
          background: #652C46;
          transform: translateY(-2px);
        }

        .hero {
          background: #FFF7ED;
          padding: 75px 9%;
          display: grid;
          grid-template-columns: 1fr 1fr;
          align-items: center;
          gap: 45px;
          min-height: 510px;
        }

        .eyebrow {
          font-size: 1rem;
          letter-spacing: 2px;
          color: #652C46;
          font-weight: bold;
        }

        h1 {
          font-family: Georgia, serif;
          font-size: clamp(2.5rem, 5vw + 1rem, 4.2rem);
          line-height: 1.12;
          font-weight: normal;
          margin: 22px 0;
        }

        h1 em, h2 em { color: #652C46; }

        .hero p, .section-heading p, .about p {
          color: #492D35;
          line-height: 1.9;
          font-size: 1.125rem;
          max-width: 430px;
          margin-bottom: 30px;
        }

        .hero-note {
          margin-top: 23px;
          font-size: 0.875rem;
          letter-spacing: 1px;
          color: #652C46;
        }

        .hero-art {
          position: relative;
          height: 340px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .art-circle {
          position: absolute;
          width: 280px;
          height: 280px;
          border-radius: 50%;
          background: #D6B894;
          color: #652C46;
          font-size: 6.25rem;
          display: grid;
          place-items: center;
        }

        .paper {
          position: absolute;
          background: #FFF7ED;
          box-shadow: 0 15px 40px #8b718322;
          padding: 25px;
          display: flex;
          flex-direction: column;
          gap: 7px;
          width: 205px;
          transform: rotate(-8deg);
          left: 13%;
          top: 35px;
        }

        .paper-two {
          width: 145px;
          height: 185px;
          transform: rotate(10deg);
          left: auto;
          right: 4%;
          top: auto;
          bottom: 25px;
          background: #F5EDE3;
        }

        .paper span {
          font-size: 0.875rem;
          letter-spacing: 2px;
          color: #652C46;
        }

        .paper strong {
          font-family: Georgia, serif;
          font-size: 1.5rem;
          line-height: 1.2;
        }

        .paper p { font-size: 1rem; margin: 0; }

        .sparkle {
          position: absolute;
          right: 15%;
          top: 20px;
          color: #d99d49;
          font-size: 2.8125rem;
        }

        .benefits {
          display: flex;
          justify-content: space-around;
          flex-wrap: wrap;
          gap: 20px;
          padding: 25px 5%;
          background: #F5EDE3;
          font-size: 1.125rem;
          letter-spacing: 1px;
          font-weight: 600;
        }

        .shop-section { padding: 85px 8%; }

        .section-heading {
          text-align: center;
          margin-bottom: 42px;
        }

        h2 {
          font-family: Georgia, serif;
          font-size: 2.625rem;
          font-weight: normal;
          margin: 14px 0;
        }

        .section-heading p { margin: auto; }

        .product-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 22px;
        }

        .product-art {
          height: 235px;
          display: grid;
          place-items: center;
          position: relative;
          border-radius: 8px;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .collection-label {
          position: absolute;
          bottom: 15px;
          left: 8px;
          right: 8px;
          text-align: center;
          font-family: Georgia, serif;
          font-size: clamp(1.25rem, 2vw, 1.75rem);
          font-weight: 600;
          line-height: 1.3;
          color: #492D35;
        }
        .product-art .product-emoji { margin-bottom: 2rem; }

        .product-emoji { font-size: 4.5rem; }

        .preview-label {
          position: absolute;
          bottom: 15px;
          font-size: 0.875rem;
          letter-spacing: 2px;
          color: #492D35;
        }

        .product-info {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          align-items: center;
          padding: 15px 0 5px;
        }

        .category {
          font-size: 0.875rem;
          letter-spacing: 1.5px;
          color: #652C46;
        }

        .product-info h3 {
          font-family: Georgia, serif;
          font-size: 1.25rem;
          font-weight: normal;
          margin: 7px 0;
        }

        .product-info strong { font-size: 1rem; }

        .product-link { display: block; }

        .product-link:hover .product-art {
          box-shadow: 0 8px 24px #8b718333;
          transform: translateY(-3px);
        }

        .view-link {
          display: inline-block;
          margin-top: 8px;
          font-size: 1rem;
          letter-spacing: 1px;
          color: #652C46;
          font-weight: bold;
        }

        /* BUNDLE SECTION */

        .bundle-section {
          text-align: center;
          background: #FFF7ED;
          padding: 65px 25px;
          border-radius: 16px;
          margin-top: 75px;
        }

        .bundle-section h2 {
          margin: 14px 0;
        }

        .bundle-section > p {
          color: #492D35;
          line-height: 1.8;
          margin: 15px auto 30px;
          max-width: 500px;
          font-size: 1.125rem;
        }

        .bundle-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
          max-width: 950px;
          margin: 30px auto;
        }

        .bundle-card {
          border-radius: 12px;
          padding: 22px 10px;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .bundle-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px #8b718322;
        }

        .bundle-card h3 {
          font-family: Georgia, serif;
          font-weight: normal;
          font-size: 1.25rem;
        }

        .bundle-card strong {
          display: block;
          color: #652C46;
          font-size: 1.75rem;
          margin: 12px 0;
        }

        .bundle-card p {
          font-size: 0.875rem;
          color: #492D35;
        }

        .coming-soon {
          display: inline-block;
          margin-top: 8px;
          padding: 6px 10px;
          border-radius: 20px;
          background: #FFF7ED;
          color: #652C46;
          font-size: 0.875rem;
          letter-spacing: 1px;
          font-weight: bold;
        }

        .bundle-note {
          font-size: 0.875rem !important;
          color: #652C46 !important;
          margin: 22px auto 0 !important;
        }

        .about {
          background: #F5EDE3;
          text-align: center;
          padding: 75px 20px;
        }

        .about p { margin: 20px auto; }

        .about-heart {
          font-size: 2.1875rem;
          color: #652C46;
        }

        footer {
          text-align: center;
          padding: 45px 20px;
        }

        footer p {
          font-family: Georgia, serif;
          color: #492D35;
        }

        .footer-policies { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 24px; margin: 24px auto 16px; }
        .footer-policies a, .footer-questions a { color: #652C46; text-decoration: underline; text-underline-offset: .2em; display: inline-flex; align-items: center; min-height: 44px; overflow-wrap: anywhere; }
        .footer-questions { margin: 16px auto 24px; color: #652C46; }

        footer span {
          font-size: 0.875rem;
          letter-spacing: 1px;
          color: #492D35;
        }

        @media (max-width: 850px) {
          .header { flex-wrap: wrap; }

          nav {
            order: 3;
            width: 100%;
            justify-content: center;
          }

          .bundle-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 700px) {
          .hero {
            grid-template-columns: 1fr;
            padding: 55px 7%;
          }

          .hero-art { height: 300px; }

          .product-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 16px;
          }

          .product-art { height: 175px; }
          .product-info { flex-wrap: wrap; }
          h2 { font-size: 2.125rem; }

          .bundle-section {
            padding: 45px 15px;
          }
        }

        @media (max-width: 420px) {
          .product-grid { grid-template-columns: 1fr; }

          .bundle-grid {
            grid-template-columns: 1fr 1fr;
            gap: 10px;
          }

          .bundle-card {
            padding: 16px 8px;
          }

          .bundle-card h3 {
            font-size: 1.125rem;
          }

          .bundle-card strong {
            font-size: 1.5rem;
          }
        }
        body { line-height: 1.6; }
        .announcement, .hero-note, .category, .preview-label, footer span { font-size: .875rem; letter-spacing: .05em; }
        nav, .benefits, .primary-button, .view-link { font-size: 1rem; }
        nav a { padding: .5rem 0; }
        a:focus-visible, button:focus-visible { outline: 3px solid #652C46; outline-offset: 4px; }
        .paper { width: 15rem; }
        .paper-two { width: 11rem; height: auto; }
        .paper span, .paper p { font-size: .875rem; letter-spacing: .03em; }
        .hero > div, .product, .bundle-card { min-width: 0; overflow-wrap: anywhere; }
        .product-art { min-height: 11rem; }
        @media (max-width: 850px) { .hero { grid-template-columns: 1fr; } }
        @media (max-width: 480px) {
          .hero-art { height: auto; display: flex; flex-wrap: wrap; gap: 1rem; }
          .paper, .paper-two { position: relative; inset: auto; transform: none; width: 100%; }
          .art-circle, .sparkle { display: none; }
          .bundle-grid { grid-template-columns: 1fr; }
          .header { justify-content: center; }
          nav { gap: 1rem; }
        }
        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }
          *, *::before, *::after { transition: none !important; animation: none !important; }
        }

        /* Readable typography, including sections affected by global styles. */
        main .benefits, main .benefits span { font-size: 1rem !important; font-weight: 600; color: #492D35; letter-spacing: .04em; }
        main .eyebrow { font-size: 1rem !important; color: #652C46 !important; }
        main .section-heading p, main .hero p, main .about p, main .bundle-section > p { font-size: 1.125rem !important; line-height: 1.7; color: #492D35 !important; }
        main .product-info h3, main .bundle-card h3 { font-size: 1.5rem !important; line-height: 1.35; }
        main .category, main .preview-label { font-size: .875rem !important; color: #492D35 !important; letter-spacing: .04em; }
        main .view-link { font-size: 1rem !important; color: #652C46 !important; text-decoration: underline; text-underline-offset: .2em; }
        main .bundle-card p, main .bundle-note, main .coming-soon, main footer p, main footer span { font-size: 1rem !important; line-height: 1.6; }
        main h1 em, main h2 em { color: #652C46 !important; }
        main .preview-label { text-align: center; max-width: 95%; }
        main .paper p { font-size: .875rem !important; }
        @media (max-width: 600px) { main .product-grid, main .bundle-grid { grid-template-columns: 1fr; } main .benefits { display: grid; grid-template-columns: 1fr; text-align: center; } }
        /* Compact bundle cards, without changing prices or navigation. */
        main .bundle-section { padding: 32px 16px; }
        main .bundle-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); max-width: 760px; gap: 12px; margin: 20px auto; }
        main .bundle-card { padding: 12px 8px; }
        main .bundle-card h3 { font-size: 1.125rem !important; margin: 0 0 4px; }
        main .bundle-card strong { font-size: 1.5rem; margin: 4px 0; }
        main .bundle-card p { margin: 4px 0 0; }
        @media (max-width: 850px) {
          main .bundle-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); max-width: 420px; gap: 10px; }
        }
      
        /* NOVÉA ODELIS homepage branding */
        body { background: #FFF7ED; }
        .announcement { background: #EADBC8; color: #652C46; }
        .header { flex-direction: column; justify-content: center; gap: 12px; padding: 30px 5% 20px; background: #FFF7ED; border-bottom: 1px solid #DCC9B3; }
        .header .logo { color: #652C46; font-size: clamp(1.65rem, 5vw, 3.5rem); letter-spacing: .045em; text-align: center; line-height: 1.2; }
        .header .logo-subtitle { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 10px; font-size: clamp(.75rem, 2vw, 1rem); letter-spacing: .25em; }
        .header .logo-subtitle::before, .header .logo-subtitle::after { content: ''; height: 1px; width: clamp(20px, 7vw, 85px); background: #652C46; }
        .brand-tagline { font-family: Georgia, serif; font-style: italic; color: #652C46; text-align: center; margin: 0 0 8px; font-size: 1.1rem; }
        .header nav { justify-content: center; gap: 10px; width: 100%; order: 3; }
        .header nav a { background: #EADBC8; color: #652C46; border-radius: 30px; padding: 10px 18px; text-align: center; min-height: 44px; font-size: .875rem; }
        .header nav a:hover { background: #DECBB3; }
        main#home:has(#about:target) .header nav a[href="#about"] { background: #652C46; color: #FFF7ED; }
        .hero { background: #FFF7ED; }
        main h1, main h2, footer .logo { color: #652C46; }
        .primary-button { background: #652C46; }
        .benefits { background: #D6B894; }
        .bundle-section { background: #EADBC8; }
        .about { background: #BFD3E3; padding: 32px 20px; }
        main .about h2 { margin: 10px 0; line-height: 1.2; font-size: clamp(1.75rem, 4vw, 2.25rem); }
        main .about p { margin: 12px auto; max-width: 600px; }
        .about-heart { font-size: 1.75rem; }
        footer { background: #FFF7ED; }
        @media (max-width: 480px) { .header { padding: 24px 12px 16px; } .header nav { gap: 8px; } .header nav a { padding: 10px 12px; } }

        main .quick-bundles { padding: 10px 12px 12px; text-align: center; background: #FFF7ED; }
        main .quick-bundles h2 { font-size: 1.35rem; line-height: 1.2; margin: 0; }
        main .quick-bundles > p { font-size: .875rem; line-height: 1.3; margin: 3px 0 8px; }
        main .quick-bundle-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; max-width: 640px; margin: 0 auto; }
        main .quick-bundle-grid a { display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 7px; padding: 5px 2px; min-height: 112px; gap: 4px; line-height: 1.25; color: #492D35; }
        main .quick-bundle-grid span { font-size: .875rem; font-weight: 600; }
        main .quick-bundle-grid small { font-size: .75rem; }
        main .quick-bundle-grid strong { font-size: 1.2rem; color: #652C46; }
        main .quick-bundle-grid .value-label { font-weight: bold; font-size: .7rem; }
        main .quick-bundle-grid a:hover { box-shadow: 0 0 0 2px #652C46; }
        .bundle-choice { display: none; max-width: 480px; margin: 10px auto 0; padding: 10px; background: #F5EDE3; border-radius: 8px; scroll-margin-top: 12px; }
        .bundle-choice:target { display: block; }
        .bundle-choice p { margin: 0 0 8px; color: #652C46; font-weight: bold; }
        .bundle-choice a { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; margin: 4px; padding: 8px 12px; border-radius: 8px; background: #A0BBD3; color: #492D35; font-weight: bold; }
        .bundle-choice a:last-child { background: #C4ACD3; }
        main .hero { display: block; min-height: 0; padding: 18px 16px 8px; text-align: center; }
        main .hero h1 { font-size: clamp(1.6rem, 4vw, 2.5rem); margin: 0 0 6px; line-height: 1.2; }
        main .hero p { max-width: 680px; margin: 0 auto; font-size: 1rem !important; line-height: 1.4; }
        main .shop-section { padding: 16px 5% 36px; }
        main .section-heading { margin-bottom: 10px; }
        main .section-heading h2 { font-size: 1.5rem; margin: 4px 0; }
        main .section-heading .eyebrow { display: none; }
        main .section-heading p { font-size: 1rem !important; }
        main .quick-bundles { margin-bottom: 16px; }
        @media (max-width: 600px) {
          main .product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          main .product-art { height: 145px; min-height: 145px; }
          main .product-emoji { font-size: 2.7rem; }
          main .collection-label { font-size: 1rem; bottom: 10px; }
        }
        main .product-grid { grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 16px; max-width: 1200px; margin: 0 auto; }
        main .product-grid > .product { grid-column: span 2; min-width: 0; }
        main .product-art { height: 145px; min-height: 145px; }
        main .product-art .product-emoji { font-size: 3rem; margin-bottom: 1.6rem; }
        main .collection-label { font-size: clamp(1rem, 1.5vw, 1.35rem); bottom: 12px; }
        @media (max-width: 700px) {
          main .product-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
          main .product-art { height: 125px; min-height: 125px; }
          main .product-art .product-emoji { font-size: 2.5rem; }
          main .collection-label { font-size: 1rem; bottom: 10px; }
        }
        main .shop-section { padding-inline: clamp(16px, 4vw, 64px); padding-bottom: 20px; }
        main .product-grid { width: 100%; box-sizing: border-box; }
        main .about { padding: 16px 20px; min-height: 0; box-sizing: border-box; width: calc(100% - clamp(32px, 8vw, 128px)); max-width: 900px; margin: 24px auto 0; border-radius: 16px; }
        main .about .eyebrow { font-size: .75rem; margin: 0; }
        main .about h2 { font-size: clamp(1.35rem, 3vw, 1.75rem); margin: 5px 0; }
        main .about p { font-size: 1rem !important; line-height: 1.5; margin: 8px auto 0; max-width: 800px; }
        @media (max-width: 600px) {
          main .about { width: calc(100% - 24px); padding: 12px 14px; margin: 16px auto 0; }
          main .about .eyebrow { font-size: .7rem !important; letter-spacing: .06em; }
          main .about h2 { font-size: 1.2rem; line-height: 1.2; margin: 4px 0; }
          main .about p { font-size: .875rem !important; line-height: 1.4 !important; margin: 5px auto 0 !important; }
          main .about-heart { font-size: 1.25rem; line-height: 1.2; }
        }
        .header { position: relative; }
        .pinterest-header, .pinterest-footer { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; color: #BD081C; }
        .pinterest-header { position: absolute; top: 8px; right: 16px; width: auto; padding: 0 12px; border-radius: 24px; font-size: .875rem; font-weight: 600; white-space: nowrap; }
        .pinterest-footer { font-weight: 600; }
        .pinterest-header:hover, .pinterest-footer:hover { background: #F5EDE3; }
        @media (max-width: 600px) { .pinterest-header { position: static; order: 2; } }
        main .product-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; max-width: 1000px; }
        main .product-grid > .product { flex: 0 0 calc((100% - 32px) / 3); }
        @media (max-width: 700px) {
          main .product-grid { gap: 10px; }
          main .product-grid > .product { flex-basis: calc((100% - 10px) / 2); }
        }
        main#home .about { background: transparent; border: 0; border-radius: 0; box-shadow: none; padding: 8px 16px; margin: 12px auto 0; }
        main#home .about p { max-width: 680px; font-family: Arial, sans-serif; }
        main#home footer .about { margin: 16px auto 12px; width: 100%; }
        /* Compact homepage announcement, not another large product card. */
        main .keepsake-feature {
          padding: 20px 20px 12px;
          max-width: 920px;
          margin: 0 auto;
          text-align: center;
        }
        main .keepsake-feature h1 {
          font-family: Georgia, serif;
          font-size: clamp(1.3rem, 2.4vw, 1.8rem);
          line-height: 1.25;
          margin: 0 0 4px;
          font-weight: normal;
          color: #492D35;
        }
        main .keepsake-feature h1 em { color: #652C46; }
        main .keepsake-feature p {
          margin: 0 auto 8px;
          max-width: 660px;
          font-size: 1rem;
          line-height: 1.4;
          color: #492D35;
        }
        main .keepsake-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 44px;
          padding: 9px 18px;
          border-radius: 24px;
          background: #652C46;
          color: #FFF7ED;
          font-size: .95rem;
          font-weight: bold;
          transition: background .2s ease, transform .2s ease;
        }
        main .keepsake-link:hover { background: #854260; transform: translateY(-1px); }
        @media (max-width: 600px) {
          main .keepsake-feature { padding: 12px 16px 8px; }
          main .keepsake-feature p { font-size: .9rem; }
          main .keepsake-link { width: 100%; max-width: 300px; }
        }
        /* Product-focused homepage hero: gift shopping and free creation stay distinct. */
        main .keepsake-kicker { display: block; color: #652C46; font-size: .76rem; letter-spacing: .17em; font-weight: 800; margin-bottom: 10px; }
        main .keepsake-feature h1 { font-size: clamp(1.75rem, 3.3vw, 2.65rem); margin: 0 0 11px; }
        main .keepsake-feature { max-width: 1000px; padding: 32px 20px 12px; }
        main .keepsake-feature p { max-width: 710px; margin-bottom: 17px; }
        main .keepsake-choices { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
        main .keepsake-link-outline { color: #652C46; background: #FFFFFF; border: 1px solid #BA95A6; }
        main .keepsake-link-outline:hover { background: #F5EDE3; color: #652C46; }
        main .keepsake-examples { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 14px; margin: 26px auto 0; max-width: 820px; }
        main .keepsake-examples a { background: white; border: 1px solid #E6D5D1; border-radius: 14px; display: flex; flex-direction: column; align-items: center; padding: 10px 8px; color: #652C46; font-weight: 700; min-width: 0; }
        main .keepsake-examples img { width: 100%; height: 132px; object-fit: contain; }
        main .keepsake-examples span { margin-top: 5px; font-size: .87rem; }
        main .keepsake-feature .keepsake-samples-note { color: #765E65; font-size: .75rem; margin: 9px auto 0; }
        @media (max-width: 600px) {
          main .keepsake-examples { grid-template-columns: repeat(2,minmax(0,1fr)); }
          main .keepsake-examples img { height: 110px; }
          main .keepsake-choices .keepsake-link { width: 100%; max-width: 330px; }
        }
        /* NOVÉA small-business promise: clear value without unverified price comparisons. */
        main .shop-small-callout {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 18px;
          max-width: 930px;
          margin: 18px auto 6px;
          padding: 18px 28px;
          background: #F5EDE3;
          border: 1px solid #EADBC8;
          border-radius: 18px;
          text-align: left;
          color: #492D35;
        }
        main .shop-small-heart {
          flex: 0 0 auto;
          font-size: 2.9rem;
          line-height: 1;
          color: #A45F7B;
        }
        main .shop-small-callout h2 {
          margin: 0 0 5px;
          font-family: Georgia, serif;
          font-size: clamp(1.1rem, 2vw, 1.45rem);
          font-weight: 400;
          color: #652C46;
        }
        main .shop-small-callout h2 em { color: #8F5571; }
        main .shop-small-callout p {
          margin: 0;
          font-size: .92rem;
          line-height: 1.55;
        }
        @media (max-width: 700px) {
          main .shop-small-callout {
            margin: 12px 14px 6px;
            padding: 15px 17px;
            gap: 10px;
            align-items: flex-start;
          }
          main .shop-small-heart { font-size: 1.75rem; }
          main .shop-small-callout p { font-size: .86rem; }
        }
        .header nav .account-sign-out { background: #EADBC8; color: #652C46; border: 0; border-radius: 30px; padding: 10px 18px; text-align: center; min-height: 44px; font: inherit; font-size: .875rem; letter-spacing: inherit; cursor: pointer; }
        .header nav .account-sign-out:hover { background: #DECBB3; }
        .header nav .account-sign-out:disabled { opacity: .6; cursor: wait; }
        @media (max-width: 480px) { .header nav .account-sign-out { padding: 10px 12px; } }
      `}</style>
    </main>
  );
}
