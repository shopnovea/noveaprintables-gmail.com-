import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Free Printables | NOVÉA ODELIS",
  description:
    "Discover free printable activities, calendars and coloring pages for kids and adults. Download instantly with no payment or registration required.",
};

const freebies = [
  { name: "Butterfly Garden", slug: "butterfly-garden" },
  { name: "Woodland Fox", slug: "woodland-fox" },
];

// These existing NOVÉA freebies belong in Christmas; move the cards,
// not the underlying download files.
const christmasFreebies = [
  { name: "Christmas Magic", slug: "christmas-magic" },
  { name: "Cozy Winter Cottage", slug: "cozy-winter-cottage" },
];

const newNatureColoring = [
  { name: "Cozy Reading Cat", slug: "cozy-reading-cat", preview: "/creative-studio/designs/cozy-cat-reading-nook-novea.png" },
  { name: "Daisy Meadow", slug: "daisy-meadow", preview: "/creative-studio/designs/daisy-meadow-approved.png" },
  { name: "Owl in the Pines", slug: "owl-in-the-pines", preview: "/creative-studio/designs/owl-in-the-pines-approved.png" },
  { name: "Seaside Escape", slug: "seaside-escape", preview: "/creative-studio/designs/seaside-escape-approved.png" },
];

const christmasArtwork = [
  { name: "Christmas Bakery", slug: "christmas-bakery", preview: "/creative-studio/designs/snowy-holiday-bakery-novea.png" },
  { name: "Christmas Cottage", slug: "christmas-cottage", preview: "/creative-studio/designs/christmas-cottage-2026.webp" },
  { name: "Christmas Woodland Friends", slug: "christmas-woodland-friends", preview: "/creative-studio/designs/christmas-woodland-friends-2026.webp" },
  { name: "Winter Deer Family", slug: "christmas-deer-family", preview: "/creative-studio/designs/cozy-deer-family-dec2026.png" },
];

const activities = [
  "Free Activity 01",
  "Free Activity 02",
  "Free Activity 03",
  "Free Activity 04",
  "Free Activity 05",
  "Free Activity 06",
].map((name, index) => ({
  name,
  slug: `activity_free_activities_${String(index + 1).padStart(2, "0")}`,
}));

