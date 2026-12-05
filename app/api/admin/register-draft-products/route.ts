import { NextResponse } from "next/server";

// Obsolete draft-only endpoint deliberately disabled. Approved merchandise
// now registers directly as active through /api/admin/activate-approved-merch.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  return NextResponse.json(
    { error: "Draft registration has been retired. Use direct active product publication." },
    { status: 410, headers: { "Cache-Control": "private, no-store" } }
  );
}
