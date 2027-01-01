import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";

export const runtime = "nodejs";

// Only already-owned NOVÉA coloring artwork is exposed here. The original
// Creative Studio images remain untouched, and no payment is required.
// Full paths, one by one: a computed path makes Vercel pack all of /public
// (200+ MB) into this function, close to its 250 MB limit.
const designs: Record<string, string> = {
  "daisy-meadow": path.join(process.cwd(), "public/creative-studio/designs/daisy-meadow-approved.png"),
  "owl-in-the-pines": path.join(process.cwd(), "public/creative-studio/designs/owl-in-the-pines-approved.png"),
  "seaside-escape": path.join(process.cwd(), "public/creative-studio/designs/seaside-escape-approved.png"),
  "cozy-reading-cat": path.join(process.cwd(), "public/creative-studio/designs/cozy-cat-reading-nook-novea.png"),
  "christmas-cottage": path.join(process.cwd(), "public/creative-studio/designs/christmas-cottage-2026.webp"),
  "christmas-woodland-friends": path.join(process.cwd(), "public/creative-studio/designs/christmas-woodland-friends-2026.webp"),
  "christmas-bakery": path.join(process.cwd(), "public/creative-studio/designs/snowy-holiday-bakery-novea.png"),
  "christmas-deer-family": path.join(process.cwd(), "public/creative-studio/designs/cozy-deer-family-dec2026.png"),
};

export async function GET(req: NextRequest) {
  const id = new URL(req.url).searchParams.get("id") || "";
  const design = designs[id];
  if (!design) return NextResponse.json({error:"Printable not found"},{status:404});

  try {
    const source = await readFile(design);
    // Convert originals to lossless PNG, including the existing WebP designs.
    // Work with the originals, not lower-resolution watermarked previews.
    const imageBytes = await sharp(source).rotate().flatten({background:"#ffffff"}).png().toBuffer();
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([612,792]); // US Letter portrait
    const image = await pdf.embedPng(imageBytes);
    const {width,height} = image.scaleToFit(578,752);
    page.drawImage(image,{x:(612-width)/2,y:(792-height)/2,width,height});
    const bytes = Buffer.from(await pdf.save());
    return new NextResponse(bytes,{
      headers:{
        "Content-Type":"application/pdf",
        "Content-Disposition":'attachment; filename="novea-'+id+'-coloring.pdf"',
        "Cache-Control":"public, max-age=3600",
        "X-Content-Type-Options":"nosniff"
      }
    });
  } catch(error) {
    console.error("Unable to prepare free NOVÉA coloring page",error);
    return NextResponse.json({error:"This printable is temporarily unavailable"},{status:500});
  }
}
