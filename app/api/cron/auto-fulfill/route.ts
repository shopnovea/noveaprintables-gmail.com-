import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";
import { getFulfillmentMode } from "../../../../lib/keepsake-config";
import { processAutomaticOrder } from "../../../../lib/automatic-fulfillment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status, headers: { "Cache-Control": "no-store" },
  });
}

/**
 * Production-only Vercel scheduled job. No browser or customer can invoke
 * this without the long private CRON_SECRET. Automatic mode also requires
 * a switch-on timestamp, so earlier verification purchases and any already
 * manually processed order can never be picked up.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) return reply({ error: "Cron secret is not configured." }, 503);
  const supplied = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return reply({ error: "Access denied." }, 401);
  }
  if (getFulfillmentMode() !== "automatic" ||
      process.env.NOVEA_PRINTIFY_MANUAL_APPROVAL_CONFIRMED !== "true") {
    return reply({ enabled: false, attempted: 0, note: "Automatic fulfillment is not enabled." });
  }
  const since = process.env.NOVEA_AUTOFULFILL_SINCE || "";
  if (!/^20\\d{2}-\\d{2}-\\d{2}T/.test(since) || !Number.isFinite(Date.parse(since))) {
    return reply({ error: "Automatic fulfillment start date is not configured." }, 503);
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return reply({ error: "Order database is not configured." }, 503);

  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  try {
    const result = await db.from("orders").select("id")
      .eq("is_test", false).eq("status", "paid")
      .gte("created_at", since)
      .in("fulfillment_status", ["not_submitted", "created"])
      .order("created_at", { ascending: true })
      .limit(4);
    if (result.error) throw result.error;
    const started = Date.now();
    const results: { orderId: string; result: string }[] = [];
    for (const row of result.data || []) {
      if (results.length >= 2 || Date.now() - started > 42000) break;
      if (row.id.toLowerCase() === "d3d33981-90c9-4ac9-bd07-908f1b8bad5a") continue;
      try {
        results.push(await processAutomaticOrder(db, row.id));
      } catch {
        // The worker's external side effects use existing atomic claim RPCs
        // and review_required holds. Do not automatically retry a partially
        // created supplier order if the request's outcome is uncertain.
        console.error("NOVÉA automatic fulfillment requires investigation:", row.id);
        results.push({ orderId: row.id, result: "unexpected_error_review_required" });
      }
    }
    return reply({ enabled: true, attempted: results.length, results });
  } catch {
    console.error("NOVÉA automatic order scan failed.");
    return reply({ error: "Automatic order scan failed." }, 503);
  }
}
