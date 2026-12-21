"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

/** Owner tool (12/21): turn the clean original PDFs into clean preview
 * pictures for the free printables pages. Runs in this browser; nothing is
 * sold, changed or deleted. Pictures that already exist are skipped. */
type Item = { id: string; name: string; section: string; done: boolean };
async function ownerPost(json: unknown, raw = false) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw Error("Sign in to NOVÉA Management first.");
  const r = await fetch("/api/admin/clean-previews", { method: "POST", cache: "no-store",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(json) });
  if (raw && r.ok && r.headers.get("content-type")?.includes("pdf")) return r.arrayBuffer();
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(String((body as { error?: string }).error ?? "HTTP " + r.status));
  return body;
}
type Pdfjs = { GlobalWorkerOptions: { workerSrc: string }; getDocument: (s: { data: ArrayBuffer }) => { promise: Promise<{ getPage: (n: number) => Promise<{
  getViewport: (o: { scale: number }) => { width: number; height: number }; render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> } }> }> } };

export default function CleanPreviews() {
  const [items, setItems] = useState<Item[] | null>(null), [err, setErr] = useState(""), [log, setLog] = useState<string[]>([]);
  const [running, setRunning] = useState(false), [count, setCount] = useState(0);
  async function load() { try { const r = await ownerPost({ action: "list" }) as { items: Item[] }; setItems(r.items); setErr(""); } catch (e) { setErr(e instanceof Error ? e.message : "Error"); } }
  useEffect(() => { void load(); }, []);
  async function run(redo: boolean) {
    if (!items) return;
    setRunning(true); setLog([]); setCount(0);
    const pdfjs = await import(/* webpackIgnore: true */ "/pdfjs/pdf.min.mjs" as string) as Pdfjs;
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
    const todo = items.filter(i => redo || !i.done);
    let n = 0;
    const one = async (i: Item) => {
      try {
        let bytes: ArrayBuffer;
        const r = await ownerPost({ action: "pdf", id: i.id }, true);
        if (r instanceof ArrayBuffer) bytes = r;
        else { const f = await fetch((r as { url: string }).url); if (!f.ok) throw Error("download " + f.status); bytes = await f.arrayBuffer(); }
        const doc = await pdfjs.getDocument({ data: bytes }).promise;
        const page = await doc.getPage(1);
        const base = page.getViewport({ scale: 1 }), scale = 600 / Math.max(base.width, base.height);
        const vp = page.getViewport({ scale });
        const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: g, viewport: vp }).promise;
        await ownerPost({ action: "save", id: i.id, jpeg: c.toDataURL("image/jpeg", .85) });
      } catch (e) { setLog(l => [...l, `${i.name}: ${e instanceof Error ? e.message : "failed"}`]); }
      setCount(++n);
    };
    const queue = [...todo];
    await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) await one(queue.shift()!); }));
    setRunning(false); await load();
  }
  const done = items?.filter(i => i.done).length ?? 0;
  return <main style={{ maxWidth: 760, margin: "30px auto", padding: 16, fontFamily: "Arial, sans-serif", color: "#2B1D23" }}>
    <h1 style={{ fontFamily: "Georgia, serif", color: "#652C46" }}>Clean preview pictures</h1>
    <p>Makes small, clean preview pictures (no watermark) for every free printable from your original PDFs. Customers still get the PDFs only by email.
      Keep this page open until it finishes; it takes a few minutes.</p>
    {err && <p role="alert" style={{ color: "#8a1f3d", fontWeight: 700 }}>{err}</p>}
    {items && <>
      <p><b>{done} of {items.length}</b> have clean previews.</p>
      <button type="button" disabled={running || done === items.length} onClick={() => void run(false)}
        style={{ background: "#652C46", color: "#fff", border: "none", borderRadius: 10, padding: "12px 20px", fontWeight: 700, fontSize: 16, cursor: "pointer" }}>
        {running ? `Working… ${count} of ${items.filter(i => !i.done).length}` : done === items.length ? "All done ✓" : "Make clean previews"}</button>
      {" "}<button type="button" disabled={running} onClick={() => { if (window.confirm("Redo all previews?")) void run(true); }}
        style={{ background: "none", border: "1px solid #652C46", color: "#652C46", borderRadius: 10, padding: "11px 16px", cursor: "pointer" }}>Redo all</button>
      {log.length > 0 && <><h2 style={{ fontSize: 18 }}>Couldn&apos;t make these ({log.length})</h2><ul>{log.map(l => <li key={l}>{l}</li>)}</ul></>}
    </>}
  </main>;
}
