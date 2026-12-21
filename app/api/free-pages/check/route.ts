import "server-only";
import { NextResponse } from "next/server";
import { readToken, FREE_PAGES } from "../../../../lib/free-pages";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Is this emailed download link still valid? Returns the page list if so. */
export async function GET(request: Request) {
  const t = new URL(request.url).searchParams.get("t") || "";
  const ok = readToken(t, "d");
  if (!ok) return NextResponse.json({ valid: false }, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ valid: true, expires: ok.exp, pages: FREE_PAGES }, { headers: { "Cache-Control": "no-store" } });
}
