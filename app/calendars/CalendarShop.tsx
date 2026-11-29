"use client";

import { useEffect, useState } from "react";

const months = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

const collections = [
  {
    id: "botanical",
    name: "Botanical",
    description: "Bring a little nature into your daily planning.",
    folder: "",
    suffix: "_botanical",
    color: "#ADD4C6",
  },
  {
    id: "color-your-own",
    name: "Color Your Own",
    description: "A little creativity for every month of the year.",
    folder: "color-your-own/",
    suffix: "",
    color: "#C4ACD3",
  },
  {
    id: "family",
    name: "Family Organizer",
    description: "Keep your family's days beautifully organized.",
    folder: "",
    suffix: "_family",
    color: "#EDBC91",
  },
  {
    id: "minimalist",
    name: "Minimalist",
    description: "Simple, elegant planning for everyday life.",
    folder: "minimalist/",
    suffix: "",
    color: "#EADBC8",
  },
  {
    id: "business",
    name: "Small Business",
    description: "Plan your goals, projects and business journey.",
    folder: "",
    suffix: "_business",
    color: "#A0BBD3",
  },
];

export default function Calendars() {
  const [selected, setSelected] = useState<string[]>([]);
  const prices = [0, 199, 299, 358];
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  const [restored, setRestored] = useState(false);

  useEffect(() => {
    function restoreSelection() {
      try {
        const saved: unknown = JSON.parse(sessionStorage.getItem("novea-calendar-selection-2027") || "[]");
        if (Array.isArray(saved)) {
          const valid = saved.filter((name): name is string =>
            typeof name === "string" && collections.some(item => item.name === name)
          );
          setSelected([...new Set(valid)].slice(0, 3));
        }
      } catch { /* Storage may be unavailable. */ }
      setCheckingOut(false);
      setRestored(true);
    }
    restoreSelection();
    window.addEventListener("pageshow", restoreSelection);
    return () => window.removeEventListener("pageshow", restoreSelection);
  }, []);

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem("novea-calendar-selection-2027", JSON.stringify(selected));
    } catch { /* Checkout remains available without storage. */ }
  }, [selected, restored]);


  async function checkout() {
    if (checkingOut || selected.length < 1 || selected.length > 3) return;
    setCheckingOut(true);
    setCheckoutError("");
    try {
      const selectedCalendars = selected.map(name => {
        const collection = collections.find(item => item.name === name);
        if (!collection) throw new Error("Invalid calendar selection.");
        return collection.id;
      });
      const response = await fetch("/api/calendar-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedCalendars }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.url !== "string") {
        throw new Error(data.error || "Unable to start checkout. Please try again.");
      }
      try { sessionStorage.setItem("novea-calendar-selection-2027", JSON.stringify(selected)); } catch {}
      window.location.assign(data.url);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Unable to start checkout. Please try again.");
      setCheckingOut(false);
    }
  }
  const toggle = (name: string) => setSelected(old =>
    old.includes(name) ? old.filter(item => item !== name) : old.length < 3 ? [...old, name] : old
  );
  return (
    <main className="calendar-page">
      <div className="calendar-announcement">
        A LITTLE HAPPINESS GOES A LONG WAY ✨
      </div>

      <header className="calendar-header">
        <a href="/" className="calendar-logo">
          NOVÉA ODELIS
          <span>PRINTABLES</span>
        </a>

        <p>Inspired by Life. Created with Love.</p>

        <nav aria-label="Main navigation">
          <a href="/">HOME</a>
          <a href="/coloring-pages">COLORING PAGES</a>
          <a href="/activity-center">ACTIVITY CENTER</a>
          <a href="/calendars" aria-current="page">CALENDARS</a>
          <a href="/free-printables">FREE PRINTABLES</a>
          <a href="/pricing">PRICING</a>
        </nav>
      </header>

      <div className="back-to-shop-row">
        <button className="back-to-shop" type="button" disabled={checkingOut} onClick={() => { window.location.assign("/#shop"); }}>← Back to Shop</button>
      </div>

      <section className="calendar-intro">
        <h1>2027 Printable Calendars</h1>
        <p>
          A beautiful year begins with a little planning.
          Find the perfect calendar for every chapter of your life.
        </p>
      </section>

      <section className="calendar-pricing">
        <h2>Create Your Perfect Year</h2>
        <p>Mix & Match Your Favorite Calendars</p>
        <div className="price-grid">
          {[{count: 1, color: "#ADD4C6", note: "Full-year calendar"}, {count: 2, color: "#EADBC8", note: "SAVE 25%"}, {count: 3, color: "#C4ACD3", note: "SAVE 40%"}].map(tier => (
            <div key={tier.count} style={{background: tier.color}}>
              <strong>{tier.count} {tier.count === 1 ? "Calendar" : "Calendars"}</strong>
              <span className="tier-price">${(prices[tier.count] / 100).toFixed(2)}</span>
              <strong>{tier.note}</strong>
            </div>
          ))}
        </div>
        <p>12 months per calendar · Mix & Match · Print at Home</p>
        <div className="calendar-selection" aria-live="polite">
          <strong>{selected.length} of 3 calendars selected · ${(prices[selected.length] / 100).toFixed(2)}</strong>
          {selected.length > 0 && <p>{selected.join(" · ")}</p>}
          <button type="button" className="calendar-button" disabled={!restored || selected.length === 0 || checkingOut} onClick={checkout}>
            {checkingOut ? "Opening secure checkout..." : "Secure Checkout"}
          </button>
          <p>{selected.length === 0 ? "Select 1, 2, or 3 calendars to begin." : "Secure payment powered by Stripe."}</p>
          {checkoutError && <p role="alert">{checkoutError}</p>}
        </div>
      </section>

      <div className="calendar-grid">
        {collections.map((collection) => (
          <article
            key={collection.name}
            className="calendar-card"
            style={{ backgroundColor: collection.color }}
          >
            <img
              className="cover-preview"
              src={`/calendars/${collection.folder}2027_01_January${collection.suffix}_preview.jpg`}
              alt={`${collection.name} January 2027 calendar`}
              loading="lazy"
            />

            <h2>{collection.name}</h2>

            <p className="card-description">
              {collection.description}
            </p>

            <p className="calendar-details">
              12 Months • January – December 2027
            </p>

            <details>
              <summary className="calendar-button">
                View All 12 Months
              </summary>

              <div className="month-grid">
                {months.map((month, index) => {
                  const number = String(index + 1).padStart(2, "0");
                  const src = `/calendars/${collection.folder}2027_${number}_${month}${collection.suffix}_preview.jpg`;

                  return (
                    <a
                      key={month}
                      href={src}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <img
                        src={src}
                        alt={`${collection.name} ${month} 2027`}
                        loading="lazy"
                      />
                      <span>{month}</span>
                    </a>
                  );
                })}
              </div>
            </details>

            <button type="button" className="calendar-button select-calendar" aria-pressed={selected.includes(collection.name)} disabled={!restored || checkingOut || (selected.length === 3 && !selected.includes(collection.name))} onClick={() => toggle(collection.name)}>
              {selected.includes(collection.name) ? "✓ Selected — Remove" : "Select Calendar"}
            </button>
            <p className="availability">Full-year calendar · $1.99 individually</p>
          </article>
        ))}

        <article
          className="calendar-card"
          style={{ backgroundColor: "#D6B894" }}
        >
          <img
            className="cover-preview"
            src="/free-calendars/NOVEA_2027_Year_at_a_Glance_preview.png"
            alt="2027 Year at a Glance calendar"
          />

          <h2>Year at a Glance</h2>

          <p className="card-description">
            A beautiful overview of your entire year.
          </p>

          <p className="calendar-details">
            FREE PRINTABLE • 2027
          </p>

          <div>
            <a
              className="calendar-button"
              href="/free-calendars/NOVEA_2027_Year_at_a_Glance.pdf"
              download
            >
              Download Free Calendar
            </a>
          </div>

          <div className="free-spacer" aria-hidden="true" />
          <p className="availability">
            A little gift from us to you. ♡
          </p>
        </article>
      </div>

      <footer className="calendar-footer">
        <a href="/" className="calendar-logo">
          NOVÉA ODELIS
          <span>PRINTABLES</span>
        </a>

        <p>Made with love & a little creativity. ♡</p>

        <nav aria-label="Website policies">
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms-of-use">Terms of Use</a>
          <a href="/refund-policy">Refund Policy</a>
        </nav>

        <p>
          <a href="mailto:noveaprintables@gmail.com">
            noveaprintables@gmail.com
          </a>
        </p>

        <small>
          © 2026 NOVÉA ODELIS PRINTABLES.
          ALL RIGHTS RESERVED.
        </small>
      </footer>

      <style>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          background: #FFF7ED;
          color: #492D35;
          font-family: Arial, sans-serif;
        }

        .calendar-page {
          background: #FFF7ED;
          color: #492D35;
          min-height: 100vh;
          line-height: 1.6;
        }

        .calendar-page a {
          color: inherit;
          text-decoration: none;
        }

        .calendar-announcement {
          background: #EADBC8;
          color: #652C46;
          text-align: center;
          padding: 11px;
          font-size: .875rem;
          letter-spacing: 1px;
        }

        .calendar-header {
          text-align: center;
          padding: 28px 16px 20px;
          border-bottom: 1px solid #DCC9B3;
        }

        .calendar-page .calendar-logo {
          display: inline-block;
          font-family: Georgia, serif;
          font-size: clamp(1.65rem, 5vw, 3.5rem);
          font-weight: bold;
          color: #652C46;
          letter-spacing: .045em;
          line-height: 1.2;
        }

        .calendar-logo span {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          font-family: Arial, sans-serif;
          font-size: .9rem;
          letter-spacing: .25em;
          margin-top: 10px;
        }

        .calendar-logo span::before,
        .calendar-logo span::after {
          content: '';
          height: 1px;
          width: 45px;
          background: #652C46;
        }

        .calendar-header p {
          font-family: Georgia, serif;
          font-style: italic;
          color: #652C46;
          margin: 12px 0;
        }

        .calendar-page nav {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px;
        }

        .calendar-header nav a {
          background: #EADBC8;
          color: #652C46;
          border-radius: 30px;
          padding: 10px 18px;
          font-size: .875rem;
          font-weight: 600;
        }

        .calendar-header nav a:hover {
          background: #DECBB3;
        }

        .calendar-header nav a[aria-current="page"] {
          background: #652C46;
          color: #FFF7ED;
        }

        .back-to-shop-row { max-width: 1100px; margin: 12px auto 0; padding: 0 12px; text-align: left; }
        .back-to-shop { background: #EADBC8; color: #652C46; border: 0; border-radius: 30px; padding: 10px 18px; min-height: 44px; font-family: inherit; font-size: .875rem; font-weight: 600; cursor: pointer; }
        .back-to-shop:hover:not(:disabled) { background: #DECBB3; }
        .back-to-shop:disabled { opacity: .5; cursor: not-allowed; }
        .back-to-shop:focus-visible { outline: 3px solid #652C46; outline-offset: 4px; }

        .calendar-intro {
          text-align: center;
          padding: 28px 20px;
        }

        .calendar-page h1,
        .calendar-page h2 {
          font-family: Georgia, serif;
          color: #652C46;
          font-weight: normal;
        }

        .calendar-intro h1 {
          font-size: clamp(1.8rem, 4vw, 2.8rem);
          margin: 0 0 10px;
        }

        .calendar-intro p {
          max-width: 650px;
          margin: auto;
        }

        .calendar-pricing { max-width: 850px; margin: 0 auto 24px; padding: 0 20px; text-align: center; }
        .calendar-pricing h2 { margin: 0; font-size: 1.8rem; }
        .price-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
        .price-grid > div { border-radius: 14px; padding: 16px 6px; display: flex; flex-direction: column; align-items: center; }
        .tier-price { font-family: Georgia, serif; color: #652C46; font-size: clamp(1.4rem, 4vw, 2.3rem); }
        .calendar-selection { background: #F5EDE3; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
        .calendar-selection p { margin: 6px 0; font-size: .85rem; }
        .calendar-page button.calendar-button { border: 0; font-family: inherit; }
        .calendar-page button.calendar-button:disabled { opacity: .55; cursor: not-allowed; }
        .calendar-page .select-calendar[aria-pressed="true"] { background: #492D35; outline: 2px solid #FFF7ED; }
        .free-spacer { min-height: 56px; }
        .calendar-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
          max-width: 1200px;
          margin: auto;
          padding: 10px 20px 40px;
          align-items: start;
        }

        .calendar-card {
          display: flex;
          flex-direction: column;
          padding: 18px;
          border-radius: 14px;
          text-align: center;
          min-width: 0;
          min-height: 520px;
        }

        .cover-preview {
          display: block;
          width: 100%;
          height: 280px;
          object-fit: contain;
          background: #FFF7ED;
          border-radius: 8px;
          padding: 10px;
        }

        .calendar-card h2 {
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.5rem;
          line-height: 1.2;
          min-height: 44px;
          margin: 10px 0 4px;
        }

        .card-description {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 52px;
          font-size: .95rem;
          line-height: 1.4;
          margin: 0;
        }

        .calendar-details {
          font-size: .85rem;
          font-weight: bold;
          min-height: 24px;
          margin: 8px 0;
        }

        .calendar-page .calendar-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: #652C46;
          color: #FFF7ED;
          border-radius: 25px;
          padding: 10px 16px;
          margin: 6px auto;
          width: 100%;
          max-width: 245px;
          min-height: 44px;
          font-size: .9rem;
          font-weight: bold;
          cursor: pointer;
          text-align: center;
        }

        .calendar-page .calendar-button:hover {
          background: #492D35;
        }

        summary {
          list-style: none;
        }

        summary::-webkit-details-marker {
          display: none;
        }

        .month-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
          padding-top: 10px;
        }

        .month-grid a {
          background: #FFF7ED;
          border-radius: 6px;
          padding: 6px;
          font-size: .85rem;
        }

        .month-grid img {
          width: 100%;
          height: 130px;
          object-fit: contain;
        }

        .month-grid span {
          display: block;
        }

        .availability {
          font-size: .8rem;
          color: #492D35;
          margin: auto 0 0;
          padding-top: 10px;
          min-height: 34px;
        }

        .calendar-footer {
          text-align: center;
          padding: 30px 20px;
          border-top: 1px solid #DCC9B3;
        }

        .calendar-footer .calendar-logo {
          font-size: 1.5rem;
        }

        .calendar-footer nav a {
          text-decoration: underline;
          font-size: .9rem;
          padding: 8px;
        }

        .calendar-page a:focus-visible,
        .calendar-page summary:focus-visible {
          outline: 3px solid #652C46;
          outline-offset: 4px;
        }

        @media (min-width: 901px) {
          .calendar-card:not(:has(details[open])) {
            height: 620px;
          }
        }

        @media (max-width: 900px) {
          .calendar-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .calendar-card:not(:has(details[open])) {
            height: 640px;
          }
        }

        @media (max-width: 600px) {
          .calendar-grid {
            grid-template-columns: 1fr;
            gap: 16px;
          }

          .calendar-card:not(:has(details[open])) {
            height: 620px;
          }

          .cover-preview {
            height: 280px;
          }

          .calendar-header nav a {
            font-size: .75rem;
            padding: 10px 12px;
          }
        }

        @media (max-width: 360px) {
          .calendar-card:not(:has(details[open])) {
            height: auto;
            min-height: 620px;
          }
        }
      `}</style>
    </main>
  );
}
