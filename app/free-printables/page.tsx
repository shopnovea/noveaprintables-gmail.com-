import type { Metadata } from "next";
import { FREE_PRINTABLES } from "../../lib/free-printables";
import FreeShowcase from "./FreeShowcase";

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

const valentinePages = [
  { name: "Floral Heart Coloring Page", slug: "floral-heart-coloring-page", color: "floral-heart" },
  { name: "Teddy Bear Coloring Page", slug: "teddy-bear-coloring-page", color: "valentine-teddy-bear" },
  { name: "Valentine Cursive Practice", slug: "valentine-cursive-practice" },
  { name: "Valentine Heart Maze", slug: "heart-maze" },
  { name: "Valentine Word Search", slug: "valentine-word-search" },
];

const stPatricksPages = [
  { name: "Lucky Shamrock", slug: "lucky-shamrock-coloring-page", color: "lucky-shamrock" },
  { name: "Lucky Teddy Bear", slug: "lucky-teddy-bear-coloring-page", color: "lucky-teddy-bear" },
  { name: "Pot of Gold", slug: "pot-of-gold-coloring-page", color: "pot-of-gold" },
  { name: "Shamrock Maze", slug: "shamrock-maze" },
  { name: "St. Patrick's Day Word Search", slug: "st-patricks-word-search" },
];

