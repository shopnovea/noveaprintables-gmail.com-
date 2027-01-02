"use client";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";

/** Owner 1/2: every product with its price, cost and profit, sortable (was: only options under $5).
 *  Checking only looks. "Show the one-spot cost" re-prices the hidden cost check, never the shop. */
type Option = { variantId: number; option: string; priceCents: number; costCents: number; costIsLive: boolean; shippingCents: number; profitCents: number };
type View = { printer?: string; spots?: string[]; canPriceOneSpot?: boolean; options?: Option[] };
type Row = { title: string; id?: number; hidden: boolean; printer: string; spots: string[]; canFix: boolean; options: Option[] };
type Key = "title" | "printer" | "cost" | "ship" | "price" | "profit";
type Show = "all" | "low" | "loss" | "spots";
const SAVED = "novea-profit-list-v1", CHANGING = "novea-profit-list-changing";
const plum = "#652C46";
const money = (c: number) => (c < 0 ? "-$" : "$") + (Math.abs(c) / 100).toFixed(2);
const cell = { padding: "8px", borderBottom: "1px solid #eee", fontSize: 14, textAlign: "left", verticalAlign: "top" } as const;
const btn = { background: plum, color: "white", border: "none", borderRadius: 8, padding: "12px 18px", fontWeight: 700, cursor: "pointer", fontSize: 16 } as const;
const small = { background: "white", color: plum, border: "1px solid " + plum, borderRadius: 8, padding: "5px 10px", fontWeight: 700, cursor: "pointer", fontSize: 13 } as const;
const range = (r: Row, f: (o: Option) => number): [number, number] => { const v = r.options.map(f); return [Math.min(...v), Math.max(...v)]; };
const show2 = ([a, b]: [number, number]) => a === b ? money(a) : money(a) + " – " + money(b);
const PICK: Record<Exclude<Key, "title" | "printer">, (o: Option) => number> = {
  cost: o => o.costCents, ship: o => o.shippingCents, price: o => o.priceCents, profit: o => o.profitCents };

