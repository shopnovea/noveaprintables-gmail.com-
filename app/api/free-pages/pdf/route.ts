import "server-only";
import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { readToken, FREE_PAGES } from "../../../../lib/free-pages";

/** Printable PDF of one free page (id=…) or all of them (id=all), for a valid emailed link. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  if (!readToken(q.get("t") || "", "d"))
    return NextResponse.json({ error: "This download link has expired. Request a new one at noveaodelis.com/free-coloring-pages." }, { status: 403 });
  const id = q.get("id") || "";
  const pages = id === "all" ? FREE_PAGES : FREE_PAGES.filter(p => p.id === id);
  if (!pages.length) return NextResponse.json({ error: "Page not found." }, { status: 404 });
  try {
    const pdf = await PDFDocument.create();
    // Footer pre-drawn in the NOVÉA serif (keeps the É accent).
    const footer = await pdf.embedPng(await readFile(path.join(process.cwd(), "public", "assets", "novea-pdf-footer.png")));
    const fw = 300, fh = footer.height * fw / footer.width;
    for (const p of pages) {
      // Keep the folder spelled out: otherwise Vercel packs all of /public into this function.
      const src = await readFile(path.join(process.cwd(), "public", "creative-studio", "designs", "v2", `${p.id}.png`));
      // Print on white paper: flatten the transparent page onto white.
      const png = await sharp(src).flatten({ background: "#ffffff" }).greyscale().png({ compressionLevel: 9, palette: true, colours: 16 }).toBuffer();
      const page = pdf.addPage([612, 792]);
      const img = await pdf.embedPng(png);
      const { width, height } = img.scaleToFit(560, 712);
      page.drawImage(img, { x: (612 - width) / 2, y: 52 + (712 - height) / 2, width, height });
      page.drawImage(footer, { x: (612 - fw) / 2, y: 22, width: fw, height: fh });
    }
    const bytes = Buffer.from(await pdf.save());
    const name = id === "all" ? "novea-free-coloring-pages.pdf" : `novea-${id}-coloring.pdf`;
    return new NextResponse(bytes, { headers: { "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (e) {
    console.error("free page pdf failed", e);
    return NextResponse.json({ error: "This printable is temporarily unavailable." }, { status: 500 });
  }
}
