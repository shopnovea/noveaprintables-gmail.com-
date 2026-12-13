"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const homeSections = [
  {
    id: "creative-studio",
    eyebrow: "CREATE • PERSONALIZE • SHOP",
    title: "Creative Studio",
    description: "Make something uniquely yours. Create and color online for free, or choose a product and personalize it with your artwork or photos.",
    color: "#EADCE5",
    emoji: "🎨",
    links: [
      {label: "Color a Design", href: "/creative-studio/gallery"},
      {label: "Create Your Own", href: "/creative-studio/editor"},
      {label: "Upload Your Artwork", href: "/creative-studio/editor?mode=upload"},
      {label: "How To", href: "/creative-studio/how-to"},
      {label: "Shop Personalized Products", href: "/creative-studio/products"},
    ],
  },
  {
    id: "printables-calendars",
    eyebrow: "PRINT AT HOME",
    title: "Printables & Calendars",
    description: "Find free printable pages, activities, coloring collections and calendars in one place.",
    color: "#EEE5D8",
    emoji: "📅",
    links: [
      {label: "Free Printables", href: "/free-printables"},
      {label: "Coloring Printables", href: "/coloring-pages"},
      {label: "Activity Center", href: "/activity-center"},
      {label: "Cursive Worksheets", href: "/cursive-writing-practice"},
      {label: "Calendar", href: "/calendars"},
    ],
  },
];

