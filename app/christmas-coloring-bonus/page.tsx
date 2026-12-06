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
          <p className="christmas-print-note">Each design is formatted for letter-size printing (8.5 × 11 inches). Open a design in your browser to print it or save it as a PDF.</p>
        </header>
        <section className="christmas-grid" aria-label="Christmas coloring downloads">
          {pages.map((item) => {
            const src = '/christmas-bonus/' + item.id + '.svg';
            return (
              <article key={item.id} className="christmas-card">
                <a href={src} target="_blank" rel="noopener noreferrer" aria-label={'Open printable ' + item.name}>
                  <img src={src} width={255} height={330} loading="lazy" alt={item.name + ' black and white Christmas coloring page'} />
                </a>
                <h2>{item.name}</h2>
                <p>{item.note}</p>
                <div className="christmas-actions">
                  <a href={src} target="_blank" rel="noopener noreferrer" className="christmas-print">Open &amp; Print ↗</a>
                  <a href={src} download={item.id + '.svg'} className="christmas-download">Save Coloring Page</a>
                </div>
              </article>
            );
          })}
        </section>
        <div className="christmas-help">
          <strong>How to print</strong>
          <p>Choose <em>Open &amp; Print</em>, then use your browser's Print command (Ctrl+P or Command+P). Choose your printer or <em>Save as PDF</em>. Set paper size to Letter and choose Fit to Page.</p>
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