const sections = [
  {
    title: "Free Activities",
    emoji: "🧩",
    color: "#E7DDEB",
    description: "Fun little moments of learning and discovery.",
    items: [
      ...activities.map(({ name, slug }) => ({
        name,
        slug,
        preview: `/activities/${slug}_preview.jpg`,
        pdf: `/activities/${slug}.pdf`,
      })),
      ...[
        { name: "Letter Writing Practice", slug: "letter-practice" },
        { name: "Count the Snowflakes", slug: "counting" },
        { name: "Winter Addition", slug: "addition" },
        { name: "Winter Subtraction", slug: "subtraction" },
        { name: "Finish the Pattern", slug: "patterns" },
        { name: "Winter Word Search", slug: "word-search" },
        { name: "Holiday Word Scramble", slug: "scramble" },
        { name: "Match the Shapes", slug: "shapes" },
        { name: "Winter Drawing Prompts", slug: "drawing" },
      ].map(({ name, slug }) => ({
        name, slug,
        preview: `/api/learning-sheet?id=${slug}&format=svg`,
        pdf: `/api/learning-sheet?id=${slug}&format=pdf`,
      })),
    ].sort((a,b) => a.name.localeCompare(b.name)),
  },
  {
    title: "Free Calendar",
    emoji: "📅",
    color: "#EDE2D4",
    description: "A little planning for a beautiful year.",
    items: [
      {
        name: "2027 Year at a Glance",
        slug: "NOVEA_2027_Year_at_a_Glance",
        preview: "/free-calendars/NOVEA_2027_Year_at_a_Glance_preview.png",
        pdf: "/free-calendars/NOVEA_2027_Year_at_a_Glance.pdf",
      },
    ],
  },
  {
    title: "Free Christmas Printables",
    emoji: "🎄",
    color: "#F4E2D9",
    description: "Six festive, hand-illustrated Christmas coloring pages — always free to print.",
    items: [
      ...christmasFreebies.map(({name,slug})=>({
        name,slug,
        preview: "/freebies/previews/"+slug+"_preview.jpg",
        pdf: "/freebies/downloads/"+slug+".pdf",
      })),
      ...christmasArtwork.map(({name,slug,preview})=>({
        name,slug,preview,
        pdf: "/api/free-coloring?id="+slug,
      })),
    ].sort((a,b)=>a.name.localeCompare(b.name)),
  },
  {
    title: "Free Coloring Pages",
    emoji: "🎨",
    color: "#DDECE3",
    description: "Relax, imagine and add a little color to your day.",
    items: [
      ...freebies.map(({ name, slug }) => ({
        name,
        slug,
        preview: `/freebies/previews/${slug}_preview.jpg`,
        pdf: `/freebies/downloads/${slug}.pdf`,
      })),
      ...newNatureColoring.map(({name,slug,preview})=>({
        name,slug,preview,
        pdf: "/api/free-coloring?id="+slug,
      })),
    ].sort((a,b)=>a.name.localeCompare(b.name)),
  },

  {
    title: "Free Cursive Practice",
    emoji: "✍️",
    color: "#E9DFEB",
    description: "Proper traditional American cursive letters, Christmas words and phrases, organized by age group.",
    items: [
      {name:"Cursive Alphabet A–E",slug:"cursive-loops",age:"Warm-Ups"},
      {name:"Cursive Alphabet F–J",slug:"cursive-waves",age:"Warm-Ups"},
      {name:"Cursive Alphabet K–O",slug:"cursive-joins",age:"Warm-Ups"},
      {name:"Cursive Alphabet P–T",slug:"cursive-ovals",age:"Warm-Ups"},
      {name:"Cursive Alphabet U–Z",slug:"cursive-baseline",age:"Warm-Ups"},
      {name:"Christmas Cursive: First Words",slug:"christmas-cursive-6-8-words",age:"Ages 6–8"},
      {name:"Christmas Cursive: Gifts & Cheer",slug:"christmas-cursive-6-8-cheer",age:"Ages 6–8"},
      {name:"Christmas Cursive: Winter Words",slug:"christmas-cursive-9-11-nature",age:"Ages 9–11"},
      {name:"Christmas Cursive: Traditions",slug:"christmas-cursive-9-11-traditions",age:"Ages 9–11"},
      {name:"Christmas Cursive: Holiday Phrases",slug:"christmas-cursive-12-phrases",age:"Ages 12+"},
      {name:"Christmas Cursive: Festive Writing",slug:"christmas-cursive-12-writing",age:"Ages 12+"},
    ].sort((a,b)=>a.name.localeCompare(b.name)).map(({name,slug,age})=>({
      name,slug,age,
      preview: `/api/learning-sheet?id=${slug}&format=svg&preview=traditional-school-cursive-v3`,
      pdf: `/api/learning-sheet?id=${slug}&format=pdf`,
    })),
  },
];

const cursiveAgeGroups = ["Ages 6–8", "Ages 9–11", "Ages 12+", "Warm-Ups"];