export default function Home() {
  const [accountLabel, setAccountLabel] = useState("SIGN IN");
  const [selectedHomeLink,setSelectedHomeLink]=useState("");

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
      YOUR IDEAS ✦ MADE PERSONAL
      </div>

      <header className="header">
        <a href="#home" className="logo" aria-label="NOVÉA ODELIS Printables"><span className="logo-name">NOVÉA ODELIS</span><span className="logo-subtitle">PRINTABLES</span></a>
        <p className="brand-tagline">Beautifully Personal. Refreshingly Affordable.</p>

        <nav aria-label="Main navigation">
          {[
            {href:"/activity-center",label:"ACTIVITY CENTER",tone:"sage"},
            {href:"/calendars",label:"CALENDAR",tone:"peach"},
            {href:"/coloring-pages",label:"COLORING PAGES",tone:"blue"},
            {href:"/creative-studio",label:"CREATIVE STUDIO",tone:"mauve"},
            {href:"/creative-studio/products",label:"SHOP GIFTS",tone:"peach"},
            {href:"/pricing",label:"PRICING",tone:"linen"},
            {href:"#about",label:"ABOUT",tone:"sage"},
            {href:"/free-printables",label:"FREE PRINTABLES",tone:"blue"},
            {href:"/my-designs",label:accountLabel === "SIGN IN" ? "LOG IN" : accountLabel,tone:"mauve"},
          ].map(link=>(
            <a key={link.href} href={link.href} data-tone={link.tone}
              data-selected={selectedHomeLink===link.href?"true":"false"}
              onClick={()=>setSelectedHomeLink(link.href)}>{link.label}</a>
          ))}
          {accountLabel !== "SIGN IN" && (
            <button type="button" className="account-sign-out" onClick={signOut} disabled={signingOut}>
              {signingOut ? "SIGNING OUT…" : "SIGN OUT"}
            </button>
          )}
        </nav>
        {signOutError && <p role="alert">{signOutError}</p>}
      </header>

      <section className="keepsake-feature" aria-labelledby="keepsake-headline">
        <span className="keepsake-kicker">A PLACE TO CREATE AND PERSONALIZE</span>
        <h1 id="keepsake-headline">Create Your Own Art. <em>Make It a Gift.</em></h1>
        <p>Color online, make your own art or add a favorite photo. Choose a personalized gift or a printable whenever you're ready.</p>
        <div className="keepsake-choices">
          <a href="/creative-studio" className="keepsake-link hero-studio-link">Create a Design</a>
          <a href="/creative-studio/products" className="keepsake-link hero-shop-link">Shop Personalized Products</a>
          <a href="/my-designs" className="keepsake-link keepsake-link-outline account-hero-link">
            {accountLabel === "SIGN IN" ? "Log In / Create Account" : "My Account / My Designs"}
          </a>
        </div>
      </section>

      <section className="home-pathways" id="explore" aria-labelledby="explore-title">
        <h2 id="explore-title">What would you like to make?</h2>
        <div className="home-pathways-grid">
          {homeSections.map((section) => (
            <article className={section.id === "printables-calendars" ? "home-pathway printable-pathway" : "home-pathway featured-pathway"} id={section.id} key={section.id}>
              <div className="home-pathway-symbol" style={{ backgroundColor: section.color }} aria-hidden="true">{section.emoji}</div>
              <div className="home-pathway-content">
                <span className="home-pathway-eyebrow">{section.eyebrow}</span>
                <h3>{section.title}</h3>
                <p>{section.description}</p>
                <div className="home-pathway-links">
                  {section.links.map((link, index) => (
                    <a key={link.href} href={link.href} className={index === 0 ? "home-pathway-primary" : "home-pathway-secondary"}
                      data-selected={selectedHomeLink===link.href?"true":"false"}
                      data-tone={["mauve","blue","sage","peach"][index%4]}
                      onClick={()=>setSelectedHomeLink(link.href)}>
                      {link.label}
                    </a>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="home-order-note">Coloring and creating online are free. Shop personalized gifts or printable downloads when you choose. Eligible personalized products include <span className="novea-free-shipping-text">FREE U.S. SHIPPING</span>.</p>
      </section>

      <footer>
        <a href="#home" className="logo" aria-label="NOVÉA ODELIS Printables"><span className="logo-name">NOVÉA ODELIS</span><span className="logo-subtitle">PRINTABLES</span></a>
        <section className="about" id="about">
          <h2>Inspired by Life. <em>Created with Love.</em></h2>
          <p>At NOVÉA ODELIS, we believe the little things make a beautiful difference. Create and color online for free, explore personalized gifts, and find creativity for every age, season and chapter of life.</p>
          <div className="about-heart" aria-hidden="true">♡</div>
        </section>
        <div className="footer-policies" role="navigation" aria-label="Website policies">
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms-of-use">Terms of Use</a>
          <a href="/refund-policy">Refund Policy</a>
        </div>
        <p className="footer-questions"><strong>QUESTIONS</strong><br />
          <a href="mailto:noveaprintables@gmail.com">noveaprintables@gmail.com</a>
        </p>
        <small className="footer-copyright">© 2026 NOVÉA ODELIS PRINTABLES. ALL RIGHTS RESERVED.</small>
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

        .footer-copyright {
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
        .announcement, .hero-note, .category, .preview-label, .footer-copyright { font-size: .875rem; letter-spacing: .05em; }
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
        .header nav { justify-content: center; gap: 8px; width: 100%; order: 3; }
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
        /* A single, clearly grouped homepage directory replaces repeated promotions. */
        main .home-pathways { max-width: 1180px; margin: 12px auto 38px; padding: 0 20px; scroll-margin-top: 24px; }
        main .home-pathways > h2 { font-family: Georgia, serif; text-align: center; font-weight: 400; font-size: clamp(1.5rem, 3vw, 2rem); margin: 8px 0 20px; color: #652C46; }
        main .home-pathways-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; align-items: stretch; }
        main .home-pathway { display: flex; flex-direction: column; overflow: hidden; min-width: 0; background: #FFFFFF; border: 1px solid #E6D5D1; border-radius: 18px; box-shadow: 0 5px 20px #652C4609; }
        main .home-pathway-symbol { display: grid; place-items: center; font-size: 2.9rem; height: 86px; }
        main .home-pathway-content { display: flex; flex-direction: column; flex: 1; padding: 18px 20px 22px; }
        main .home-pathway-eyebrow { color: #80546B; font-size: .71rem; font-weight: 800; letter-spacing: .13em; }
        main .home-pathway h3 { color: #652C46; font: 400 clamp(1.35rem, 2vw, 1.65rem)/1.25 Georgia,serif; margin: 9px 0 12px; }
        main .home-pathway p { font-size: .94rem; line-height: 1.55; margin: 0 0 18px; color: #492D35; flex: 1; }
        main .home-pathway-links { display: flex; flex-direction: column; gap: 9px; align-items: stretch; }
        main .home-pathway-links a { display: block; border-radius: 24px; padding: 11px 13px; text-align: center; font-size: .88rem; font-weight: 700; line-height: 1.35; }
        main .home-pathway-primary { color: #FFF7ED; background: #652C46; }
        main .home-pathway-primary:hover { background: #854260; }
        main .home-pathway-secondary { color: #652C46; background: #FFF7ED; border: 1px solid #DECBB3; }
        main .home-pathway-secondary:hover { background: #EADBC8; }
        main .home-order-note { text-align: center; font-size: .85rem; line-height: 1.5; color: #765E65; margin: 17px auto 0; }
        @media (max-width: 850px) { main .home-pathways-grid { grid-template-columns: repeat(2,minmax(0,1fr)); } }
        @media (max-width: 600px) { main .home-pathways-grid { grid-template-columns: 1fr; gap: 13px; } main .home-pathways { padding: 0 14px; margin-bottom: 24px; } main .home-pathway-symbol { height: 72px; } main .home-pathway-content { padding: 15px 18px 18px; } }
        /* Make account access easy to find without crowding the primary navigation. */
        .header nav a.account-nav-link {
          background: #652C46;
          color: #FFF7ED;
          font-weight: 700;
        }
        .header nav a.account-nav-link:hover,
        .header nav a.account-nav-link:focus-visible {
          background: #854260;
          color: #FFFFFF;
        }
        main .keepsake-choices .account-hero-link {
          background: #FFFFFF;
          color: #652C46;
          border: 1px solid #BA95A6;
          box-sizing: border-box;
        }
        main .keepsake-choices .account-hero-link:hover {
          background: #F5EDE3;
          color: #652C46;
        }
        .header nav .account-sign-out { background: #EADBC8; color: #652C46; border: 0; border-radius: 30px; padding: 10px 18px; text-align: center; min-height: 44px; font: inherit; font-size: .875rem; letter-spacing: inherit; cursor: pointer; }
        .header nav .account-sign-out:hover { background: #DECBB3; }
        .header nav .account-sign-out:disabled { opacity: .6; cursor: wait; }
        @media (max-width: 480px) { .header nav .account-sign-out { padding: 10px 12px; } }

        /* One Creative Studio entry; product shopping stays inside the studio. */
        .header nav a.featured-nav-studio, .header nav a.featured-nav-gifts {
          font-weight:800;border:1px solid #C7ADB9;box-shadow:none;
          background:#FFFDFB;color:#652C46;
        }
        .header nav a.featured-nav-studio:hover,
        .header nav a.featured-nav-gifts:hover {background:#F7F0F3;color:#652C46;}
        /* One unified navigation style, including account controls.
           Selected destinations are underlined, never color-filled. */
        .header nav a,
        .header nav a.featured-nav-studio,
        .header nav a.featured-nav-gifts,
        .header nav a.account-nav-link,
        .header nav button.account-sign-out {
          box-sizing: border-box;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 44px;
          padding: 10px 12px;
          border: 1px solid #C7ADB9;
          border-radius: 30px;
          background: #FFFDFB;
          color: #652C46;
          font-size: .875rem;
          font-weight: 750;
          letter-spacing: .045em;
          line-height: 1.35;
          text-align: center;
          text-decoration: none;
          box-shadow: none;
        }
        .header nav a:hover,
        .header nav a.featured-nav-studio:hover,
        .header nav a.featured-nav-gifts:hover,
        .header nav a.account-nav-link:hover,
        .header nav button.account-sign-out:hover {
          background: #F7F0F3;
          color: #652C46;
          border-color: #A9879A;
        }
        .header nav a[aria-current="page"],
        main#home:has(#about:target) .header nav a[href="#about"] {
          background: #FFFDFB;
          color: #652C46;
          text-decoration: underline;
          text-decoration-thickness: 2px;
          text-underline-offset: 5px;
          box-shadow: none;
        }
        @media (max-width:480px) {
          .header nav a,
          .header nav a.featured-nav-studio,
          .header nav a.featured-nav-gifts,
          .header nav a.account-nav-link,
          .header nav button.account-sign-out {
            padding: 10px 12px;
            min-height: 44px;
          }
        }
        main .keepsake-feature {
          max-width: 1130px;
          padding: 34px 24px 29px;
          margin: 20px auto 12px;
          border-radius: 22px;
          background: linear-gradient(125deg,#F2E5EC 0%,#FFF8F2 50%,#E8F0F7 100%);
          border: 1px solid #E4CAD7;
        }
        main .keepsake-feature h1 { font-size: clamp(1.95rem,4vw,3.3rem); }
        main .keepsake-link.hero-shop-link,
        main .keepsake-link.hero-studio-link {
          background:#FFFDFB;color:#652C46;border:1px solid #BDA8B0;box-shadow:none;
        }
        main .keepsake-link.hero-shop-link:hover,
        main .keepsake-link.hero-studio-link:hover{background:#F7EDF1;color:#652C46;}
        main .home-pathways-grid { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 19px; }
        main .home-pathway.featured-pathway {
          border: 2px solid #D4B5C4;
          box-shadow: 0 10px 26px #652C4616;
        }
        main #creative-studio { background: #FBF4F8; border-color: #D9B8CC; }
        main .home-pathway.featured-pathway .home-pathway-symbol { height: 105px; font-size: 3.6rem; }
        main .home-pathway.featured-pathway h3 {
          font-size: clamp(1.65rem,2.6vw,2.1rem);
          font-weight: 600;
          margin: 9px 0 12px;
        }
        main .home-pathway.featured-pathway .home-pathway-primary {
          padding: 15px 18px;
          font-size: 1rem;
        }
        main #creative-studio .home-pathway-primary { background: #652C46; }
        main #creative-studio .home-pathway-primary:hover { background: #502039; }
        main .home-pathway.printable-pathway {
          grid-column:auto;background:#E5F1EA;border:2px solid #79A793;
          box-shadow:0 10px 26px #1D645516;
        }
        main .home-pathway.printable-pathway .home-pathway-symbol {
          height:105px;font-size:3.6rem;background:#C9E2DB!important;
        }
        main .home-pathway.printable-pathway .home-pathway-content{padding:18px 20px 22px;}
        main .home-pathway.printable-pathway h3{
          font-size:clamp(1.65rem,2.6vw,2.1rem);font-weight:600;margin:9px 0 12px;
        }
        main .home-pathway.printable-pathway p{margin:0 0 18px;}
        main .home-pathway.printable-pathway .home-pathway-links{display:flex;flex-direction:column;gap:9px;}
        main .home-pathway.printable-pathway .home-pathway-primary{padding:15px 18px;font-size:1rem;}
        @media(min-width:701px) and (max-width:1000px){
          main .home-pathways-grid{grid-template-columns:repeat(2,minmax(0,1fr));}
          main .home-pathway.printable-pathway{grid-column:auto;}
          main .home-pathway.printable-pathway .home-pathway-links{
            display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
          }
        }
        @media (max-width: 700px) {
          main .keepsake-feature { margin: 12px 14px; padding: 22px 16px; }
          main .home-pathways-grid { grid-template-columns: 1fr; }
          main .home-pathway.printable-pathway { grid-column: auto; }
          main .home-pathway.featured-pathway .home-pathway-symbol { height: 76px; font-size: 2.9rem; }
          main .home-pathway.printable-pathway .home-pathway-links {
            display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
          }
        }
        @media (max-width: 390px) {
          main .home-pathway.printable-pathway .home-pathway-links { grid-template-columns: 1fr; }
        }
        /* Consistent NOVÉA wordmark: protect accents, spacing, and mobile fit. */
        .header .logo, footer .logo {
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: fit-content;
          max-width: 100%;
          margin-inline: auto;
          color: #652C46;
          overflow-wrap: normal;
          text-decoration: none;
          line-height: 1.14;
        }
        .header .logo-name, footer .logo-name {
          display: block;
          font-family: Georgia, "Times New Roman", serif;
          font-weight: 600;
          font-size: clamp(1.5rem, 4vw, 3.15rem);
          letter-spacing: .025em;
          white-space: nowrap;
          text-align: center;
        }
        .header .logo-subtitle, footer .logo-subtitle {
          display: block;
          font-family: Arial, Helvetica, sans-serif;
          font-size: clamp(.66rem, 1.3vw, .85rem);
          font-weight: 700;
          letter-spacing: .24em;
          text-align: center;
          white-space: nowrap;
          margin-top: 8px;
        }
        .header .logo-subtitle { display: flex; }
        .footer-copyright {
          display: block;
          font-family: Arial, Helvetica, sans-serif;
          font-size: .78rem;
          letter-spacing: .04em;
          line-height: 1.5;
        }
        @media(max-width: 600px) {
          .header .logo-name, footer .logo-name {
            font-size: clamp(1.45rem, 7vw, 2.35rem);
            letter-spacing: .015em;
          }
          .header .logo-subtitle, footer .logo-subtitle {
            font-size: .72rem;
            letter-spacing: .2em;
          }
          .header .logo { max-width: calc(100vw - 28px); }
          .header .pinterest-header { position: static; }
        }
      
        /* Pastel rounded link circles, like the printable collections. */
        main#home .header nav { gap: 8px; align-items: center; }
        main#home .header nav a {
          border-radius: 999px !important;
          border: 1px solid #d7c7ce !important;
          padding: 10px 16px !important;
          min-height: 42px;
          display: inline-flex;align-items:center;justify-content:center;
          background: #F3E6EA !important;color:#572C45 !important;
          font-size: .84rem !important;line-height:1.25 !important;
          font-weight:700 !important;letter-spacing:.025em !important;
          text-align:center; text-decoration: none !important;
          box-shadow:none !important;
          transition:background .15s ease,color .15s ease;
        }
        main#home .header nav a[data-tone="sage"] { background:#DCEBE1 !important; border-color:#C3D9CB !important; }
        main#home .header nav a[data-tone="peach"] { background:#F5E3D9 !important; border-color:#E3CDC0 !important; }
        main#home .header nav a[data-tone="blue"] { background:#DEEBF5 !important; border-color:#C5D7E5 !important; }
        main#home .header nav a[data-tone="mauve"] { background:#EADFE9 !important; border-color:#DBC9D9 !important; }
        main#home .header nav a[data-tone="linen"] { background:#EEE4D7 !important; border-color:#DECDBB !important; }
        main#home .header nav a:hover,
        main#home .header nav a[data-selected="true"],
        main#home .header nav a:active {
          background:#652C46 !important;color:white !important;border-color:#652C46 !important;
          text-decoration:underline !important;text-decoration-thickness:2px !important;
          text-underline-offset:4px !important;
        }
        main#home .home-pathway-links a {
          color:#542B43 !important;background:#E9DDE8 !important;
          border:1px solid #D6C5D1 !important;border-radius:999px !important;
          text-decoration:none !important; transition:background .15s ease,color .15s ease;
        }
        main#home .home-pathway-links a[data-tone="blue"] {background:#DEEBF5 !important;border-color:#C6D8E6 !important}
        main#home .home-pathway-links a[data-tone="sage"] {background:#DCEBE1 !important;border-color:#C4D9CB !important}
        main#home .home-pathway-links a[data-tone="peach"] {background:#F5E3D9 !important;border-color:#E3CDC0 !important}
        main#home .home-pathway-links a:hover,
        main#home .home-pathway-links a[data-selected="true"],
        main#home .home-pathway-links a:active {
          background:#652C46 !important;color:#fff !important;border-color:#652C46 !important;
          text-decoration:underline !important;text-decoration-thickness:2px !important;
          text-underline-offset:4px !important;
        }
        main#home .header nav a:focus-visible,main#home .home-pathway-links a:focus-visible {
          outline:3px solid #652C46;outline-offset:3px;
        }

        /* Match Free Printables navigation exactly: one warm linen color for
           every homepage tab, white selection and plum underline. */
        main#home .header nav a,
        main#home .header nav a[data-tone] {
          background: #EADBC8 !important;
          color: #652C46 !important;
          border: 1px solid transparent !important;
          border-radius: 999px !important;
          box-shadow: none !important;
          font-weight: 600 !important;
          text-decoration: none !important;
        }
        main#home .header nav a:hover,
        main#home .header nav a[data-selected="true"],
        main#home .header nav a[aria-current="page"],
        main#home .header nav a:active {
          background: #FFFDFB !important;
          color: #652C46 !important;
          border-color: transparent !important;
          text-decoration: underline !important;
          text-decoration-color: #652C46 !important;
          text-underline-offset: 4px !important;
          text-decoration-thickness: 1.5px !important;
        }
`}</style>
    </main>
  );
}
