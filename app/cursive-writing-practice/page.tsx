import type { Metadata } from "next";
import Link from "next/link";
import { paidCursiveSheets } from "../../lib/paid-cursive";

const url = "https://noveaodelis.com/cursive-writing-practice";
const activityUrl = "/activity-center?collection=activity_cursive_writing";

export const metadata: Metadata = {
  title: "Printable Cursive Writing Worksheets for Kids | NOVÉA ODELIS",
  description:
    "Explore 20 printable cursive handwriting worksheets for ages 6–8, 9–11 and 12+. Preview traditional school-style cursive practice and choose affordable PDF bundles.",
  alternates: { canonical: url },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url,
    title: "Printable Cursive Writing Worksheets | NOVÉA ODELIS",
    description:
      "Cursive word and phrase practice for growing writers, ages 6–8, 9–11 and 12+. See real worksheet previews, then build your own printable PDF bundle.",
    siteName: "NOVÉA ODELIS",
  },
};

const bundles = [
  { count: 2, price: "$1.49", name: "Mini" },
  { count: 5, price: "$2.99", name: "Little" },
  { count: 10, price: "$4.99", name: "Happy" },
  { count: 20, price: "$7.99", name: "Mega" },
];

const ageGroups = [
  {
    age: "Ages 6–8",
    title: "Starting with cursive words",
    detail:
      "Begin with shorter, familiar words about school, animals, seasons, nature and family. These are introductory practice themes, not a requirement to write at a particular age.",
  },
  {
    age: "Ages 9–11",
    title: "Growing writing confidence",
    detail:
      "Practice longer words and connected phrases through friendly topics such as gardening, oceans, kindness and friendship.",
  },
  {
    age: "Ages 12+",
    title: "Phrases, sentences and seasonal writing",
    detail:
      "Keep practicing connected cursive with longer lines, positive messages, gratitude and seasonal language.",
  },
];

const previewSheets = [
  paidCursiveSheets[0],
  paidCursiveSheets[6],
  paidCursiveSheets[12],
  paidCursiveSheets[16],
];

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": url + "#collection",
      url,
      name: "Printable Cursive Writing Worksheets",
      description:
        "Traditional school-style cursive practice worksheets for ages 6–8, 9–11, and 12+. Twenty printable PDF designs available in select-your-own bundles.",
      isPartOf: { "@id": "https://noveaodelis.com/#website" },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: paidCursiveSheets.length,
        itemListElement: paidCursiveSheets.map((sheet, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: sheet.name,
        })),
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://noveaodelis.com/" },
        { "@type": "ListItem", position: 2, name: "Activity Center", item: "https://noveaodelis.com/activity-center" },
        { "@type": "ListItem", position: 3, name: "Cursive Writing Practice", item: url },
      ],
    },
  ],
};