function FreePrintableCard({name,slug,preview,pdf}: {name:string;slug:string;preview:string;pdf:string}) {
  return (
    <article className="free-product">
      <a href={preview} target="_blank" rel="noopener noreferrer" aria-label={`View ${name} preview`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={preview} alt={`${name} printable preview`} loading="lazy"/>
      </a>
      <h3>{name}</h3>
      <p>FREE · US Letter PDF</p>
      <a className="free-button" href={pdf} download={`${slug}.pdf`} aria-label={`Download ${name} free PDF`}>
        ↓ Download PDF
      </a>
    </article>
  );
}

export default function FreePrintablesPage() {
  return (
    <main className="free-page">
      <div className="free-announcement">
        A LITTLE HAPPINESS GOES A LONG WAY ✨
      </div>

      <header className="free-header">
        <a href="/" className="free-logo">
          NOVÉA ODELIS
          <span>PRINTABLES</span>
        </a>

        <p>Inspired by Life. Created with Love.</p>

        <nav aria-label="Main navigation">
          <a href="/">HOME</a>
          <a href="/coloring-pages">COLORING PAGES</a>
          <a href="/activity-center">ACTIVITY CENTER</a>
          <a href="/calendars">CALENDAR</a>
          <a href="/free-printables" aria-current="page">FREE PRINTABLES</a>
          <a href="/pricing">PRICING</a>
        </nav>
      </header>

      <div className="back-to-shop-row">
        <a className="back-to-shop" href="/#shop">Home</a>
      </div>

      <section className="free-intro">
        <h1>Free Printables</h1>
        <p>
          A little happiness, a gift from us to you. ♡
        </p>
        <p>
          Discover complimentary activities, calendars and
          coloring pages. Download, print and enjoy!
        </p>
        <p className="free-note">
          No payment or registration required.
          Free downloads do not count toward your paid bundle.
          Your paid selections stay in your basket while you browse.
        </p>
      </section>

      <div className="free-category-grid" id="free-categories">
        {sections.map((section) => (
          <a
            key={section.title}
            href={`#${section.title.toLowerCase().replaceAll(" ", "-")}`}
            className="free-category"
            style={{ backgroundColor: section.color }}
          >
            <span className="free-emoji" aria-hidden="true">
              {section.emoji}
            </span>

            <h2>{section.title}</h2>

            <p className="category-description">
              {section.description}
            </p>

            <p className="free-count">
              {section.items.length} free{" "}
              {section.items.length === 1
                ? "printable"
                : "printables"}
            </p>

            <span className="free-button">
              View Collection
            </span>
          </a>
        ))}
      </div>

      <div className="free-collections">
        {sections.map((section) => (
          <section
            key={section.title}
            id={section.title.toLowerCase().replaceAll(" ", "-")}
            className="free-collection"
          >
            <h2>
              {section.emoji} {section.title}
            </h2>

            {section.title === "Free Cursive Practice" && (
              <p style={{margin:"4px 0 22px",fontSize:15}}>
                Want more practice? <a href="/cursive-writing-practice" style={{color:"#652C46",fontWeight:700,textDecoration:"underline"}}>Explore 20 printable cursive worksheets for ages 6–12+</a> in the paid Activity Center collection.
              </p>
            )}

            {section.title === "Free Cursive Practice" ? (
              cursiveAgeGroups.map((age) => (
                <div key={age} className="free-age-group">
                  <h3 className="free-age-title">{age === "Warm-Ups" ? "Cursive Warm-Ups" : age + " — Christmas Cursive Words"}</h3>
                  <div className="free-product-grid">
                    {section.items.filter((item) => "age" in item && item.age === age).map((item) => (
                      <FreePrintableCard key={item.slug} {...item} />
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="free-product-grid">
                {section.items.map((item) => (
                  <FreePrintableCard key={item.slug} {...item} />
                ))}
              </div>
            )}

            <a
              href="#free-categories"
              className="free-back"
            >
              Back to Free Collections
            </a>
          </section>
        ))}
      </div>

      <section className="free-love">
        <h2>♡ Made with Love</h2>
        <p>
          All free printables are for personal use.
          Please do not resell, redistribute or upload
          the digital files elsewhere.
        </p>
        <p>
          Thank you for supporting NOVÉA ODELIS PRINTABLES!
        </p>
      </section>

      <footer className="free-footer">
        <a href="/" className="free-logo">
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
        }

        .free-page {
          min-height: 100vh;
          background: #FFF7ED;
          color: #492D35;
          font-family: Arial, sans-serif;
          line-height: 1.6;
          text-align: center;
        }

        .free-page a {
          color: inherit;
          text-decoration: none;
        }

        .free-announcement {
          background: #EADBC8;
          color: #652C46;
          padding: 11px;
          font-size: .875rem;
          letter-spacing: 1px;
        }

        .free-header {
          padding: 28px 16px 20px;
          border-bottom: 1px solid #DCC9B3;
        }

        .free-page .free-logo {
          display: inline-block;
          font-family: Georgia, serif;
          font-size: clamp(1.65rem, 5vw, 3.5rem);
          font-weight: bold;
          color: #652C46;
          letter-spacing: .045em;
          line-height: 1.2;
        }

        .free-logo span {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          font-family: Arial, sans-serif;
          font-size: .9rem;
          letter-spacing: .25em;
          margin-top: 10px;
        }

        .free-logo span::before,
        .free-logo span::after {
          content: '';
          height: 1px;
          width: 45px;
          background: #652C46;
        }

        .free-header p {
          font-family: Georgia, serif;
          font-style: italic;
          color: #652C46;
          margin: 12px 0;
        }

        .free-page nav {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px;
        }

        .free-header nav a {
          background: #EADBC8;
          color: #652C46;
          border-radius: 30px;
          padding: 10px 18px;
          font-size: .875rem;
          font-weight: 600;
        }

        .free-header nav a:hover {
          background: #DECBB3;
        }

        .free-header nav a[aria-current="page"] {
          background: #652C46;
          color: #FFF7ED;
        }

        .free-page h1,
        .free-page h2,
        .free-page h3 {
          font-family: Georgia, serif;
          color: #652C46;
          font-weight: normal;
        }

        .back-to-shop-row { max-width: 1100px; margin: 12px auto 0; padding: 0 12px; text-align: left; }
        .free-page .back-to-shop { display: inline-flex; align-items: center; background: #EADBC8; color: #652C46; border-radius: 30px; padding: 10px 18px; min-height: 44px; font-family: inherit; font-size: .875rem; font-weight: 600; }
        .free-page .back-to-shop:hover { background: #DECBB3; }

        .free-intro {
          max-width: 760px;
          margin: auto;
          padding: 28px 20px;
        }

        .free-intro h1 {
          font-size: clamp(1.8rem, 4vw, 2.8rem);
          margin: 0 0 10px;
        }

        .free-intro p {
          margin: 8px 0;
        }

        .free-note {
          font-size: .875rem;
        }

        .free-category-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
          max-width: 1100px;
          margin: 0 auto 32px;
          padding: 0 20px;
          scroll-margin-top: 20px;
        }

        .free-category {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 20px 16px;
          border-radius: 14px;
          min-width: 0;
          transition: transform .2s, box-shadow .2s;
        }

        .free-category:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px #492D3520;
        }

        .free-emoji {
          font-size: 3.5rem;
          line-height: 1.3;
        }

        .free-category h2 {
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.5rem;
          min-height: 48px;
          margin: 8px 0;
          line-height: 1.2;
        }

        .category-description {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 52px;
          margin: 0;
          font-size: .95rem;
        }

        .free-count {
          font-size: .875rem;
          font-weight: bold;
          margin: auto 0 10px;
          padding-top: 10px;
        }

        .free-page .free-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: #652C46;
          color: #FFF7ED;
          border-radius: 25px;
          padding: 10px 16px;
          width: 100%;
          max-width: 245px;
          min-height: 44px;
          font-size: .9rem;
          font-weight: bold;
          margin: 0 auto;
        }

        .free-page .free-button:hover {
          background: #492D35;
        }

        .free-collections {
          max-width: 1100px;
          margin: auto;
          padding: 0 20px;
        }

        .free-collection {
          display: none;
          margin: 24px 0;
          scroll-margin-top: 20px;
        }

        .free-collection:target {
          display: block;
        }

        .free-collection h2 {
          font-size: 1.8rem;
          margin: 20px 0 8px;
        }

        .free-age-group { margin: 14px 0 26px; }
        .free-age-title {
          text-align: left;
          font-family: Georgia,serif;
          color: #652C46;
          font-size: 1.35rem;
          font-weight: normal;
          padding: 12px 0 6px;
          border-bottom: 1px solid #E2D6DC;
          margin: 14px 0 0;
        }

        .free-product-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          padding: 20px 0;
        }

        .free-product {
          display: flex;
          flex-direction: column;
          padding: 16px;
          border: 1px solid #D9C7A4;
          border-radius: 14px;
          background: #F5EDE3;
          min-width: 0;
        }

        .free-product img {
          display: block;
          width: 100%;
          height: 260px;
          object-fit: contain;
          background: white;
          border-radius: 6px;
        }

        .free-product h3 {
          font-size: 1.25rem;
          margin: 12px 0 8px;
        }

        .free-product p {
          font-size: .85rem;
          font-weight: bold;
          color: #652C46;
          margin: 0 0 14px;
        }

        .free-product .free-button {
          margin-top: auto;
        }

        .free-page .free-back {
          display: inline-block;
          margin: 12px auto 20px;
          padding: 12px 22px;
          background: #EADBC8;
          color: #652C46;
          border-radius: 25px;
          font-weight: bold;
          font-size: .9rem;
        }

        .free-more,
        .free-love {
          max-width: 760px;
          width: calc(100% - 40px);
          margin: 28px auto;
          padding: 20px;
          border-radius: 16px;
        }

        .free-more-links {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 12px;
        }

        .free-more-links a {
          padding: 12px 20px;
          border-radius: 25px;
          font-weight: bold;
          font-size: .9rem;
        }

        .free-love {
          background: #EADBC8;
        }

        .free-footer {
          padding: 30px 20px;
          border-top: 1px solid #DCC9B3;
        }

        .free-footer .free-logo {
          font-size: 1.5rem;
        }

        .free-footer nav a {
          text-decoration: underline;
          font-size: .9rem;
          padding: 8px;
        }

        .free-page a:focus-visible {
          outline: 3px solid #652C46;
          outline-offset: 4px;
        }

        @media (max-width: 750px) {
          .free-product-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .free-category-grid {
            gap: 10px;
          }

          .free-category {
            padding: 14px 8px;
          }

          .free-category h2 {
            font-size: 1.1rem;
          }

          .free-emoji {
            font-size: 2.5rem;
          }
        }

        @media (max-width: 550px) {
          .free-category-grid {
            grid-template-columns: 1fr;
          }

          .free-category {
            min-height: 245px;
          }

          .free-product-grid {
            grid-template-columns: 1fr;
          }

          .free-header nav a {
            font-size: .75rem;
            padding: 10px 12px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .free-category {
            transition: none;
          }
        }
      `}</style>
    </main>
  );
}
