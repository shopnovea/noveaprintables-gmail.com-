import { NextResponse } from "next/server";
import { getFulfillmentMode, getKeepsakeMode } from "../../../lib/keepsake-config";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const enabled = process.env.MERCH_CHECKOUT_ENABLED === "true" &&
    getKeepsakeMode() === "live" && getFulfillmentMode() === "manual" &&
    !!process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_");
  return NextResponse.json({ enabled }, { headers: { "Cache-Control": "no-store" } });
}
