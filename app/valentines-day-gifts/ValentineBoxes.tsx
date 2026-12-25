"use client";
import { useEffect, useState } from "react";

/** Owner 12/24: Valentine's boxes show real products (photo, name, price),
 * like the home page, instead of text links. Jewelry comes first. */
type Item = { blueprintId: number; title: string; category: string; image: string; priceFromCents?: number | null; priceVaries?: boolean };
const SHOP = "/creative-studio/products";
const plum = "#652C46";
const money = (c: number) => "$" + (c / 100).toFixed(2);
const shortName = (t: string) => t.replace(/\s*\([^)]*\)/g, "").replace(/,\s*\d+\s*oz\b.*$/i, "").replace(/\s{2,}/g, " ").trim() || t;
const href = (title: string) => SHOP + "?q=" + encodeURIComponent(title);
const JEWELRY = /\b(?:necklaces?|bracelets?|pendants?|charms?|lockets?|bangles?|cufflinks?)\b/i;

type Box = { title: string; note: string; more: string; link: string; tint: string; pick: (items: Item[], used: Set<string>) => Item[] };
function byWords(words: RegExp[], filter: (i: Item) => boolean = () => true) {
  return (items: Item[], used: Set<string>) => {
    const out: Item[] = [];
    for (const re of words) {
      const hit = items.find(i => re.test(i.title) && filter(i) && i.priceFromCents && !used.has(i.image));
      if (hit) { out.push(hit); used.add(hit.image); }
    }
    return out.slice(0, 4);
  };
}
const BOXES: Box[] = [
  { title: "Jewelry for your Valentine", note: "Engraved and photo pieces she'll wear.", more: "Shop all jewelry", link: SHOP + "?category=Jewelry", tint: "#FCE8EF",
    pick: (items, used) => {
      const list = items.filter(i => JEWELRY.test(i.title) && !/\bkey ?(?:chain|ring)/i.test(i.title) && i.priceFromCents && !used.has(i.image))
        .sort((a, b) => Number(!/heart/i.test(a.title)) - Number(!/heart/i.test(b.title)));
      const out = list.slice(0, 4); out.forEach(i => used.add(i.image)); return out;
    } },
  { title: "For her", note: "Something she'll use every day.", more: "Shop gifts for her", link: SHOP, tint: "#FFFFFF",
    pick: byWords([/\bmug\b/i, /blanket/i, /pillow/i, /candle/i, /tote/i]) },
  { title: "For him", note: "Practical, with a personal touch.", more: "Shop gifts for him", link: SHOP + "?category=Clothing", tint: "#FFFFFF",
    pick: byWords([/\b(?:t-shirt|tee)\b/i, /hoodie/i, /phone case/i, /tumbler|travel mug|stein/i, /\bmug\b/i],
      i => !/\b(?:ladies|women'?s|girls?|kids?|youth|baby|toddler|infant|pets?|dogs?|cats?)\b/i.test(i.title)) },
  { title: "For kids", note: "Little gifts for little Valentines.", more: "Shop kids & baby", link: SHOP + "?category=Kids", tint: "#FFFFFF",
    pick: (items, used) => {
      const out = byWords([/onesie|bodysuit/i, /swaddle|blanket/i, /\b(?:t-shirt|tee)\b/i, /hoodie|beanie/i, /puzzle/i], i => i.category === "Baby & Kids" || /\b(?:kids?|youth|toddler|baby)\b/i.test(i.title))(items, used);
      for (const i of items) { if (out.length >= 4) break; if (i.category === "Baby & Kids" && i.priceFromCents && !used.has(i.image) && !/changing pad|crib sheet/i.test(i.title)) { out.push(i); used.add(i.image); } }
      return out;
    } },
  { title: "Little extras", note: "Easy add-ons and class gifts.", more: "See all under $20", link: SHOP + "?price=under-20", tint: "#FFFFFF",
    pick: byWords([/sticker/i, /ornament/i, /keychain|key ?ring/i, /magnet/i, /bookmark/i], i => (i.priceFromCents ?? 99999) <= 2000) },
];

export default function ValentineBoxes() {
  const [items, setItems] = useState<Item[] | null>(null);
  useEffect(() => {
    fetch("/api/expansion-catalog").then(r => r.ok ? r.json() : null).then(j => {
      const list = Array.isArray(j?.items) ? j.items as Item[] : [];
      setItems(list.filter(i => typeof i.title === "string" && typeof i.image === "string" && i.image));
    }).catch(() => setItems([]));
  }, []);
  const used = new Set<string>();
  const filled = BOXES.map(b => ({ ...b, list: items ? b.pick(items, used) : [] }));
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12 }}>
    {filled.map(b => <section key={b.title} style={{ border: "1px solid #EADDE3", borderRadius: 16, padding: 16, background: b.tint, display: "flex", flexDirection: "column", gap: 10 }}>
      <div>
        <h2 style={{ fontFamily: "Georgia, serif", color: plum, margin: "0 0 2px", fontSize: 21 }}><a href={b.link} style={{ color: plum, textDecoration: "none" }}>{b.title}</a></h2>
        <p style={{ margin: 0, fontSize: 13, color: "#604f55" }}>{b.note}</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10 }}>
        {(items === null ? [null, null, null, null] : b.list).map((it, k) => it ?
          <a key={it.blueprintId} href={href(it.title)} style={{ textDecoration: "none", color: "#2B1D23", display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
            <span style={{ display: "block", aspectRatio: "1/1", background: "#F4F1EE", borderRadius: 10, overflow: "hidden" }}>
              <img src={it.image} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} /></span>
            <span style={{ fontSize: 12.5, lineHeight: 1.3 }}>{shortName(it.title)}</span>
            {it.priceFromCents ? <span style={{ fontSize: 13, fontWeight: 700, color: plum }}>{it.priceVaries ? "from " : ""}{money(it.priceFromCents)}</span> : null}
          </a> : <span key={k} aria-hidden="true" style={{ display: "block", aspectRatio: "1/1", background: "#EDE6E9", borderRadius: 10 }} />)}
      </div>
      <a href={b.link} style={{ marginTop: "auto", color: plum, fontWeight: 700 }}>{b.more}</a>
    </section>)}
  </div>;
}
