import { NextResponse } from "next/server";
import { customerSpotChoices } from "../../../lib/baby-kids-product";
import { spotName } from "../../../lib/merch-product-type";

/** Read-only: where a customer may choose to print this option (front or
 * back, or front or left chest for sweaters). Empty when the spot is fixed. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("variantId") ?? "";
  if (!/^[1-9][0-9]{1,8}$/.test(raw)) return NextResponse.json({ spots: [] }, { status: 400 });
  try {
    const r = await customerSpotChoices(Number(raw));
    return NextResponse.json({ defaultSpot: r.defaultSpot, spots: r.spots.map(s => ({ ...s, label: spotName(s.position) })), ...(r.duplex ? { duplex: r.duplex } : {}) },
      { headers: { "Cache-Control": "public, max-age=300" } });
  } catch { return NextResponse.json({ spots: [] }, { headers: { "Cache-Control": "no-store" } }); }
}