export default function ProfitList({ post }: { post: (path: string, json: unknown) => Promise<Record<string, unknown>> }) {
  const [rows, setRows] = useState<Row[]>([]), [failed, setFailed] = useState<string[]>([]);
  const [busy, setBusy] = useState(false), [note, setNote] = useState(""), [rowBusy, setRowBusy] = useState(""), [rowNote, setRowNote] = useState<{ title: string; text: string } | null>(null);
  const [when, setWhen] = useState(0);
  const [sort, setSort] = useState<{ key: Key; up: boolean }>({ key: "profit", up: true });
  const [show, setShow] = useState<Show>("all"), [withHidden, setWithHidden] = useState(false) /* false = in the shop, true = the ones she hid */, [q, setQ] = useState("");
  const [open, setOpen] = useState("");
  const latest = useRef<Row[]>([]); latest.current = rows;
  const readSaved = () => { try { return JSON.parse(localStorage.getItem(SAVED) ?? "null") as { when: number; rows: Row[] } | null; } catch { return null; } };
  // The last list stays after opening Change price and coming back, and that product updates itself.
  useEffect(() => {
    const s = readSaved();
    if (s && Array.isArray(s.rows) && s.rows.length) { setRows(s.rows); setWhen(s.when); latest.current = s.rows; }
    const back = () => {
      let t = ""; try { t = localStorage.getItem(CHANGING) ?? ""; localStorage.removeItem(CHANGING); } catch { /* no storage */ }
      const row = t ? latest.current.find(r => r.title === t) : undefined;
      if (row) { setWithHidden(row.hidden); void one(row, "load"); }
    };
    back();
    const shown = () => { if (document.visibilityState === "visible") back(); };
    window.addEventListener("pageshow", back); document.addEventListener("visibilitychange", shown);
    return () => { window.removeEventListener("pageshow", back); document.removeEventListener("visibilitychange", shown); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const save = (list: Row[], at: number) => { try { localStorage.setItem(SAVED, JSON.stringify({ when: at, rows: list })); } catch { /* full */ } };
  const toRow = (title: string, hidden: boolean, v: View): Row =>
    ({ title, hidden, printer: v.printer ?? "", spots: v.spots ?? [], canFix: v.canPriceOneSpot === true, options: v.options ?? [] });

  async function run(hiddenOnes = false) {
    const keep = rows.filter(r => r.hidden !== hiddenOnes);
    setBusy(true); setWithHidden(hiddenOnes); setShow("all"); setRows(keep); setFailed([]); setNote("Getting your product list…");
    try {
      const r = await post("/api/admin/price-tool", { action: "list" }) as { titles?: string[]; hidden?: { id: number; title: string }[] };
      const ids = new Map((r.hidden ?? []).map(h => [h.title, h.id]));
      const names = hiddenOnes ? [...ids.keys()] : r.titles ?? [], total = names.length, found: Row[] = [];
      let todo = [...names], bad: string[] = [], done = 0;
      const pass = async (again: boolean) => {
        const list = todo; bad = [];
        const worker = async () => { for (;;) { const t = list.shift(); if (t === undefined) return;
          try { const row = { id: ids.get(t), ...toRow(t, hiddenOnes, await post("/api/admin/price-tool", { action: "load", title: t }) as View) };
            if (row.options.length) { found.push(row); setRows([...keep, ...found]); } }
          catch { bad.push(t); }
          done++; setNote(again ? "Trying a few again…" : "Checked " + done + " of " + total + " products…"); } };
        await Promise.all([worker(), worker(), worker()]);
      };
      await pass(false);
      if (bad.length) { todo = bad; await pass(true); }
      setFailed(bad);
      const at = Date.now(); setWhen(at); save([...keep, ...found], at);
      setNote("Done. " + found.length + " " + (hiddenOnes ? "hidden " : "") + "products checked. Nothing was changed.");
    } catch (e) { setNote(e instanceof Error ? e.message : "Check stopped."); }
    setBusy(false);
  }
  async function one(row: Row, action: "load" | "oneSpot") {
    setRowBusy(row.title); setNote(""); setRowNote(null);
    try {
      const fresh: Row = { id: row.id, ...toRow(row.title, row.hidden, await post("/api/admin/price-tool", { action, title: row.title, fresh: true }) as View) };
      if (fresh.options.length) { const list = latest.current.map(r => r.title === row.title ? fresh : r); setRows(list); save(list, when || Number(readSaved()?.when) || Date.now()); }
      setRowNote({ title: row.title, text: action === "oneSpot" ? "Now shows the one-spot cost ✓" : "Updated ✓" });
    } catch (e) { setRowNote({ title: row.title, text: e instanceof Error ? e.message : "Couldn't check." }); }
    setRowBusy("");
  }

  async function showAgain(row: Row) {
    if (!row.id || !window.confirm("Show " + row.title + " in your shop again?")) return;
    setRowBusy(row.title); setNote("");
    try {
      await post("/api/hidden-photos", { action: "showProduct", id: row.id, title: row.title });
      const list = rows.map(r => r.title === row.title ? { ...r, hidden: false } : r); setRows(list); save(list, when);
      setNote(row.title + " is back in your shop. Shoppers see it in a minute or two.");
    } catch (e) { setNote(row.title + ": " + (e instanceof Error ? e.message : "couldn't show it.")); }
    setRowBusy("");
  }

  const pool = useMemo(() => rows.filter(r => r.hidden === withHidden), [rows, withHidden]);
  const low = (r: Row) => range(r, PICK.profit)[0];
  const is: Record<Show, (r: Row) => boolean> = { all: () => true, low: r => low(r) < 500, loss: r => low(r) < 0, spots: r => r.canFix };
  const shown = pool.filter(is[show]).filter(r => r.title.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => {
    const k = sort.key, d = k === "title" || k === "printer" ? a[k].localeCompare(b[k])
      // Lowest first compares each product's lowest number; highest first compares its highest.
      : range(a, PICK[k])[sort.up ? 0 : 1] - range(b, PICK[k])[sort.up ? 0 : 1];
    return (sort.up ? d : -d) || a.title.localeCompare(b.title);
  });
  const head = (key: Key, label: string) => <th style={{ ...cell, whiteSpace: "nowrap" }} aria-sort={sort.key === key ? (sort.up ? "ascending" : "descending") : "none"}>
    <button type="button" onClick={() => setSort(s => ({ key, up: s.key === key ? !s.up : true }))}
      style={{ background: "none", border: "none", padding: 0, font: "inherit", fontWeight: 700, color: plum, cursor: "pointer" }}>
      {label} {sort.key === key ? (sort.up ? "▲" : "▼") : "↕"}</button></th>;

  return <section style={{ border: "1px solid #e3d6dc", borderRadius: 12, padding: "16px 18px", background: "white", marginTop: 22 }}>
    <h2 style={{ marginTop: 0 }}>All prices and profit</h2>
    <p>Every product with its price and profit, using Printify&apos;s <b>current</b> cost, U.S. shipping and the card fee. Takes a few minutes; keep this page open.
      Tap a column name to sort. Tap it again to flip the order.</p>
    <button type="button" style={{ ...btn, opacity: busy ? .6 : 1 }} disabled={busy || !!rowBusy} onClick={() => void run()}>
      {busy ? "Checking…" : rows.length ? "Check all prices again" : "Show all prices and profit"}</button>{" "}
    <button type="button" style={{ ...btn, background: "white", color: plum, border: "1px solid " + plum, opacity: busy ? .6 : 1 }} disabled={busy || !!rowBusy} onClick={() => void run(true)}>
      Check my hidden products</button>
    {when > 0 && !busy && <small style={{ marginLeft: 10, color: "#6b5a62" }}>Last checked {new Date(when).toLocaleString()}</small>}
    {note && <p role="status" style={{ fontWeight: 700 }}>{note}</p>}
    {rows.length > 0 && <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", margin: "14px 0 8px" }}>
        {([["all", "All"], ["low", "Under $5 profit"], ["loss", "Losing money"], ["spots", "Extra print spot"]] as const).map(([k, label]) =>
          <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)}
            style={{ ...small, ...(show === k ? { background: plum, color: "white" } : {}) }}>{label} ({pool.filter(is[k]).length})</button>)}
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Find a product" aria-label="Find a product" style={{ padding: 7, border: "1px solid #b9a2af", borderRadius: 8 }} />
        {(rows.some(r => r.hidden) || withHidden) && <span style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 14 }}>Looking at:
          {([[false, "In my shop"], [true, "Hidden"]] as const).map(([h, label]) => <button key={label} type="button" aria-pressed={withHidden === h} onClick={() => setWithHidden(h)}
            style={{ ...small, ...(withHidden === h ? { background: plum, color: "white" } : {}) }}>{label}</button>)}</span>}
      </div>
      <div style={{ overflow: "auto", maxHeight: "75vh" }}><table style={{ borderCollapse: "collapse", width: "100%", minWidth: 720 }}>
        <thead style={{ position: "sticky", top: 0, background: "#f7f3f5", zIndex: 1 }}><tr>
          {head("title", "Product")}{head("printer", "Printed by")}{head("cost", "Printify")}{head("ship", "Shipping")}{head("price", "Your price")}{head("profit", "Profit")}<th style={cell} /></tr></thead>
        <tbody>{shown.map(r => { const p = range(r, PICK.profit); return <Fragment key={r.title}>
          <tr>
            <td style={cell}><b>{r.title}</b>{r.hidden && <small> (hidden)</small>}<br />
              <button type="button" aria-expanded={open === r.title} onClick={() => setOpen(open === r.title ? "" : r.title)}
                style={{ background: "none", border: "none", padding: 0, color: plum, textDecoration: "underline", cursor: "pointer", fontSize: 13 }}>
                {open === r.title ? "Hide" : "See"} {r.options.length} option{r.options.length === 1 ? "" : "s"}</button></td>
            <td style={cell}>{r.printer || "—"}</td>
            <td style={cell}>{show2(range(r, PICK.cost))}{r.options.some(o => !o.costIsLive) ? " *" : ""}</td>
            <td style={cell}>{show2(range(r, PICK.ship))}</td>
            <td style={cell}>{show2(range(r, PICK.price))}</td>
            <td style={{ ...cell, fontWeight: 700, color: p[0] < 0 ? "#b3261e" : p[0] < 500 ? "#b26a00" : "#2F6B3E" }}>{show2(p)}
              {r.canFix && <><br /><small style={{ color: "#6b5a62", fontWeight: 400 }}>priced for {r.spots.join(" + ").replaceAll("_", " ")}</small></>}</td>
            <td style={cell}><a href={"/admin/fix-product?price=" + encodeURIComponent(r.title)}
              onClick={() => { try { localStorage.setItem(CHANGING, r.title); } catch { /* Update still works */ } }} style={{ color: plum, fontWeight: 700, whiteSpace: "nowrap" }}>Change price →</a>
              <div style={{ marginTop: 6 }}>{r.canFix ?
                <button type="button" style={small} disabled={busy || !!rowBusy} onClick={() => void one(r, "oneSpot")}>{rowBusy === r.title ? "Checking…" : "Show the one-spot cost"}</button> :
                <button type="button" style={small} disabled={busy || !!rowBusy} onClick={() => void one(r, "load")}>{rowBusy === r.title ? "Checking…" : "Update"}</button>}</div>
              {rowNote?.title === r.title && <small role="status" style={{ color: "#2F6B3E", fontWeight: 700 }}>{rowNote.text}</small>}
              {r.hidden && r.id && <div style={{ marginTop: 6 }}><button type="button" style={{ ...small, color: "#2F6B3E", borderColor: "#2F6B3E" }} disabled={busy || !!rowBusy} onClick={() => void showAgain(r)}>Show in shop again</button></div>}</td>
          </tr>
          {open === r.title && <tr><td colSpan={7} style={{ ...cell, background: "#fcfafb" }}>
            <table style={{ borderCollapse: "collapse", width: "100%" }}><tbody>{[...r.options].sort((a, b) => a.profitCents - b.profitCents).map(o => <tr key={o.variantId}>
              <td style={cell}>{o.option}</td><td style={cell}>{money(o.costCents)}{o.costIsLive ? "" : " *"}</td><td style={cell}>{money(o.shippingCents)} shipping</td>
              <td style={cell}>{money(o.priceCents)}</td><td style={{ ...cell, fontWeight: 700, color: o.profitCents < 0 ? "#b3261e" : o.profitCents < 500 ? "#b26a00" : "#2F6B3E" }}>{money(o.profitCents)} profit</td></tr>)}</tbody></table></td></tr>}
        </Fragment>; })}
        {!shown.length && <tr><td colSpan={7} style={cell}>None here.</td></tr>}</tbody>
      </table></div>
    </>}
    {rows.some(r => r.options.some(o => !o.costIsLive)) && <p style={{ fontSize: 13 }}>* Printify&apos;s current cost couldn&apos;t be read; the saved cost is shown.</p>}
    {failed.length > 0 && <p style={{ fontSize: 13 }}>Couldn&apos;t check: {failed.join(", ")}. Run again later.</p>}
    <p style={{ fontSize: 13, color: "#6b5a62" }}>Green = $5 or more on every option, orange = under $5, red = losing money. Shipping is the saved amount, and sales tax isn&apos;t included.
      Covers products on the newer price system (most of the shop).</p>
  </section>;
}
