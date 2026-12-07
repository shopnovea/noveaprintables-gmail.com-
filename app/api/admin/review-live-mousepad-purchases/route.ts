import { LARGE_ARTWORK_LIMIT } from "../../../../lib/artwork-limits";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store" };
function reply(payload: object, status = 200) {
  return NextResponse.json(payload, { status, headers });
}

/**
 * Owner-only inspection of recent LIVE Stripe mouse-pad checkouts and
 * corresponding NOVÉA orders. This does not create payments, invoke webhooks,
 * alter the database, or send anything to Printify.
 */
export async function GET(request: Request) {
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!owner || !url || !anon || !service ||
      !stripeKey || !(stripeKey.startsWith("sk_live_") || stripeKey.startsWith("rk_live_")) || !token)
    return reply({ error: "Owner's live payment review is not configured." }, 503);
  const auth = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: { user }, error: authError } = await auth.auth.getUser(token);
  if (authError || !user?.email_confirmed_at ||
      user.email?.trim().toLowerCase() !== owner)
    return reply({ error: "Owner authentication required." }, 403);
  try {
    const stripe = new Stripe(stripeKey);
    const since = Math.floor(Date.now() / 1000) - 72 * 3600;
    const matches: Stripe.Checkout.Session[] = [];
    let cursor: string | undefined;
    let pages = 0;
    let hasMore = false;
    // 72 hours of recent checkout history, up to 500 sessions.
    do {
      const page = await stripe.checkout.sessions.list({
        limit: 100, created: { gte: since }, ...(cursor ? { starting_after: cursor } : {})
      });
      pages++;
      for (const s of page.data) {
        if (s.livemode === true && s.metadata?.product === "mouse-pad")
          matches.push(s);
      }
      hasMore = page.has_more;
      cursor = page.data[page.data.length - 1]?.id;
      if (!page.data.length) break;
    } while (hasMore && pages < 5);
    const recent = matches.slice(0, 20);
    const db = createClient(url, service, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const ids = recent.map(s => s.id);
    const { data: orders, error: orderError } = ids.length ?
      await db.from("orders").select(
        "id,stripe_session_id,stripe_payment_intent_id,buyer_id,status,is_test,fulfillment_status,printify_order_id,artwork_path,approved_artwork_hash,design_approved_at,print_width,print_height,product_type"
      ).in("stripe_session_id", ids) : { data: [], error: null };
    if (orderError) return reply({ error: "Live order lookup failed." }, 503);
    const orderList = orders ?? [];
    const orderIds = orderList.map(o => o.id);
    const { data: shippingRows, error: shippingError } = orderIds.length ?
      await db.from("order_shipping").select("order_id").in("order_id", orderIds) :
      { data: [], error: null };
    if (shippingError) return reply({ error: "Shipping record lookup failed." }, 503);
    const shipped = new Set((shippingRows ?? []).map(o => o.order_id));
    const results = await Promise.all(recent.map(async s => {
      const found = orderList.filter(o => o.stripe_session_id === s.id);
      const saved = found.length === 1 ? found[0] : null;
      const orderValid = !!saved && saved.is_test === false &&
        saved.status === "paid" && saved.buyer_id === s.client_reference_id &&
        (typeof s.payment_intent === "string"
          ? saved.stripe_payment_intent_id === s.payment_intent : false);
      // Verify the previously approved print file without making the owner
      // download it or initiating any Printify operation.
      let artworkVerified = false;
      if (orderValid && saved?.product_type === "mouse-pad" &&
          saved.design_approved_at && saved.artwork_path?.startsWith("live/mouse-pad/") &&
          /^[0-9a-f]{64}$/.test(saved.approved_artwork_hash ?? "")) {
        const { data: artwork, error: artworkError } = await db.storage
          .from("customer-artwork").download(saved.artwork_path);
        if (!artworkError && artwork) {
          const bytes = Buffer.from(await artwork.arrayBuffer());
          artworkVerified =
            bytes.length >= 33 && bytes.length <= LARGE_ARTWORK_LIMIT &&
            bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) &&
            bytes.toString("ascii",12,16) === "IHDR" &&
            bytes.readUInt32BE(16) === 2925 && bytes.readUInt32BE(20) === 2502 &&
            saved.print_width === 2925 && saved.print_height === 2502 &&
            createHash("sha256").update(bytes).digest("hex") === saved.approved_artwork_hash;
        }
      }
      // A prior live verification purchase has a permanent fulfillment hold.
      const excludedFromProduction =
        orderValid && saved.id.toLowerCase() === "d3d33981-90c9-4ac9-bd07-908f1b8bad5a";
      return {
        sessionId: s.id,
        time: new Date(s.created * 1000).toISOString(),
        amountCents: s.amount_total,
        currency: s.currency,
        stripePaymentStatus: s.payment_status,
        stripeCheckoutStatus: s.status,
        orderRecorded: orderValid,
        orderId: orderValid ? saved.id : null,
        artworkVerified,
        excludedFromProduction,
        shippingRecorded: orderValid && shipped.has(saved.id),
        fulfillmentStatus: orderValid ? saved.fulfillment_status : null,
        supplierOrderCreated: orderValid ? !!saved.printify_order_id : false,
        requiresReview: s.payment_status === "paid" && (!orderValid || !shipped.has(saved?.id)),
      };
    }));
    return reply({
      readOnly: true,
      lookbackHours: 72,
      matchingStripeSessions: matches.length,
      returnedSessions: results.length,
      paidButNotRecorded: results.filter(x => x.requiresReview).length,
      incompleteScan: hasMore && pages >= 5,
      results,
      noChargesOrOrdersCreated: true,
      note: "Read-only audit of paid live Stripe checkouts, order records, and SHA-256 print-file integrity. Does not authorize or submit Printify production."
    });
  } catch (err) {
    console.error("Read-only live purchase audit unavailable", err instanceof Error ? err.name : "error");
    return reply({ error: "Stripe checkout or order audit is unavailable." }, 503);
  }
}
