"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import "./home.css";

const starts = [
  { number: "01", label: "COLOR ONLINE", title: "Color a design", detail: "Pick a coloring page and make it your own, right in your browser.", link: "/creative-studio/gallery", action: "Start coloring" },
  { number: "02", label: "BLANK CANVAS", title: "Create from scratch", detail: "Bring an idea to life with the online drawing and design tools.", link: "/creative-studio/editor", action: "Open the editor" },
  { number: "03", label: "MAKE IT PERSONAL", title: "Upload your artwork", detail: "Start with a favorite photo, a child's drawing, or an original design.", link: "/creative-studio/editor?mode=upload", action: "Upload a design" },
];

const giftProducts = [
  { name: "T-Shirts", idea: "Wear your creativity", image: "https://images.printify.com/66d81786ae1f0775ec0aef82" },
  { name: "Puzzles", idea: "Piece together a memory", image: "https://images.printify.com/66d577f15dc25f4b0f00e7a5" },
  { name: "Ornaments", idea: "Make a keepsake", image: "https://images.printify.com/66d6e0d0333cb662f000fa9c" },
  { name: "Tote Bags", idea: "Carry your artwork", image: "https://images.printify.com/66cdad7e4535d849640e155b" },
];

const collections = [
  { title: "Free Printables", href: "/free-printables" },
  { title: "Coloring Pages", href: "/coloring-pages" },
  { title: "Activity Center", href: "/activity-center" },
  { title: "Calendars", href: "/calendars" },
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
      const { data, error } = await supabase.from("saved_designs")
        .select("id").eq("user_id", session.user.id).limit(1);
      if (active && current === revision && !error && data?.length) {
        setAccountLabel("MY DESIGNS");
      }
    };
    const scheduleRefresh = () => {
      ++revision;
      clearTimeout(timer);
      timer = setTimeout(() => { void refreshAccount(); }, 0);
    };
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setAccountLabel("SIGN IN");
      scheduleRefresh();
    });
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
    <main id="home" className="novea-modern-home">
      <div className="nh-announcement">
        <span>Create online for free. Make it yours.</span>
        <a href="/creative-studio">Discover Creative Studio <span aria-hidden="true">↗</span></a>
      </div>

      <header className="nh-header">
        <a className="nh-wordmark" href="/" aria-label="NOVÉA ODELIS home">NOVÉA<span className="nh-mark">.</span><small>ODELIS</small></a>
        <nav className="nh-primary-nav" aria-label="Main navigation">
          <a className="nh-nav-active" href="/creative-studio">Creative Studio</a>
          <a href="/creative-studio/products">Personalized Gifts</a>
          <a href="/creative-studio/gallery">Color Online</a>
          <a href="/free-printables">Free Printables</a>
          <details className="nh-more">
            <summary>More <span aria-hidden="true">⌄</span></summary>
            <div className="nh-more-menu">
              <a href="/coloring-pages">Coloring Pages</a>
              <a href="/activity-center">Activity Center</a>
              <a href="/calendars">Calendars</a>
              <a href="/pricing">Pricing</a>
              <a href="#about">About</a>
            </div>
          </details>
        </nav>
        <div className="nh-account">
          <a href="/my-designs">{accountLabel}</a>
          {accountLabel !== "SIGN IN" && (
            <button type="button" onClick={signOut} disabled={signingOut}>
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          )}
        </div>
      </header>
      {signOutError && <p className="nh-auth-error" role="alert">{signOutError}</p>}

      <section className="nh-hero" aria-labelledby="nh-hero-heading">
        <div className="nh-hero-copy">
          <p className="nh-overline"><span className="nh-overline-rule" /> THE CREATIVE SIDE OF NOVÉA</p>
          <h1 id="nh-hero-heading">Your ideas.<br /><em>Made real.</em></h1>
          <p className="nh-hero-lead">
            A creative space for coloring, designing, and making something personal.
            Bring your own artwork—or start from nothing—and discover what it can become.
          </p>
          <div className="nh-hero-actions">
            <a className="nh-btn nh-btn-bright" href="/creative-studio">Enter Creative Studio <span aria-hidden="true">↗</span></a>
            <a className="nh-btn nh-btn-border" href="/creative-studio/products">Shop Personalized Gifts <span aria-hidden="true">→</span></a>
          </div>
          <p className="nh-hero-note">Create for free. Physical products are purchased separately.</p>
        </div>
        <div className="nh-hero-visual" aria-label="Examples of products available to personalize">
          <div className="nh-hero-visual-label"><span className="nh-visual-orbit" /> MAKE IT YOURS</div>
          <div className="nh-visual-grid">
            <div className="nh-visual-product nh-visual-product-large">
              <img src="https://images.printify.com/66d81786ae1f0775ec0aef82" alt="T-shirt product reference for personalization" />
              <span>T-SHIRTS</span>
            </div>
            <div className="nh-visual-product">
              <img src="https://images.printify.com/66d577f15dc25f4b0f00e7a5" alt="Puzzle product reference for personalization" />
              <span>PUZZLES</span>
            </div>
            <div className="nh-visual-product">
              <img src="https://images.printify.com/66d6e0d0333cb662f000fa9c" alt="Ornament product reference for personalization" />
              <span>ORNAMENTS</span>
            </div>
          </div>
          <p className="nh-visual-disclaimer">Supplier product examples; your artwork is added in the studio.</p>
        </div>
      </section>

      <div className="nh-ticker" aria-label="Creative Studio features">
        <span>COLOR ONLINE</span><span aria-hidden="true">✳</span>
        <span>CREATE A DESIGN</span><span aria-hidden="true">✳</span>
        <span>UPLOAD YOUR ART</span><span aria-hidden="true">✳</span>
        <span>PERSONALIZE A GIFT</span>
      </div>

      <section className="nh-section nh-starts" aria-labelledby="nh-starts-title">
        <div className="nh-section-head">
          <div><p className="nh-section-eyebrow">THE STUDIO</p><h2 id="nh-starts-title">Make something<br />your way.</h2></div>
          <p>Three simple ways to begin. No design experience needed.</p>
        </div>
        <div className="nh-start-grid">
          {starts.map((item) => (
            <a className="nh-start-card" href={item.link} key={item.number}>
              <span className="nh-start-top"><strong>{item.number}</strong><small>{item.label}</small></span>
              <span className="nh-start-icon" aria-hidden="true">{item.number === "01" ? "◉" : item.number === "02" ? "✳" : "↥"}</span>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
              <span className="nh-start-link">{item.action}<span aria-hidden="true">↗</span></span>
            </a>
          ))}
        </div>
      </section>

      <section className="nh-shop" aria-labelledby="nh-shop-heading">
        <div className="nh-shop-inner">
          <div className="nh-section-head nh-shop-header">
            <div><p className="nh-section-eyebrow">PERSONALIZED GIFTS</p><h2 id="nh-shop-heading">Something you made.<br /><em>Something they'll love.</em></h2></div>
            <div className="nh-shop-heading-right">
              <p>Children's drawings, family photos, your own creations—find a product that makes them memorable.</p>
              <a className="nh-btn nh-btn-dark" href="/creative-studio/products">Explore All Products <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <div className="nh-gift-grid">
            {giftProducts.map((gift) => (
              <a className="nh-gift-card" href="/creative-studio/products" key={gift.name}>
                <div className="nh-gift-photo"><img src={gift.image} alt={gift.name + " supplier product example"} loading="lazy" /></div>
                <span className="nh-gift-name">{gift.name}<span aria-hidden="true">↗</span></span>
                <span className="nh-gift-subtitle">{gift.idea}</span>
              </a>
            ))}
          </div>
          <p className="nh-gift-disclaimer">Product photographs are references, not previews of completed personalized orders. Product options and checkout availability vary.</p>
        </div>
      </section>

      <section className="nh-section nh-process" aria-labelledby="nh-process-heading">
        <div className="nh-section-head">
          <div><p className="nh-section-eyebrow">HOW IT WORKS</p><h2 id="nh-process-heading">From idea to yours.</h2></div>
        </div>
        <div className="nh-process-grid">
          <div><strong>01 / CREATE</strong><h3>Make or upload</h3><p>Use the free editor or bring your own artwork.</p></div>
          <div><strong>02 / PERSONALIZE</strong><h3>Choose a product</h3><p>Explore the gift shop and adjust your design to fit.</p></div>
          <div><strong>03 / ORDER</strong><h3>Review your creation</h3><p>Check the preview, product details, and total before checkout.</p></div>
        </div>
      </section>

      <section className="nh-section nh-more-creative" aria-labelledby="nh-more-heading">
        <div className="nh-section-head">
          <div><p className="nh-section-eyebrow">MORE FROM NOVÉA</p><h2 id="nh-more-heading">Keep exploring.</h2></div>
          <p>Still here for the little everyday creative moments.</p>
        </div>
        <div className="nh-collection-grid">
          {collections.map((item, index) => (
            <a href={item.href} key={item.title}><span>0{index + 1}</span><strong>{item.title}</strong><span aria-hidden="true">↗</span></a>
          ))}
        </div>
      </section>

      <footer id="about" className="nh-footer">
        <div className="nh-footer-primary">
          <div><p className="nh-footer-brand">NOVÉA<span>.</span><small> ODELIS</small></p><p>Inspired by Life. Created with Love.</p></div>
          <div className="nh-footer-links">
            <a href="/creative-studio">Creative Studio</a>
            <a href="/creative-studio/products">Personalized Gifts</a>
            <a href="/pricing">Pricing</a>
            <a href="https://www.pinterest.com/noveaodelis/" target="_blank" rel="noopener noreferrer">Pinterest ↗</a>
            <a href="https://www.instagram.com/noveaodelis/" target="_blank" rel="noopener noreferrer">Instagram ↗</a>
          </div>
        </div>
        <div className="nh-footer-bottom">
          <span>© 2026 NOVÉA ODELIS</span>
          <div><a href="/privacy-policy">Privacy</a><a href="/terms-of-use">Terms</a><a href="/refund-policy">Refunds</a></div>
          <a href="mailto:noveaprintables@gmail.com">Contact Us: noveaprintables@gmail.com</a>
        </div>
      </footer>
    </main>
  );
}
