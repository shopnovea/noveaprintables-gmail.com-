import { NextResponse } from "next/server";
import { usPrintedBlueprints } from "../../../lib/printed-in-usa";

/** Owner 12/31: public list of product types printed by U.S. print shops (no costs, no supplier names). */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET() {
  try {
    const ids = await usPrintedBlueprints();
    return NextResponse.json({ ids }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ ids: [] }, { headers: { "Cache-Control": "public, s-maxage=300" } });
  }
}
