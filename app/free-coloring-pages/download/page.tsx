"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { FREE_PRINTABLES, SECTION_NAMES, groupsOf, cleanPreviewUrl, type FreePrintable } from "../../../lib/free-printables";
import { cleanWant } from "../../../lib/free-pages-options";
import { designForPrintable } from "../../../lib/coloring-designs";

/** Emailed download page. Each printable downloads on its own, or shoppers
 * tick several (or "Select all" in a group) and get them as ONE PDF
 * (owner, 12/21). The PDFs are joined in the browser, so there's no server
 * size limit; MAX_PICK keeps phones from running out of memory. */
const plum = "#652C46";
const MAX_PICK = 40;
type Page = { id: string; name: string };
type Item = { key: string; name: string; image: string; url: string; colorId?: string; clean?: string };
export default function FreePagesDownload() {
  const [want, setWant] = useState<string[]>(["coloring"]);
  const [t, setT] = useState(""), [pages, setPages] = useState<Page[] | null>(null), [bad, setBad] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(""), [note, setNote] = useState("");
  const [group, setGroup] = useState("all");
  // Owner 12/26: the email link shows just the pages they asked for; the
  // rest stay one tap away.
  const [asked, setAsked] = useState<string[]>([]), [showAll, setShowAll] = useState(false);
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const tok = qs.get("t") || ""; setT(tok);
    // Links sent before the choice existed (no "want") show everything.
    setWant(qs.has("want") ? cleanWant(qs.get("want")) : Object.keys(SECTION_NAMES));
    const pick = (qs.get("pick") || "").split(",").filter(id => FREE_PRINTABLES.some(p => p.id === id)).slice(0, MAX_PICK);
    if (pick.length) { setPicked(pick); setAsked(pick); setNote("Your picks are ticked. Press Download to get them as one PDF."); }
    fetch("/api/free-pages/check?t=" + encodeURIComponent(tok), { cache: "no-store" }).then(r => r.json())
      .then((j: { valid?: boolean; pages?: Page[] }) => { if (j.valid && j.pages) setPages(j.pages); else setBad(true); }).catch(() => setBad(true));
  }, []);
  const tq = encodeURIComponent(t);
  const studio: Item[] = (pages ?? []).map(p => ({ key: "s:" + p.id, name: p.name, image: `/creative-studio/designs/v2/${p.id}.png`,
    url: `/api/free-pages/pdf?id=${encodeURIComponent(p.id)}&t=${tq}`,
    // Christmas Cottage is print-only (hidden from online coloring, owner 12/21).
    colorId: ["christmas-cottage-2026", "christmas-woodland-friends-2026"].includes(p.id) ? undefined : p.id }));
  const itemOf = (p: FreePrintable): Item => ({ key: p.id, name: p.name, image: p.image, clean: cleanPreviewUrl(p.id), url: `/api/free-pages/printable?id=${encodeURIComponent(p.id)}&t=${tq}`,
    // Pages that also have a clean online version (owner, 12/22).
    colorId: designForPrintable(p.id)?.id });
  const all: Item[] = [...studio, ...FREE_PRINTABLES.map(itemOf)];

  function toggle(keys: string[], on: boolean) {
    setNote("");
    setPicked(cur => {
      const next = on ? [...cur, ...keys.filter(k => !cur.includes(k))] : cur.filter(k => !keys.includes(k));
      if (next.length > MAX_PICK) { setNote(`You can pick up to ${MAX_PICK} at a time. Download these, then pick more.`); return cur; }
      return next;
    });
  }
  async function downloadPicked() {
    const list = all.filter(i => picked.includes(i.key));
    if (!list.length) return;
    setNote("");
    try {
      const { PDFDocument } = await import("pdf-lib");
      const out = await PDFDocument.create();
      const failed: string[] = [];
      for (let i = 0; i < list.length; i++) {
        setBusy(`Preparing ${i + 1} of ${list.length}…`);
        try {
          const r = await fetch(list[i].url);
          if (!r.ok) throw new Error(String(r.status));
          const src = await PDFDocument.load(await r.arrayBuffer(), { ignoreEncryption: true });
          for (const pg of await out.copyPages(src, src.getPageIndices())) out.addPage(pg);
        } catch { failed.push(list[i].name); }
      }
      if (!out.getPageCount()) throw new Error("none");
      const blob = new Blob([new Uint8Array(await out.save())], { type: "application/pdf" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "novea-free-printables.pdf";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      setNote(failed.length ? `Done, except: ${failed.join(", ")}. Try those one at a time.` : `Done! ${list.length} printables in one PDF.`);
      if (!failed.length) setPicked([]);
    } catch {
      setNote("Sorry, that didn't work. Please try fewer at a time, or download them one by one.");
    } finally { setBusy(""); }
  }

  const card = (i: Item, big = false) => {
    const on = picked.includes(i.key);
    return <div key={i.key} style={{ border: `${on ? 2 : 1}px solid ${on ? plum : "#eadde3"}`, borderRadius: 12, padding: big ? 10 : 8,
      background: on ? "#FBF4F7" : "#fff", textAlign: "center", position: "relative" }}>
      <label style={{ display: "block", cursor: "pointer" }}>
        <input type="checkbox" checked={on} onChange={e => toggle([i.key], e.target.checked)} aria-label={"Select " + i.name}
          style={{ position: "absolute", top: 8, left: 8, width: 22, height: 22, accentColor: plum }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={i.clean || i.image} onError={e => { const im = e.currentTarget; if (!im.dataset.fb) { im.dataset.fb = "1"; im.src = i.image; } }} alt={i.name} loading="lazy" style={{ width: "100%", aspectRatio: "3 / 4", objectFit: "contain", background: "#fff" }} />
        <div style={{ fontSize: big ? 15 : 13, fontWeight: 700, margin: "6px 0", fontFamily: big ? "Georgia, serif" : undefined, color: big ? plum : undefined }}>{i.name}</div>
      </label>
      <a href={i.url} style={{ display: "block", border: `1px solid ${plum}`, color: plum, borderRadius: 8, padding: 5, fontWeight: 700, textDecoration: "none", fontSize: 13 }}>Download PDF</a>
      {i.colorId && <Link href={`/creative-studio/color?design=${i.colorId}`} style={{ display: "block", marginTop: 6, background: plum, color: "#fff",
        borderRadius: 8, padding: 5, fontWeight: 700, textDecoration: "none", fontSize: 13 }}>Color online &amp; put on a gift</Link>}
    </div>;
  };
  const selectAll = (items: Item[], label: string) => {
    const keys = items.map(i => i.key), allOn = keys.every(k => picked.includes(k));
    return <button type="button" onClick={() => toggle(keys, !allOn)} style={{ background: "none", border: `1px solid ${plum}`, color: plum,
      borderRadius: 18, padding: "5px 12px", fontWeight: 700, fontSize: 13, cursor: "pointer", marginLeft: 10, verticalAlign: "middle" }}>
      {allOn ? "Clear " + label : `Select all ${items.length}`}</button>;
  };
  const sections = (Object.keys(SECTION_NAMES) as FreePrintable["section"][]).filter(s => want.includes(s));

  return <main style={{ maxWidth: 1000, margin: "0 auto", padding: "28px 18px 110px", color: "#3a2a31" }}>
    <h1 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 34, textAlign: "center", margin: "0 0 8px" }}>Your free printables</h1>
    {bad && <div style={{ textAlign: "center" }}><p>This download link has expired or isn&apos;t valid.</p>
      <Link href="/free-coloring-pages" style={{ color: plum, fontWeight: 700 }}>Get a new link →</Link></div>}
    {!bad && !pages && <p role="status" style={{ textAlign: "center" }}>Loading…</p>}
    {pages && asked.length > 0 && !showAll && <>
      <p style={{ textAlign: "center", margin: "0 0 18px" }}>Here are the pages you picked. Tap <b>Download selected</b> to get them as one PDF, or <b>Download PDF</b> for one.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 12 }}>
        {FREE_PRINTABLES.filter(p => asked.includes(p.id)).map(itemOf).map(i => card(i))}</div>
      <p style={{ textAlign: "center", marginTop: 26 }}>
        <button type="button" onClick={() => setShowAll(true)} style={{ background: "none", border: `2px solid ${plum}`, color: plum,
          borderRadius: 22, padding: "10px 18px", fontWeight: 700, cursor: "pointer" }}>See more free pages</button></p>
    </>}
    {pages && (asked.length === 0 || showAll) && <>
      <p style={{ textAlign: "center", margin: "0 0 6px" }}>Tap <b>Download PDF</b> for one, or tick the boxes (or <b>Select all</b>) and download them together as one PDF.</p>
      {/* Categories (owner, 12/21): show one group at a time, or everything. */}
      <nav aria-label="Categories" style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", margin: "16px 0 4px" }}>
        {[["all", "All"] as [string, string], ...(want.includes("coloring") ? [["studio", "Color online"] as [string, string]] : []),
          ...sections.flatMap(s => groupsOf(s).map(g => [g.id, g.name] as [string, string]))].map(([id, label]) =>
          <button key={id} type="button" onClick={() => setGroup(id)} aria-pressed={group === id}
            style={{ border: `2px solid ${group === id ? plum : "#E3D6DC"}`, background: group === id ? plum : "#fff", color: group === id ? "#fff" : plum,
              borderRadius: 20, padding: "7px 14px", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>{label}</button>)}
      </nav>
      {sections.filter(s => group === "all" || (group === "studio" ? s === "coloring" : groupsOf(s).some(g => g.id === group))).map(section => <section key={section} id={section} aria-label={SECTION_NAMES[section]}>
        <h2 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 28, textAlign: "center", margin: "34px 0 4px" }}>{SECTION_NAMES[section]}</h2>
        {section === "coloring" && (group === "all" || group === "studio") && <div>
          <h3 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 21, margin: "18px 0 10px" }}>Color online or print {selectAll(studio, "these")}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 12 }}>{studio.map(i => card(i, true))}</div>
        </div>}
        {groupsOf(section).filter(g => group === "all" || g.id === group).map(g => { const items = FREE_PRINTABLES.filter(p => p.section === section && p.group === g.id).map(itemOf);
          return <div key={g.id}>
            <h3 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 21, margin: "22px 0 10px" }}>
              {groupsOf(section).length > 1 || section === "coloring" ? g.name : ""}{selectAll(items, "these")}</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 12 }}>{items.map(i => card(i))}</div>
          </div>; })}
      </section>)}
      {want.length < Object.keys(SECTION_NAMES).length && <p style={{ textAlign: "center", marginTop: 30 }}>Want more?{" "}
        <Link href="/free-coloring-pages" style={{ color: plum, fontWeight: 700 }}>Get our other free printables →</Link></p>}
      <p style={{ textAlign: "center", fontSize: 13, color: "#6b5a62", marginTop: 22 }}>Free for personal use. Please don&apos;t resell or share the files.</p>
    </>}
    {(picked.length > 0 || note) && <div role="region" aria-label="Selected printables" style={{ position: "fixed", left: 0, right: 0, bottom: 0, background: "#fff",
      borderTop: `2px solid ${plum}`, boxShadow: "0 -4px 16px #0002", padding: "12px 16px", display: "flex", flexWrap: "wrap", gap: 10,
      alignItems: "center", justifyContent: "center", zIndex: 50 }}>
      {picked.length > 0 && <>
        <b>{picked.length} selected</b>
        <button type="button" disabled={!!busy} onClick={downloadPicked} style={{ background: plum, color: "#fff", border: "none", borderRadius: 10,
          padding: "11px 18px", fontWeight: 700, fontSize: 15, cursor: busy ? "wait" : "pointer" }}>{busy || "Download selected (one PDF)"}</button>
        <button type="button" disabled={!!busy} onClick={() => { setPicked([]); setNote(""); }} style={{ background: "none", border: "none", color: plum,
          textDecoration: "underline", fontWeight: 700, cursor: "pointer" }}>Clear</button></>}
      {note && <span role="status" style={{ fontSize: 14, color: "#4D3A42", flexBasis: "100%", textAlign: "center" }}>{note}</span>}
    </div>}
  </main>;
}