export default function CursiveWritingPracticePage() {
  return (
    <main className="cursive-shop">
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData).replace(/</g, "\\u003c")}} />
      <div className="cursive-wrap">
        <nav aria-label="Breadcrumb" className="cursive-breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/activity-center">Activity Center</Link><span aria-hidden="true">/</span>
          <span aria-current="page">Cursive Writing Practice</span>
        </nav>

        <header className="cursive-hero">
          <div className="cursive-intro">
            <p className="cursive-kicker">NOVÉA ODELIS • PRINT-AT-HOME ACTIVITIES</p>
            <h1>Printable Cursive Writing Worksheets for Kids</h1>
            <p className="cursive-lead">
              Practice connected handwriting with words, phrases and sentences in
              traditional American school-style cursive. Choose from 20 printable
              worksheets designed around everyday, encouraging and seasonal themes.
            </p>
            <p>Browse by age group, preview the handwriting and build a PDF worksheet
              bundle in our Activity Center. You choose the pages you want.</p>
            <div className="cursive-actions">
              <Link className="cursive-primary" href={activityUrl}>Choose My Cursive Worksheets</Link>
              <Link className="cursive-secondary" href="/free-printables#free-cursive-practice">Try Free Cursive Practice</Link>
            </div>
            <p className="cursive-muted">Ages 6–8, 9–11 and 12+ · Printable PDFs · Choose 2, 5, 10 or 20 worksheets</p>
          </div>
          <div className="cursive-hero-preview">
            <img src={`/cursive-writing-practice/preview?id=${paidCursiveSheets[0].id}`}
              width={510} height={660} loading="eager" decoding="async"
              alt="Watermarked sample of NOVÉA beginner cursive worksheet with traditional school-style practice lines" />
            <span>REAL WORKSHEET PREVIEW · WATERMARKED</span>
          </div>
        </header>

        <section className="cursive-section" aria-labelledby="cursive-how-title">
          <h2 id="cursive-how-title">Cursive practice that grows with each writer</h2>
          <p className="cursive-section-lead">From simple first words to phrases and sentences, every page gives writers a way to practice at their own pace. Choose whichever level fits the learner.</p>
          <div className="cursive-levels">
            {ageGroups.map(group => {
              const worksheets = paidCursiveSheets.filter(sheet => sheet.age === group.age);
              return (
                <article className="cursive-level-card" key={group.age}>
                  <p className="cursive-age">{group.age} · {worksheets.length} worksheets</p>
                  <h3>{group.title}</h3>
                  <p>{group.detail}</p>
                  <ul>
                    {worksheets.map(sheet => (
                      <li key={sheet.id}>{sheet.name.replace(/^Cursive: /, "")}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        <section className="cursive-section" aria-labelledby="cursive-samples">
          <h2 id="cursive-samples">Preview the cursive handwriting pages</h2>
          <p className="cursive-section-lead">These are actual watermarked previews of worksheets in the collection. The purchased PDF downloads do not contain the preview watermark.</p>
          <div className="cursive-samples">
            {previewSheets.map(sheet => (
              <article className="cursive-sample" key={sheet.id}>
                <img src={`/cursive-writing-practice/preview?id=${sheet.id}`}
                  alt={`Watermarked printable ${sheet.name} cursive handwriting practice worksheet for ${sheet.age}`}
                  loading="lazy" decoding="async" width={500} height={650} />
                <h3>{sheet.name.replace(/^Cursive: /, "")}</h3>
                <p>{sheet.age} · {sheet.level}</p>
              </article>
            ))}
          </div>
          <p className="cursive-centered"><Link className="cursive-primary" href={activityUrl}>View All 20 Cursive Worksheets</Link></p>
        </section>

        <section className="cursive-section cursive-pricing" aria-labelledby="cursive-bundle-title">
          <h2 id="cursive-bundle-title">Choose your printable worksheet bundle</h2>
          <p className="cursive-section-lead">Purchase only the pages you select. You can also mix cursive worksheets with other eligible coloring and activity pages in Activity Center.</p>
          <div className="cursive-bundles">
            {bundles.map(bundle => (
              <Link className="cursive-bundle" key={bundle.count}
                href={`${activityUrl}&bundle=${bundle.count}`}
                aria-label={`Choose ${bundle.count} printable cursive worksheets for ${bundle.price}`}>
                <strong>{bundle.name}</strong>
                <span>{bundle.count} pages</span>
                <b>{bundle.price}</b>
                <span className="cursive-bundle-action">Choose pages</span>
              </Link>
            ))}
          </div>
          <p className="cursive-muted">Prices are for digital download bundles. No physical product will be shipped.</p>
        </section>

        <section className="cursive-section" aria-labelledby="cursive-faq-title">
          <h2 id="cursive-faq-title">A few helpful details</h2>
          <div className="cursive-faqs">
            <article><h3>What do I receive?</h3><p>After checkout, download your selected cursive worksheets as PDFs, individually or together in a ZIP file. Print them on your own paper at home.</p></article>
            <article><h3>Can I choose which worksheets I want?</h3><p>Yes. Choose a 2-, 5-, 10- or 20-page bundle and pick your favorite pages in Activity Center. You can mix eligible activity and coloring designs.</p></article>
            <article><h3>Are there free cursive worksheets too?</h3><p>Yes. Visit our <Link href="/free-printables#free-cursive-practice">Free Cursive Practice</Link> section for sample handwriting activities, including Christmas-themed practice.</p></article>
            <article><h3>Can I print the worksheets more than once?</h3><p>Yes. Your purchased files may be printed again for your own personal use. They may not be resold or redistributed.</p></article>
          </div>
        </section>

        <section className="cursive-final">
          <h2>Ready to practice?</h2>
          <p>Pick the pages that suit your writer, then download and start writing.</p>
          <Link className="cursive-primary" href={activityUrl}>Shop Cursive Worksheets</Link>
        </section>
      </div>
      <style>{`
        .cursive-shop{background:#FCF6EF;color:#492D35;font-family:Arial,Helvetica,sans-serif;padding:24px 18px 70px;line-height:1.6}
        .cursive-shop *{box-sizing:border-box}
        .cursive-wrap{max-width:1170px;margin:0 auto}
        .cursive-breadcrumb{display:flex;flex-wrap:wrap;align-items:center;gap:9px;font-size:13px;margin:3px 0 24px}
        .cursive-breadcrumb a,.cursive-faqs a{color:#652C46;text-decoration:underline;text-underline-offset:4px}
        .cursive-hero{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(280px,.7fr);gap:38px;align-items:center;padding:38px;border-radius:25px;background:linear-gradient(125deg,#EADCE5,#F9EEE6 68%,#EEE5D8)}
        .cursive-kicker{color:#652C46;font-weight:800;font-size:12px;letter-spacing:.12em}
        .cursive-hero h1{font-family:Georgia,serif;font-weight:normal;line-height:1.14;font-size:clamp(31px,4vw,51px);margin:12px 0 22px;color:#602840}
        .cursive-hero p{margin:0 0 14px}
        .cursive-lead{font-size:18px;font-weight:600}
        .cursive-actions{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:24px 0 20px}
        .cursive-primary,.cursive-secondary{display:inline-flex;justify-content:center;align-items:center;text-align:center;text-decoration:none;border-radius:28px;padding:13px 19px;font-weight:750;min-height:46px}
        .cursive-primary{background:#652C46;color:white;border:2px solid #652C46}
        .cursive-secondary{background:#FFF9F4;color:#652C46;border:2px solid #BDA8B0}
        .cursive-primary:hover{background:#7B3D57;color:white}
        .cursive-secondary:hover{background:#F4E6ED}
        .cursive-muted{font-size:13px;color:#674E5B;line-height:1.6}
        .cursive-hero-preview{background:#FFFCF9;border:1px solid #D9C7CF;padding:14px;border-radius:16px;box-shadow:0 11px 32px rgba(70,30,45,.12);text-align:center}
        .cursive-hero-preview img{display:block;width:100%;height:auto;max-height:450px;object-fit:contain}
        .cursive-hero-preview span{display:block;color:#775666;font-size:11px;letter-spacing:.08em;font-weight:750;padding-top:10px}
        .cursive-section{padding:57px 8px 12px}
        .cursive-section h2,.cursive-final h2{font-family:Georgia,serif;font-size:clamp(25px,3vw,36px);font-weight:normal;color:#602840;line-height:1.23;margin:0 0 14px}
        .cursive-section-lead{max-width:820px;font-size:16px;margin:0 0 25px}
        .cursive-levels{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
        .cursive-level-card{background:#FFFDFB;padding:23px;border:1px solid #E0D1CF;border-radius:17px}
        .cursive-age{display:inline-block;background:#EEDDE8;border-radius:16px;padding:5px 12px;font-size:12px;color:#602840;font-weight:800;margin:0 0 12px}
        .cursive-level-card h3{font-family:Georgia,serif;color:#652C46;font-weight:normal;font-size:22px;line-height:1.3;margin:0 0 10px}
        .cursive-level-card p{margin:0 0 16px}
        .cursive-level-card ul{padding-left:22px;margin:0}
        .cursive-level-card li{padding:2px 0}
        .cursive-samples{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
        .cursive-sample{border-radius:14px;padding:12px;background:#FFFCF9;border:1px solid #DED1D4;box-shadow:0 4px 15px rgba(65,30,45,.05)}
        .cursive-sample img{width:100%;height:auto;aspect-ratio:0.77;object-fit:contain;background:white;border-radius:8px}
        .cursive-sample h3{font-size:16px;color:#652C46;margin:12px 0 2px;line-height:1.35}
        .cursive-sample p{font-size:13px;margin:0 0 5px}
        .cursive-centered{text-align:center;margin:26px 0 0}
        .cursive-pricing{margin-top:45px;background:#EEE5D8;padding:35px;border-radius:22px}
        .cursive-bundles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
        .cursive-bundle{background:#FFF9F4;border:1px solid #DAC5C7;border-radius:16px;text-decoration:none;color:#492D35;display:flex;align-items:center;flex-direction:column;gap:5px;padding:20px 12px}
        .cursive-bundle:hover{border-color:#652C46;box-shadow:0 3px 12px #652C4622}
        .cursive-bundle strong{font-size:15px}
        .cursive-bundle b{font-size:26px;color:#652C46}
        .cursive-bundle-action{color:#652C46;font-size:13px;text-decoration:underline;font-weight:750}
        .cursive-faqs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
        .cursive-faqs article{padding:20px;border-bottom:1px solid #DEC9CD}
        .cursive-faqs h3{font-size:17px;color:#652C46;margin:0 0 8px}
        .cursive-faqs p{margin:0}
        .cursive-final{margin-top:50px;text-align:center;padding:37px 16px;background:#EADCE5;border-radius:20px}
        .cursive-final p{margin:0 0 24px}
        .cursive-shop a:focus-visible{outline:3px solid #2F80A3;outline-offset:4px}
        @media(max-width:850px){.cursive-hero{grid-template-columns:1fr;padding:26px}.cursive-hero-preview{max-width:370px;margin:auto}.cursive-levels{grid-template-columns:1fr}.cursive-samples,.cursive-bundles{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:540px){.cursive-shop{padding:17px 12px 40px}.cursive-hero{padding:21px;gap:22px}.cursive-hero h1{font-size:33px}.cursive-pricing{padding:22px 14px}.cursive-section{padding:37px 2px 8px}.cursive-bundles{gap:9px}.cursive-samples{gap:9px}.cursive-sample{padding:8px}.cursive-actions a{width:100%}.cursive-faqs{grid-template-columns:1fr;gap:3px}}
      `}</style>
    </main>
  );
}
