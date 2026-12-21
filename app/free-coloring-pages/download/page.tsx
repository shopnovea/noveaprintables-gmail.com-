"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { FREE_PRINTABLES, SECTION_NAMES, groupsOf, type FreePrintable } from "../../../lib/free-printables";
import { cleanWant } from "../../../lib/free-pages-options";
const plum = "#652C46";
type Page = { id: string; name: string };
export default function FreePagesDownload() {
  const [want, setWant] = useState<string[]>(["coloring"]);
  const [t, setT] = useState(""), [pages, setPages] = useState<Page[] | null>(null), [bad, setBad] = useState(false);
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const tok = qs.get("t") || ""; setT(tok);
    // Links sent before the choice existed (no "want") show everything.
    setWant(qs.has("want") ? cleanWant(qs.get("want")) : Object.keys(SECTION_NAMES));
    fetch("/api/free-pages/check?t=" + encodeURIComponent(tok), { cache: "no-store" }).then(r => r.json())
      .then((j: { valid?: boolean; pages?: Page[] }) => { if (j.valid && j.pages) setPages(j.pages); else setBad(true); }).catch(() => setBad(true));
  }, []);
  const pdf = (id: string) => `/api/free-pages/pdf?id=${encodeURIComponent(id)}&t=${encodeURIComponent(t)}`;
  return <main style={{ maxWidth: 1000, margin: "0 auto", padding: "28px 18px 60px", color: "#3a2a31" }}>
    <h1 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 34, textAlign: "center", margin: "0 0 8px" }}>Your free printables</h1>
    {bad && <div style={{ textAlign: "center" }}><p>This download link has expired or isn&apos;t valid.</p>
      <Link href="/free-coloring-pages" style={{ color: plum, fontWeight: 700 }}>Get a new link →</Link></div>}
    {!bad && !pages && <p role="status" style={{ textAlign: "center" }}>Loading…</p>}
    {pages && <>
      {want.includes("coloring") && <>
      <p style={{ textAlign: "center", margin: "0 0 16px" }}>Print at home, or color online and put your design on a gift.</p>
      <p style={{ textAlign: "center" }}><a href={pdf("all")} style={{ display: "inline-block", background: plum, color: "#fff", padding: "12px 22px",
        borderRadius: 10, fontWeight: 700, textDecoration: "none" }}>Download all {pages.length} pages (PDF)</a></p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 14, marginTop: 22 }}>
        {pages.map(p => <div key={p.id} style={{ border: "1px solid #eadde3", borderRadius: 12, padding: 10, background: "#fff", textAlign: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/creative-studio/designs/v2/${p.id}.png`} alt={`${p.name} coloring page`} loading="lazy"
            style={{ width: "100%", aspectRatio: "3 / 4", objectFit: "contain", background: "#fff" }} />
          <div style={{ fontFamily: "Georgia, serif", color: plum, fontWeight: 700, margin: "6px 0" }}>{p.name}</div>
          <a href={pdf(p.id)} style={{ display: "block", border: `1px solid ${plum}`, color: plum, borderRadius: 8, padding: "6px", fontWeight: 700, textDecoration: "none", fontSize: 14 }}>Download PDF</a>
          <Link href={`/creative-studio/editor?design=${p.id}`} style={{ display: "block", marginTop: 6, background: plum, color: "#fff", borderRadius: 8, padding: "6px", fontWeight: 700, textDecoration: "none", fontSize: 14 }}>Color online &amp; put on a gift</Link>
        </div>)}
      </div>
      </>}
      {want.length > 1 && <nav aria-label="Jump to" style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginTop: 34 }}>
        {(Object.keys(SECTION_NAMES) as FreePrintable["section"][]).filter(s => want.includes(s)).map(s => <a key={s} href={"#" + s}
          style={{ border: "2px solid #E3D6DC", borderRadius: 22, padding: "8px 16px", color: plum, fontWeight: 700, textDecoration: "none", fontSize: 14 }}>{SECTION_NAMES[s]}</a>)}
      </nav>}
      {(Object.keys(SECTION_NAMES) as FreePrintable["section"][]).filter(s => want.includes(s)).map(section => <section key={section} id={section} aria-label={SECTION_NAMES[section]}>
        <h2 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 28, textAlign: "center", margin: "40px 0 4px" }}>
          {section === "coloring" ? "More coloring pages" : SECTION_NAMES[section]}</h2>
        <p style={{ textAlign: "center", margin: "0 0 6px", fontSize: 14 }}>Tap one to download its PDF.</p>
        {groupsOf(section).map(g => <div key={g.id}>
          {groupsOf(section).length > 1 && <h3 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 21, margin: "22px 0 10px" }}>{g.name}</h3>}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 12, marginTop: 10 }}>
            {FREE_PRINTABLES.filter(p => p.section === section && p.group === g.id).map(p => <a key={p.id} href={`/api/free-pages/printable?id=${encodeURIComponent(p.id)}&t=${encodeURIComponent(t)}`}
              style={{ border: "1px solid #eadde3", borderRadius: 12, padding: 8, background: "#fff", textAlign: "center", textDecoration: "none", color: "#3a2a31" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt={p.name} loading="lazy" style={{ width: "100%", aspectRatio: "3 / 4", objectFit: "contain", background: "#fff" }} />
              <div style={{ fontSize: 13, fontWeight: 700, margin: "6px 0" }}>{p.name}</div>
              <div style={{ border: `1px solid ${plum}`, color: plum, borderRadius: 8, padding: 5, fontWeight: 700, fontSize: 13 }}>Download PDF</div>
            </a>)}
          </div>
        </div>)}
      </section>)}
      {want.length < Object.keys(SECTION_NAMES).length && <p style={{ textAlign: "center", marginTop: 30 }}>Want more?{" "}
        <Link href="/free-coloring-pages" style={{ color: plum, fontWeight: 700 }}>Get our other free printables →</Link></p>}
      <p style={{ textAlign: "center", fontSize: 13, color: "#6b5a62", marginTop: 22 }}>Free for personal use. Please don&apos;t resell or share the files.</p>
    </>}
  </main>;
}
