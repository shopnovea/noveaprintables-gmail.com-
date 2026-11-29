import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "2027 Printable Calendars | NOVÉA ODELIS",
  description:
    "Discover beautiful 2027 printable calendars for your home, family, business and creative moments.",
};

const months = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

const collections = [
  {
    name: "Minimalist",
    description: "Simple, elegant planning for everyday life.",
    folder: "minimalist/",
    suffix: "",
    color: "#EADBC8",
  },
  {
    name: "Botanical",
    description: "Bring a little nature into your daily planning.",
    folder: "",
    suffix: "_botanical",
    color: "#ADD4C6",
  },
  {
    name: "Color Your Own",
    description: "A little creativity for every month of the year.",
    folder: "color-your-own/",
    suffix: "",
    color: "#C4ACD3",
  },
  {
    name: "Family Organizer",
    description: "Keep your busy family's days beautifully organized.",
    folder: "",
    suffix: "_family",
    color: "#EDBC91",
  },
  {
    name: "Small Business",
    description: "Plan your goals, projects and business journey.",
    folder: "",
    suffix: "_business",
    color: "#A0BBD3",
  },
];

export default function Calendars() {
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
          <a href="/free-printables">FREE PRINTABLES</a>
        </nav>
      </header>

      <section className="calendar-intro">
        <h1>2027 Printable Calendars</h1>
        <p>
          A beautiful year begins with a little planning.
          Find the perfect calendar for every chapter of your life.
        </p>
      </section>

      <section className="free-calendar">
        <img
          src="/free-calendars/NOVEA_2027_Year_at_a_Glance_preview.png"
          alt="2027 Year at a Glance printable calendar"
        />
        <div>
          <span className="free-label">A GIFT FROM US ♡</span>
          <h2>2027 Year at a Glance</h2>
          <p>
            Enjoy a free printable overview of the entire year.
            Perfect for planning ahead and keeping important dates close.
          </p>
          <a
            className="calendar-button"
            href="/free-calendars/NOVEA_2027_Year_at_a_Glance.pdf"
            download
          >
            Download Free Calendar
          </a>
        </div>
      </section>

      <h2 className="collections-heading">
        Explore Our Calendar Collections
      </h2>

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
            <p>{collection.description}</p>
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

            <p className="availability">
              Available to preview • Purchasing coming soon
            </p>
          </article>
        ))}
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
        * { box-sizing: border-box; }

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
          display: block;
          font-family: Arial, sans-serif;
          font-size: .9rem;
          letter-spacing: .25em;
          margin-top: 10px;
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

        .calendar-intro {
          text-align: center;
          padding: 30px 20px;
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

        .free-calendar {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 30px;
          max-width: 1100px;
          margin: 0 auto 35px;
          padding: 25px;
          background: #EADBC8;
          border-radius: 16px;
          width: 92%;
        }

        .free-calendar img {
          width: 240px;
          max-width: 100%;
          border-radius: 6px;
          box-shadow: 0 4px 15px #492D3520;
        }

        .free-calendar > div {
          flex: 1;
          min-width: min(280px, 100%);
        }

        .free-label {
          font-size: .85rem;
          font-weight: bold;
          letter-spacing: 1px;
          color: #652C46;
        }

        .collections-heading {
          text-align: center;
          padding: 0 16px;
          font-size: 1.8rem;
        }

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
          padding: 18px;
          border-radius: 14px;
          text-align: center;
          min-width: 0;
        }

        .cover-preview {
          width: 100%;
          height: 280px;
          object-fit: contain;
          background: #FFF7ED;
          border-radius: 8px;
          padding: 8px;
        }

        .calendar-card h2 {
          font-size: 1.5rem;
          margin: 12px 0 6px;
        }

        .calendar-card p {
          margin: 8px 0;
        }

        .calendar-details {
          font-size: .85rem;
          font-weight: bold;
        }

        .calendar-page .calendar-button {
          display: inline-block;
          background: #652C46;
          color: #FFF7ED;
          border-radius: 25px;
          padding: 12px 20px;
          margin: 12px 0;
          font-size: .95rem;
          font-weight: bold;
          cursor: pointer;
          text-align: center;
        }

        .calendar-button:hover {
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

        @media (max-width: 900px) {
          .calendar-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .calendar-grid {
            grid-template-columns: 1fr;
          }

          .free-calendar {
            text-align: center;
          }

          .cover-preview {
            height: 300px;
          }

          .calendar-header nav a {
            font-size: .75rem;
            padding: 10px 12px;
          }
        }
      `}</style>
    </main>
  );
}
