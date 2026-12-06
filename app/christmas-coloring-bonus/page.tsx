import Link from "next/link";
import "./bonus.css";

export const metadata = {
  title: "New Free Christmas Coloring Pages | NOVÉA ODELIS",
  description: "Six hand-drawn Christmas coloring pages: a holiday kitten, snow globe village, toy train, cozy cocoa, nutcracker, and Santa's mailbox. Free to download and print.",
};

const pages = [
  { id: "christmas-bonus-kitten-stocking", name: "Kitten in a Christmas Stocking", note: "A festive kitten peeking from a decorated stocking" },
  { id: "christmas-bonus-toy-train", name: "Christmas Toy Train", note: "A classic toy train with holiday gifts" },
  { id: "christmas-bonus-village-snow-globe", name: "Christmas Village Snow Globe", note: "A snowy miniature village in a globe" },
  { id: "christmas-bonus-hot-cocoa", name: "Cozy Christmas Cocoa", note: "A warm cup of cocoa with holiday treats" },
  { id: "christmas-bonus-nutcracker", name: "Christmas Nutcracker", note: "A traditional holiday nutcracker" },
  { id: "christmas-bonus-santas-mailbox", name: "Santa's Christmas Mailbox", note: "Holiday mail, evergreen sprigs and snowflakes" },
];

export default function ChristmasBonusColoring() {
  return (
    <main className="christmas-bonus">
      <div className="christmas-inner">
        <nav aria-label="Christmas coloring navigation" className="christmas-nav">
          <Link href="/coloring-pages?collection=christmas">← Christmas Coloring Collection</Link>
          <Link href="/creative-studio">Creative Studio</Link>
        </nav>
        <header className="christmas-heading">
          <p className="christmas-kicker">NEW FREE PRINTABLES · CHRISTMAS</p>
          <h1>Hand-Drawn Christmas<br /><em>Coloring Pages</em></h1>
          <p>Enjoy a little extra holiday creativity. These new designs are free to download or print, with expressive black outlines, cheerful details, and plenty of space to color.</p>
          <p className="christmas-print-note">The previews and printable PDFs show the same uncolored black outlines. Each PDF is US Letter size (8.5 × 11 inches).</p>
        </header>
        <section className="christmas-grid" aria-label="Christmas coloring downloads">
          {pages.map((item) => {
            const preview = '/christmas-bonus/previews/' + item.id + '-preview.svg';
            const printable = '/christmas-bonus/printables/' + item.id + '.pdf';
            return (
              <article key={item.id} className="christmas-card">
                <a href={preview} target="_blank" rel="noopener noreferrer" aria-label={'View black-and-white preview of ' + item.name}>
                  <img src={preview} width={255} height={330} loading="lazy" alt={item.name + ' black and white Christmas coloring page preview, no color fill'} />
                </a>
                <h2>{item.name}</h2>
                <p>{item.note}</p>
                <div className="christmas-actions">
                  <a href={printable} target="_blank" rel="noopener noreferrer" className="christmas-print">Open Printable PDF ↗</a>
                  <a href={printable} download={item.id + '.pdf'} className="christmas-download">Download PDF</a>
                </div>
              </article>
            );
          })}
        </section>
        <div className="christmas-help">
          <strong>How to print</strong>
          <p>Choose <em>Open Printable PDF</em> to preview and print, or choose <em>Download PDF</em> to save the page. Print on US Letter paper (8.5 × 11 inches) using Fit to Page. All images remain black-and-white with no color fill.</p>
          <Link href="/coloring-pages?collection=christmas">Browse the original Christmas bundle collection →</Link>
        </div>
      </div>
      <footer className="christmas-footer">
        <span>© 2026 NOVÉA ODELIS</span>
        <a href="mailto:noveaprintables@gmail.com">Contact Us: noveaprintables@gmail.com</a>
      </footer>
    </main>
  );
}
