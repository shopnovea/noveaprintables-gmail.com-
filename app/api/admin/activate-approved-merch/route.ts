import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { KEEPSAKE_PRODUCTS } from "../../../../lib/keepsake-config";
import { getApprovedMerchCatalog } from "../../../../lib/keepsake-approved-merch";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers });
}

// Owner-only publication of the 15 verified merchandise styles.
// It does not enable checkout, create Stripe sessions, or send orders to Printify.
export async function POST(request: Request) {
  try {
    const ownerEmail = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!ownerEmail || !url || !anon || !service || !token)
      return reply({ error: "Owner access is not configured." }, 401);
    const authorization = createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: { user }, error: userError } = await authorization.auth.getUser(token);
    if (userError || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== ownerEmail)
      return reply({ error: "Owner authorization required." }, 403);
    const input = await request.json().catch(() => null);
    if (input?.confirmed !== true || input?.expectedStyles !== 15)
      return reply({ error: "Confirm publication of the 15 verified styles." }, 400);

    const approved = getApprovedMerchCatalog();
    const titles = [...new Set(approved.map(v => v.title))];
    if (approved.length !== 36 || titles.length !== 15 ||
        approved.some(v => !Number.isSafeInteger(v.variantId) ||
          !Number.isSafeInteger(v.itemPriceCents) || v.itemPriceCents < 100 ||
          !Number.isSafeInteger(v.productionCostCents) || v.productionCostCents <= 0 ||
          !Number.isSafeInteger(v.estimatedShippingCents) || v.estimatedShippingCents < 0))
      return reply({ error: "Approved catalog has changed. Nothing was published." }, 409);

    const admin = createClient(url, service, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: mouse, error: mouseError } = await admin.from("products")
      .select("seller_id").eq("id", KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
    if (mouseError || !mouse?.seller_id)
      return reply({ error: "Store owner record could not be verified." }, 503);

    const { data: rows, error: rowsError } = await admin.from("products")
      .select("id,seller_id,title,price,status")
      .eq("seller_id", mouse.seller_id).in("title", titles);
    if (rowsError || !rows || rows.length !== titles.length)
      return reply({ error: "Register all 15 approved styles as drafts first." }, 409);

    const valid = titles.every(title => {
      const records = rows.filter(p => p.title === title);
      const variants = approved.filter(v => v.title === title);
      return records.length === 1 && variants.length > 0 &&
        (records[0].status === "draft" || records[0].status === "active") &&
        Number.isFinite(Number(records[0].price)) &&
        Math.round(Number(records[0].price) * 100) ===
          Math.min(...variants.map(v => v.itemPriceCents));
    });
    if (!valid) return reply({
      error: "Product status, uniqueness or approved base prices do not match. Nothing was published."
    }, 409);

    const drafts = rows.filter(row => row.status === "draft");
    if (drafts.length) {
      const ids = drafts.map(row => row.id);
      const { data: activated, error: activateError } = await admin.from("products")
        .update({ status: "active" }).eq("seller_id", mouse.seller_id)
        .in("id", ids).eq("status", "draft").select("id");
      if (activateError || activated?.length !== ids.length)
        return reply({ error: "Publication was incomplete; reconcile store records before enabling payments." }, 503);
    }

    const { data: after, error: verifyError } = await admin.from("products")
      .select("title,status,price").eq("seller_id", mouse.seller_id).in("title", titles);
    const verified = !verifyError && after?.length === titles.length &&
      titles.every(title => {
        const records = (after ?? []).filter(row => row.title === title);
        return records.length === 1 && records[0].status === "active" &&
          Math.round(Number(records[0].price) * 100) ===
            Math.min(...approved.filter(v => v.title === title).map(v => v.itemPriceCents));
      });
    if (!verified)
      return reply({ error: "Store publication requires reconciliation before any checkout." }, 503);

    return reply({ success: true, activeStyles: 15, approvedVariants: 36,
      checkoutEnabledByThisAction: false, printifyOrdersCreated: 0 });
  } catch (error) {
    console.error("Approved merchandise activation failed", error);
    return reply({ error: "Unable to verify merchandise publication." }, 503);
  }
}
