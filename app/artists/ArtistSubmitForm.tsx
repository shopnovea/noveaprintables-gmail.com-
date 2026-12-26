"use client";
import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { AGREEMENT_VERSION } from "../../lib/artist-agreement";

const plum = "#652C46";
const box: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "11px 12px", border: "1px solid #CDBFC5", borderRadius: 10, fontSize: 16, fontFamily: "inherit" };
const label: React.CSSProperties = { display: "block", fontWeight: 700, margin: "14px 0 6px" };

export default function ArtistSubmitForm() {
  const [f, setF] = useState({ name: "", email: "", credit: "", title: "", note: "", signature: "", website: "", payTo: "" });
  // Owner 12/26: up to 10 pictures at once, each with its own title.
  const [files, setFiles] = useState<Array<{ file: File; title: string }>>([]);
  const [kind, setKind] = useState<"lineart" | "color">("lineart");
  const [checks, setChecks] = useState({ adult: false, owns: false, agree: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string[] | null>(null);
  const [progress, setProgress] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  function pick(list: FileList | null) {
    const chosen = Array.from(list ?? []);
    if (chosen.length > 10) setError("You can send up to 10 pictures at a time. We kept the first 10.");
    else setError("");
    setFiles(chosen.slice(0, 10).map(file => ({ file,
      title: file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 100) })));
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    if (!files.length) { setError("Please choose your picture file."); return; }
    const bad = files.find(x => x.title.trim().length < 2);
    if (bad) { setError("Please give each picture a title."); return; }
    setBusy(true);
    const sent: string[] = [];
    try {
      const titles = files.map(x => x.title.trim());
      for (let i = 0; i < files.length; i++) {
        const { file, title } = files[i];
        setProgress(files.length > 1 ? `Sending picture ${i + 1} of ${files.length}…` : "");
        const base = { ...f, title, ...checks, kind, type: file.type, size: file.size };
        const call = async (stage: string, extra: object = {}) => {
          const r = await fetch("/api/artist-submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...base, ...extra, stage }) });
          const d = await r.json().catch(() => ({}));
          if (!r.ok || d.success !== true) throw Error((files.length > 1 ? `"${title}": ` : "") + (d.error || "Something went wrong. Please try again."));
          return d as { id: string; path?: string; token?: string };
        };
        const init = await call("init");
        if (init.path && init.token) {
          const { error: up } = await supabase.storage.from("artist-submissions").uploadToSignedUrl(init.path, init.token, file, { contentType: file.type });
          if (up) throw Error((files.length > 1 ? `"${title}": ` : "") + "The upload didn't finish. Please try again.");
          const last = i === files.length - 1;
          // One email for the whole batch, sent with the last picture.
          await call("finalize", { id: init.id, ...(last ? { batchTitles: [...sent, title] } : { quiet: true }) });
        }
        sent.push(title);
      }
      setDone(sent);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      setError(sent.length ? `We got ${sent.length} picture${sent.length > 1 ? "s" : ""} (${sent.join(", ")}). Then: ${msg}` : msg);
      if (sent.length) setFiles(files.slice(sent.length));
    }
    finally { setBusy(false); setProgress(""); }
  }

  if (done) return <div role="status" style={{ background: "#EEF7F0", border: "1px solid #B9DCC3", borderRadius: 14, padding: 20 }}>
    <h2 style={{ fontFamily: "Georgia, serif", color: "#1F6B3A", margin: "0 0 6px" }}>Thank you! We got {done.length > 1 ? `your ${done.length} pictures` : `“${done[0]}”`}.</h2>
    {done.length > 1 && <p style={{ margin: "0 0 8px" }}>{done.map(t => `“${t}”`).join(", ")}</p>}
    <p style={{ margin: 0, lineHeight: 1.6 }}>We emailed you a copy of the agreement you signed. We review every picture and will email you either way.</p>
    <button type="button" onClick={() => { setDone(null); setFiles([]); setF({ ...f, title: "", note: "" }); }}
      style={{ marginTop: 14, background: "#fff", color: plum, border: `2px solid ${plum}`, borderRadius: 22, padding: "10px 18px", fontWeight: 700, cursor: "pointer" }}>Send more pictures</button>
  </div>;

  return <form onSubmit={submit} style={{ background: "#fff", border: "1px solid #EADDE3", borderRadius: 16, padding: "8px 20px 22px" }}>
    <h2 style={{ fontFamily: "Georgia, serif", color: plum, fontSize: 24 }}>Send your pictures</h2>
    <label style={label}>Your full name<input style={box} value={f.name} onChange={set("name")} required maxLength={100} autoComplete="name" /></label>
    <label style={label}>Email<input style={box} type="email" value={f.email} onChange={set("email")} required maxLength={200} autoComplete="email" /></label>
    <label style={label}>Name to credit on the site <span style={{ fontWeight: 400 }}>(optional, e.g. an artist name)</span><input style={box} value={f.credit} onChange={set("credit")} maxLength={80} /></label>
    <fieldset style={{ border: 0, padding: 0, margin: "14px 0 0" }}>
      <legend style={{ fontWeight: 700, marginBottom: 6 }}>What are you sending?</legend>
      {([["lineart", "Line art for coloring (black and white)"], ["color", "A finished color design"]] as const).map(([k, t]) =>
        <label key={k} style={{ display: "flex", gap: 8, alignItems: "center", margin: "6px 0", cursor: "pointer" }}>
          <input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} style={{ width: 18, height: 18 }} />{t}</label>)}
    </fieldset>
    <label style={label}>Your pictures <span style={{ fontWeight: 400 }}>(PNG, JPG or PDF, up to 35 MB each · pick up to 10 at once)</span>
      <input style={{ ...box, padding: 9 }} type="file" multiple accept="image/png,image/jpeg,application/pdf" required={!files.length} onChange={e => pick(e.target.files)} /></label>
    {files.map((x, i) => <label key={i} style={{ ...label, fontWeight: 400 }}>
      <span style={{ fontWeight: 700 }}>{files.length > 1 ? `Title for picture ${i + 1}` : "Picture title"}</span>{" "}
      <span style={{ color: "#777", fontSize: 13 }}>({x.file.name})</span>
      <input style={box} value={x.title} required maxLength={100} placeholder="e.g. Sleepy Owl in the Snow"
        onChange={e => setFiles(files.map((y, j) => j === i ? { ...y, title: e.target.value } : y))} /></label>)}
    <label style={label}>How should we pay you? <span style={{ fontWeight: 400 }}>(optional: PayPal email, Venmo name, or a mailing address for a check)</span>
      <input style={box} value={f.payTo} onChange={set("payTo")} maxLength={200} placeholder="e.g. PayPal: name@email.com" /></label>
    <label style={label}>Anything we should know? <span style={{ fontWeight: 400 }}>(optional)</span><textarea style={{ ...box, minHeight: 70 }} value={f.note} onChange={set("note")} maxLength={600} /></label>
    <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set("website")} style={{ position: "absolute", left: -9999, width: 1, height: 1 }} />
    <div style={{ background: "#FAF6F8", borderRadius: 12, padding: "6px 14px 12px", margin: "18px 0 0" }}>
      {([["adult", "I am 18 or older and live in the United States."],
        ["owns", files.length > 1 ? "I made these pictures myself. They're not traced, copied or made with AI, and have no one else's characters or logos." : "I made this picture myself. It's not traced, copied or made with AI, and has no one else's characters or logos."],
        ["agree", <>I have read and agree to the <a href="/artists/agreement" target="_blank" rel="noopener" style={{ color: plum }}>NOVÉA ODELIS Artist Agreement</a> (version {AGREEMENT_VERSION}).</>]] as const).map(([k, t]) =>
        <label key={k} style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "10px 0", lineHeight: 1.5, cursor: "pointer" }}>
          <input type="checkbox" checked={checks[k]} onChange={e => setChecks({ ...checks, [k]: e.target.checked })} required style={{ width: 20, height: 20, marginTop: 2, flex: "0 0 auto" }} />{t}</label>)}
      <label style={{ ...label, marginTop: 10 }}>Sign by typing your full name<input style={{ ...box, fontFamily: "Georgia, serif", fontStyle: "italic" }} value={f.signature} onChange={set("signature")} required maxLength={100} /></label>
    </div>
    {error && <p role="alert" style={{ color: "#8a1f3d", fontWeight: 700 }}>{error}</p>}
    <button type="submit" disabled={busy} style={{ marginTop: 18, background: plum, color: "#fff", border: 0, borderRadius: 24, padding: "14px 26px", fontSize: 17, fontWeight: 700, cursor: "pointer", opacity: busy ? .7 : 1 }}>
      {busy ? (progress || "Sending…") : files.length > 1 ? `Send my ${files.length} pictures` : "Send my picture"}</button>
  </form>;
}
