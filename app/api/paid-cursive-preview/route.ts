import { NextRequest, NextResponse } from "next/server";
import { paidCursiveSheets } from "../../../lib/paid-cursive";
import { createPaidCursive } from "../learning-sheet/traditional-cursive";

export const runtime = "nodejs";

// Only watermarked SVG previews are public; no PDF format is offered.
export async function GET(request: NextRequest) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!paidCursiveSheets.some(sheet => sheet.id === id)) {
    return NextResponse.json({ error: "Worksheet not found" }, { status: 404 });
  }
  try {
    const result = await createPaidCursive(id, "svg");
    return new NextResponse(result.body, {
      headers: {
        "Content-Type": result.mime,
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Cursive preview failed", error);
    return NextResponse.json({ error: "Preview unavailable" }, { status: 500 });
  }
}
