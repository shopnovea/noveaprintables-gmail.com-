import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing | NOVÉA ODELIS PRINTABLES",
  description:
    "Explore affordable coloring and activity bundles, full-year calendars and free printables from NOVÉA ODELIS.",
  alternates: {
    canonical: "https://noveaodelis.com/pricing",
  },
};

const bundles = [
  { name: "Mini", pages: 2, price: "$1.49", color: "#EDBC91" },
  { name: "Little", pages: 5, price: "$2.99", color: "#ADD4C6" },
  { name: "Happy", pages: 10, price: "$4.99", color: "#A0BBD3" },
  { name: "Mega", pages: 20, price: "$7.99", color: "#C4ACD3" },
];

const calendars = [
  { name: "1 Calendar", price: "$1.99", savings: "" },
  { name: "2 Calendars", price: "$2.99", savings: "Save 25%" },
  { name: "3 Calendars", price: "$3.58", savings: "Save 40%" },
];

export default function PricingPage() {
  return (
    <main className="pricing-page">
      <div className="pricing-announcement">
        A LITTLE HAPPINESS GOES A LONG WAY ✨
      </div>

      <header className="pricing-header">
        <a href="/" className="pricing-logo">
          NOVÉA ODELIS
          <span>PRINTABLES</span>
        </a>

        <p className="pricing-tagline">
          Inspired by Life. Created with Love.
        </p>

        <nav aria-label="Main navigation">
          <a href="/">HOME</a>
          <a href="/coloring-pages">COLORING PAGES</a>
          <a href="/activity-center">ACTIVITY CENTER</a>
          <a href="/calendars">CALENDARS</a>
          <a href="/free-printables">FREE PRINTABLES</a>
          <a href="/pricing" aria-current="page">PRICING</a>
          <a href="/#about">ABOUT</a>
        </nav>
      </header>

      <div className="back-to-shop-row">
        <a className="back-to-shop" href="/#shop">← Back to Shop</a>
      </div>

      <div className="pricing-content">
        <section className="pricing-intro">
          <h1>
            A Little Creativity for <em>Every Budget.</em>
          </h1>
          <p>
            Simple pricing. Instant downloads. Endless possibilities.
          </p>
        </section>

        <section
          className="pricing-section coloring-pricing"
          aria-labelledby="coloring-pricing-heading"
        >
          <h2 id="coloring-pricing-heading">
            Coloring &amp; Activity Bundles
          </h2>

          <p>
            Mix &amp; match your favorite coloring pages and
            activities to create your own personalized bundle.
          </p>

          <div className="pricing-grid bundle-pricing-grid">
            {bundles.map((bundle) => (
              <article
                className="pricing-card"
                key={bundle.name}
                style={{ backgroundColor: bundle.color }}
              >
                <h3>{bundle.name} Bundle</h3>
                <span>{bundle.pages} pages</span>
                <strong>{bundle.price}</strong>
                <small>
                  ~{Math.round(
                    (Number(bundle.price.slice(1)) * 100) /
                      bundle.pages
                  )}¢ per page
                </small>
                <small className="pricing-value">
                  {bundle.pages === 20 ? "Best Value" : "\u00a0"}
                </small>
              </article>
            ))}
          </div>

          <div className="pricing-links">
            <a href="/coloring-pages">🎨 Shop Coloring Pages</a>
            <a href="/activity-center">🧩 Shop Activities</a>
          </div>
        </section>

        <section
          className="pricing-section calendar-pricing"
          aria-labelledby="calendar-pricing-heading"
        >
          <h2 id="calendar-pricing-heading">
            Calendar Collections
          </h2>

          <p>
            Mix &amp; match your favorite full-year calendars.
            Each calendar includes 12 monthly pages.
          </p>

          <div className="pricing-grid calendar-pricing-grid">
            {calendars.map((calendar) => (
              <a
                href="/calendars"
                className="pricing-card calendar-price-card"
                key={calendar.name}
              >
                <h3>{calendar.name}</h3>
                <strong>{calendar.price}</strong>
                <small className="pricing-value">
                  {calendar.savings || "\u00a0"}
                </small>
              </a>
            ))}
          </div>

          <p className="pricing-small-note">
            Calendars are purchased separately from coloring
            and activity bundles.
          </p>

          <div className="pricing-links">
            <a href="/calendars">📅 Shop Calendars</a>
          </div>
        </section>

        <section
          className="pricing-section free-pricing"
          aria-labelledby="free-pricing-heading"
        >
          <h2 id="free-pricing-heading">Free Printables</h2>
          <p>A little happiness, on us.</p>
          <strong className="free-price">Always Free</strong>
          <p>No purchase necessary.</p>

          <div className="pricing-links">
            <a href="/free-printables">🎁 Explore Free Printables</a>
          </div>
        </section>

        <p className="pricing-final-note">
          One-time purchases. No subscriptions.
          <br />
          Download, print and enjoy!
        </p>
      </div>

      <footer className="pricing-footer">
        <a href="/" className="pricing-logo">
          NOVÉA ODELIS
          <span>PRINTABLES</span>
        </a>

        <p>Made with love &amp; a little creativity. ♡</p>

        <div className="pricing-footer-policies">
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms-of-use">Terms of Use</a>
          <a href="/refund-policy">Refund Policy</a>
        </div>

        <p>
          <strong>QUESTIONS</strong>
          <br />
          <a href="mailto:noveaprintables@gmail.com">
            noveaprintables@gmail.com
          </a>
        </p>

        <small>
          © 2026 NOVÉA ODELIS PRINTABLES. ALL RIGHTS RESERVED.
        </small>
      </footer>

      <style>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          background: #FFF7ED;
        }

        .pricing-page {
          background: #FFF7ED;
          color: #492D35;
          font-family: Arial, sans-serif;
          min-height: 100vh;
          line-height: 1.6;
        }

        .pricing-page a {
          color: inherit;
          text-decoration: none;
        }

        .pricing-announcement {
          background: #EADBC8;
          color: #652C46;
          text-align: center;
          padding: 11px;
          font-size: .875rem;
          letter-spacing: .05em;
        }

        .pricing-header {
          text-align: center;
          padding: 30px 16px 20px;
          border-bottom: 1px solid #DCC9B3;
        }

        .pricing-page .pricing-logo {
          display: inline-block;
          font-family: Georgia, serif;
          color: #652C46;
          font-size: clamp(1.65rem, 5vw, 3.5rem);
          font-weight: bold;
          letter-spacing: .045em;
          line-height: 1.2;
        }

        .pricing-logo span {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-top: 10px;
          font-family: Arial, sans-serif;
          font-size: clamp(.75rem, 2vw, 1rem);
          letter-spacing: .25em;
        }

        .pricing-header .pricing-logo span::before,
        .pricing-header .pricing-logo span::after {
          content: "";
          height: 1px;
          width: clamp(20px, 7vw, 85px);
          background: #652C46;
        }

        .pricing-tagline {
          font-family: Georgia, serif;
          font-style: italic;
          color: #652C46;
          margin: 12px 0 20px;
          font-size: 1.1rem;
        }

        .pricing-header nav {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 10px;
        }

        .pricing-header nav a {
          background: #EADBC8;
          color: #652C46;
          padding: 10px 18px;
          border-radius: 30px;
          min-height: 44px;
          font-size: .875rem;
          font-weight: 600;
          letter-spacing: .04em;
        }

        .pricing-header nav a:hover {
          background: #DECBB3;
        }

        .pricing-header nav a[aria-current="page"] {
          background: #652C46;
          color: #FFF7ED;
        }

        .back-to-shop-row { max-width: 1100px; margin: 12px auto 0; padding: 0 12px; text-align: left; }
        .pricing-page .back-to-shop { display: inline-flex; align-items: center; background: #EADBC8; color: #652C46; border-radius: 30px; padding: 10px 18px; min-height: 44px; font-family: inherit; font-size: .875rem; font-weight: 600; }
        .pricing-page .back-to-shop:hover { background: #DECBB3; }

        .pricing-content {
          max-width: 932px;
          padding: 24px 16px;
          margin: 0 auto;
        }

        .pricing-intro {
          text-align: center;
          margin-bottom: 24px;
        }

        .pricing-intro h1 {
          font-family: Georgia, serif;
          font-size: clamp(1.65rem, 4vw, 2.5rem);
          font-weight: normal;
          color: #652C46;
          line-height: 1.2;
          margin: 0 0 8px;
        }

        .pricing-intro p {
          margin: 0;
          font-size: 1rem;
        }

        .pricing-section {
          width: 100%;
          border-radius: 16px;
          padding: 20px;
          text-align: center;
          margin-bottom: 18px;
        }

        .coloring-pricing {
          background: #EADBC8;
        }

        .calendar-pricing {
          background: #EADBC8;
        }

        .free-pricing {
          background: #EADBC8;
        }

        .pricing-section h2 {
          font-family: Georgia, serif;
          color: #652C46;
          font-size: clamp(1.35rem, 3vw, 1.75rem);
          font-weight: normal;
          margin: 0 0 6px;
        }

        .pricing-section p {
          margin: 4px auto 12px;
          max-width: 700px;
          font-size: .95rem;
        }

        .pricing-grid {
          display: grid;
          gap: 10px;
          max-width: 760px;
          margin: 14px auto;
        }

        .bundle-pricing-grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }

        .calendar-pricing-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }

        .pricing-card {
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 3px;
          padding: 12px 6px;
          border-radius: 10px;
          min-width: 0;
          line-height: 1.4;
        }

        .pricing-card h3 {
          font-family: Georgia, serif;
          font-size: 1.05rem;
          font-weight: normal;
          margin: 0;
        }

        .pricing-card strong {
          display: block;
          color: #652C46;
          font-size: 1.65rem;
          margin: 2px 0;
        }

        .pricing-card span {
          font-size: .875rem;
        }

        .pricing-card small {
          font-size: .8rem;
        }

        .pricing-value {
          color: #652C46;
          font-weight: bold;
          min-height: 1.2em;
        }

        .calendar-price-card {
          background: #FFF7ED;
          transition: transform .2s, box-shadow .2s;
        }

        .calendar-price-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px #492D3522;
        }

        .pricing-links {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 10px;
          margin-top: 12px;
        }

        .pricing-links a {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 44px;
          padding: 9px 18px;
          background: #652C46;
          color: #FFF7ED;
          border-radius: 25px;
          font-size: .9rem;
          font-weight: 600;
        }

        .pricing-links a:hover {
          background: #492D35;
        }

        .pricing-section .pricing-small-note {
          font-size: .875rem;
          font-style: italic;
          color: #652C46;
          margin: 8px auto;
        }

        .free-price {
          display: block;
          color: #652C46;
          font-family: Georgia, serif;
          font-size: 1.6rem;
          margin: 4px 0;
        }

        .pricing-final-note {
          text-align: center;
          font-family: Georgia, serif;
          font-style: italic;
          color: #652C46;
          margin: 20px 0 0;
        }

        .pricing-footer {
          text-align: center;
          padding: 24px 16px 32px;
        }

        .pricing-footer .pricing-logo {
          font-size: clamp(1.25rem, 3vw, 2rem);
        }

        .pricing-footer p {
          font-family: Georgia, serif;
          margin: 14px 0;
        }

        .pricing-footer-policies {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          gap: 8px 24px;
          margin: 18px 0;
        }

        .pricing-footer-policies a,
        .pricing-footer a[href^="mailto:"] {
          color: #652C46;
          text-decoration: underline;
          text-underline-offset: .2em;
          overflow-wrap: anywhere;
        }

        .pricing-footer small {
          font-size: .8rem;
          letter-spacing: .04em;
        }

        .pricing-page a:focus-visible {
          outline: 3px solid #652C46;
          outline-offset: 4px;
        }

        @media (max-width: 600px) {
          .pricing-header {
            padding: 24px 12px 16px;
          }

          .pricing-header nav {
            gap: 8px;
          }

          .pricing-header nav a {
            padding: 10px 12px;
            font-size: .8rem;
          }

          .pricing-section {
            padding: 16px 12px;
          }

          .bundle-pricing-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .calendar-pricing-grid {
            gap: 6px;
          }

          .pricing-card h3 {
            font-size: .9rem;
          }

          .pricing-card strong {
            font-size: 1.35rem;
          }
        }

        @media (max-width: 360px) {
          .calendar-pricing-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .pricing-page * {
            transition: none !important;
          }
        }
      `}</style>
    </main>
  );
}
