import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { readToken } from "../../../../lib/free-pages";
import { freePrintable } from "../../../../lib/free-printables";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createPaidCursive } from "../../learning-sheet/traditional-cursive";

/** Any NOVÉA printable (coloring, activity, cursive, calendar), free for a
 * valid emailed link (owner, 12/21). Files: a short-lived signed link to the
 * original PDF. Cursive worksheets: drawn as a PDF here. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  if (!readToken(q.get("t") || "", "d"))
    return NextResponse.json({ error: "This download link has expired. Request a new one at noveaodelis.com/free-coloring-pages." }, { status: 403 });
  const p = freePrintable(q.get("id") || "");
  if (!p) return NextResponse.json({ error: "Page not found." }, { status: 404 });
  const name = "novea-" + p.id.replace(/[^a-z0-9-]+/gi, "-").toLowerCase() + ".pdf";
  if (p.kind === "cursive") {
    try {
      const result = await createPaidCursive(p.id, "pdf");
      if (typeof result.body === "string") throw new Error("Expected a PDF document");
      return new NextResponse(new Uint8Array(result.body), { headers: { "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
    } catch (e) {
      console.error("free cursive failed", p.id, e);
      return NextResponse.json({ error: "This printable is temporarily unavailable." }, { status: 500 });
    }
  }
  if (p.kind === "public") {
    try {
      // "public" printables all live in /cursive-hand. Keep the folder spelled out:
      // otherwise Vercel packs all of /public into this function.
      const body = await readFile(path.join(process.cwd(), "public", "cursive-hand", path.basename(p.file!)));
      return new NextResponse(new Uint8Array(body), { headers: { "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
    } catch (e) {
      console.error("free public printable failed", p.id, e);
      return NextResponse.json({ error: "This printable is temporarily unavailable." }, { status: 500 });
    }
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "This printable is temporarily unavailable." }, { status: 500 });
  const { data, error } = await createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    .storage.from("printable-files").createSignedUrl(p.file!, 300, { download: name });
  if (error || !data?.signedUrl) {
    console.error("free printable sign failed", p.id, error?.message);
    return NextResponse.json({ error: "This printable is temporarily unavailable." }, { status: 500 });
  }
  return NextResponse.redirect(data.signedUrl, { status: 302, headers: { "Cache-Control": "private, no-store" } });
}
