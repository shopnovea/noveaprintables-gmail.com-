import { NextRequest, NextResponse } from "next/server";
import { paidCursiveSheets } from "../../../lib/paid-cursive";
import { createPaidCursive } from "../../api/learning-sheet/traditional-cursive";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A public, crawlable watermarked *image* preview.
// Purchased PDF files remain available only via the Stripe-verified download route.
export async function GET(request: NextRequest) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!paidCursiveSheets.some(sheet => sheet.id === id)) {
    return NextResponse.json({error:"Preview not found"}, {status:404});
  }
  try {
    const result = await createPaidCursive(id, "svg");
    return new NextResponse(result.body, {
      headers: {
        "Content-Type": result.mime,
        "Cache-Control": "public, s-maxage=3600, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Cursive sample preview failed", error);
    return NextResponse.json({error:"Preview unavailable"}, {status:500});
  }
}