const sections = [
  {
    title: "Free Valentine Printables",
    emoji: "💌",
    color: "#F7EEF1",
    description: "Coloring pages, a maze, a word search and cursive practice.",
    items: valentinePages.map(({ name, slug, color }) => ({
      name,
      slug,
      color,
      preview: `/valentine-printables/${slug}_preview.jpg`,
      pdf: `/valentine-printables/${slug}.pdf`,
    })),
  },
  {
    title: "Free St. Patrick's Day Printables",
    emoji: "☘️",
    color: "#DDECE3",
    description: "Coloring pages, a shamrock maze and a word search.",
    items: stPatricksPages.map(({ name, slug, color }) => ({
      name,
      slug,
      color,
      preview: `/st-patricks-printables/${slug}_preview.jpg`,
      pdf: `/st-patricks-printables/${slug}.pdf`,
    })),
  },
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

const sectionId = (t: string) => t.toLowerCase().replace(/[.']/g, "").replaceAll(" ", "-");
const anchor = (t: string) => `#${sectionId(t)}`;
const emailOf = (section: string) => FREE_PRINTABLES.filter(p => p.section === section);
const joy = FREE_PRINTABLES.filter(p => p.group === "cursive_handwritten");
const EMAIL: Record<string, { text: string; images?: string[] }> = {
  "Free Valentine Printables": { text: `${valentinePages.length} free Valentine pages to color, solve and trace` },
  "Free St. Patrick's Day Printables": { text: `${stPatricksPages.length} free St. Patrick's Day pages to color and solve` },
  "Free Activities": { text: `${emailOf("activities").length} free activities and puzzles` },
  "Free Calendar": { text: `${emailOf("calendars").length} full 2027 calendars to print`, images: ["2027_01_January_botanical_preview.jpg", "color-your-own_2027_01_January_preview.jpg", "2027_01_January_family_preview.jpg", "minimalist_2027_01_January_preview.jpg"].map(f => "/calendars/box/" + f) },
  "Free Christmas Printables": { text: "Festive pages to color and print" },
  "Free Coloring Pages": { text: "As many pages as you like, free" },
  "Free Cursive Practice": { text: `${emailOf("cursive").length} free cursive worksheets` },
};
const BROWSE: Record<string, string> = { "Free Activities": "/activity-center", "Free Calendar": "/calendars", "Free Christmas Printables": "/coloring-pages", "Free Coloring Pages": "/coloring-pages", "Free Cursive Practice": "/cursive-writing-practice" };
const COVER: Record<string, string> = { "Valentine Printables": "valentine", "St. Patrick's Day Printables": "st-patricks", "Activities": "activities", "Calendar": "calendar", "Christmas Printables": "christmas", "Coloring Pages": "coloring", "Cursive Practice": "cursive" };
const boxes = [
  { title: "Joy's Cursive", isNew: true, href: "/cursive-writing-practice?collection=cursive_handwritten",
    emailHref: "/cursive-writing-practice?collection=cursive_handwritten", here: 0, email: `${joy.length} free sheets in Joy's own handwriting`,
    note: "Cursive practice made from real handwritten journal pages.", images: joy.slice(0, 4).map(p => p.image), cover: "joy" },
  ...[...sections].sort((x, y) => Number(y.title === "Free Cursive Practice") - Number(x.title === "Free Cursive Practice")).map((sec) => ({ title: sec.title.replace(/^Free /, ""), isNew: false,
    // Owner 12/25: boxes open the page that shows every sheet (all 5 calendars, not just the 1 download).
    href: BROWSE[sec.title] ?? anchor(sec.title), emailHref: BROWSE[sec.title] ?? "/free-coloring-pages",
    here: sec.items.length, email: EMAIL[sec.title]?.text ?? "More free by email", note: sec.description,
    images: EMAIL[sec.title]?.images ?? sec.items.map(it => it.preview), cover: COVER[sec.title.replace(/^Free /, "")] ?? "coloring" })),
];
const showSlides = [
  ...joy.slice(0, 3).map(p => ({ src: p.image, title: p.name, note: "Joy's Cursive", href: "/cursive-writing-practice?collection=cursive_handwritten" })),
  ...boxes.slice(1).map(b => ({ src: b.images[1] ?? b.images[0], title: b.title, note: b.email, href: b.href })),
];
const cursiveAgeGroups = ["Ages 6–8", "Ages 9–11", "Ages 12+", "Warm-Ups"];

function FreePrintableCard({name,slug,preview,pdf,color}: {name:string;slug:string;preview:string;pdf:string;color?:string}) {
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
      {color && <a className="free-color" href={`/creative-studio/color?design=${color}`} aria-label={`Color ${name} online`}>🎨 Color online</a>}
    </article>
  );
}

export default function FreePrintablesPage() {
  return (
    <main className="free-page">

      {/* Site-wide store header now comes from app/SiteHeader.tsx */}

      <section className="fp-top" aria-label="Free printables">
        <div className="fp-wrap fp-toprow">
          <div className="fp-offer">
            <span className="fp-kicker">FREE TO PRINT</span>
            <h1>Free Printables</h1>
            <p>Activities, calendars, coloring pages and cursive practice. Download a few right here, or enter your email and we&apos;ll send you the whole set, free.</p>
            <div className="fp-buttons">
              <a className="fp-btn fp-btn-white" href="#free-categories">Browse below</a>
              <a className="fp-btn fp-btn-ghost" href="/free-coloring-pages">Get them all by email</a>
            </div>
          </div>
          <FreeShowcase slides={showSlides} />
        </div>
        <div className="fp-wrap fp-boxes" id="free-categories">
          {boxes.map((b) => (
            <div key={b.title} className="fp-box">
              <h2 className="fp-sr">{b.title}</h2>
              <a href={b.href} className="fp-cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/free-covers/${b.cover}.jpg`} alt={b.title} loading="lazy"/>
                {b.isNew && <span className="fp-new">NEW</span>}
              </a>
              <span className="fp-box-note">{b.email}</span>
              <a className="fp-box-more" href={b.here > 0 ? b.href : b.emailHref}>{b.isNew ? "See Joy's sheets" : "See them all"}</a>
            </div>
          ))}
        </div>
      </section>
      <div className="free-collections">
        {sections.map((section) => (
          <section
            key={section.title}
            id={sectionId(section.title)}
            className="free-collection"
          >
            <h2>
              {section.emoji} {section.title}
            </h2>

            {section.title === "Free Cursive Practice" && (
              <p style={{margin:"4px 0 22px",fontSize:15}}>
                Want more practice? <a href="/cursive-writing-practice" style={{color:"#652C46",fontWeight:700,textDecoration:"underline"}}>Get 39 more cursive worksheets</a> free by email, including <a href="/cursive-writing-practice?collection=cursive_handwritten" style={{color:"#652C46",fontWeight:700,textDecoration:"underline"}}>Joy&apos;s Cursive</a>.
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

      <p className="free-note-line">
        ♡ Free for personal use. Please don&apos;t resell, share or upload the files elsewhere. Thank you for supporting NOVÉA ODELIS!
      </p>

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
          background: #FFFFFF;
        }

        .free-page {
          min-height: 100vh;
          background: #FFFFFF;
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
          border-bottom: 1px solid #E6E1DD;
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
          color: #FFFFFF;
        }


        .fp-top{background:#F4F1EE;text-align:left;padding-bottom:26px}
        .fp-wrap{max-width:1240px;margin:0 auto;padding-left:16px;padding-right:16px}
        .fp-toprow{display:flex;flex-wrap:wrap;gap:14px;padding-top:20px}
        .fp-offer{flex:1 1 380px;min-width:0;background:#652C46;color:#FFFFFF;border-radius:18px;padding:22px 24px;display:flex;flex-direction:column;justify-content:center;gap:10px}
        .free-page .fp-offer h1{margin:0;color:#FFFFFF;font-size:clamp(28px,3vw,36px);line-height:1.1}
        .fp-offer p{margin:0;color:#F7EAF0;font-size:15px;line-height:1.5}
        .fp-kicker{font-size:12px;font-weight:700;letter-spacing:2px;color:#F3D9E5}
        .fp-buttons{display:flex;gap:12px;flex-wrap:wrap}
        .free-page .fp-btn{font-weight:700;padding:11px 22px;border-radius:26px;font-size:15px;display:inline-block}
        .free-page .fp-btn-white{background:#FFFFFF;color:#652C46}
        .free-page .fp-btn-ghost{background:transparent;color:#FFFFFF;border:2px solid #FFFFFF}
        .fp-show{flex:1 1 380px;min-width:0;background:#FFFFFF;border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:6px}
        .fp-show-card{flex:1;display:flex;align-items:center;gap:16px;min-height:170px}
        .fp-show-card img{width:38%;max-height:200px;aspect-ratio:3/4;object-fit:cover;object-position:top;border-radius:10px;border:1px solid #EEE6E9;background:#fff}
        .fp-show-cap{display:flex;flex-direction:column;gap:4px;font-size:17px;color:#2B1D23}
        .fp-show-cap b{font-family:Georgia,serif;font-weight:normal;font-size:22px;color:#652C46}
        .fp-show-cap span{font-size:14px;color:#4D3A42}
        .fp-show-dots{display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap}
        .fp-show-dots button{border:0;background:transparent;cursor:pointer;font-size:24px;color:#652C46;min-width:36px;min-height:36px}
        .fp-show-dots .fp-dot{min-width:0;min-height:0;width:9px;height:9px;border-radius:50%;background:#CDBFC5;padding:0}
        .fp-show-dots .fp-dot-on{background:#652C46}
        @media(max-width:640px){.fp-show{display:none}}
        .fp-boxes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;padding-top:14px}
        @media(max-width:900px){.fp-boxes{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:520px){.fp-boxes{grid-template-columns:1fr}}
        .fp-box{background:#FFFFFF;border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:10px}
        .free-page .fp-box h2{margin:0;font-size:21px;color:#652C46;display:flex;align-items:center;gap:8px;flex-wrap:wrap;line-height:1.2}
        .fp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
        .fp-cover{position:relative;display:block;border-radius:12px;overflow:hidden;aspect-ratio:3/2;background:#F4F1EE}
        .fp-cover img{width:100%;height:100%;object-fit:cover;display:block}
        .fp-cover .fp-new{position:absolute;top:10px;right:10px}
        .fp-new{background:#E9B949;color:#3B2A12;font-family:Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:1px;padding:2px 8px;border-radius:10px}
        .fp-box-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
        @media(max-width:900px){.fp-box-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
        .fp-box-img{display:block;aspect-ratio:3/4;background:#F4F1EE;border-radius:10px;overflow:hidden}
        .fp-box-img img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
        .fp-box-note{font-size:13px;line-height:1.4;color:#4D3A42}
        .free-page .fp-box-more{margin-top:auto;font-weight:700;color:#652C46}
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
          color: #FFFFFF;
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
          background: #F4F1EE;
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

        .free-page .free-color {
          display: inline-block;
          margin: 8px auto 0;
          padding: 10px 16px;
          color: #652C46;
          font-size: .9rem;
          font-weight: bold;
          text-decoration: underline;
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
        .free-note-line { max-width: 760px; margin: 26px auto; padding: 0 20px; font-size: 13px; color: #6B5A62; text-align: center; }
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
          border-top: 1px solid #E6E1DD;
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
