import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { KEEPSAKE_PRODUCTS } from "../../../../lib/keepsake-config";
import { getApprovedMerchCatalog } from "../../../../lib/keepsake-approved-merch";
import { DRAFT_PRODUCTS } from "../../../../lib/keepsake-draft-products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers });
}

// Owner-only: register approved merchandise as ACTIVE immediately.
// Never create a draft record, charge a customer, or send a Printify order here.
export async function POST(request: Request) {
  try {
    const ownerEmail = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!ownerEmail || !url || !anon || !service || !token)
      return reply({ error: "Owner access is not configured." }, 401);

    const auth = createClient(url, anon, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { data: { user }, error: userError } = await auth.auth.getUser(token);
    if (userError || !user?.email_confirmed_at ||
        user.email?.trim().toLowerCase() !== ownerEmail)
      return reply({ error: "Owner authorization required." }, 403);

    const body = await request.json().catch(() => null);
    if (body?.confirmed !== true || body?.expectedStyles !== 20)
      return reply({ error: "Confirm publication of the 20 approved styles." }, 400);

    const approved = getApprovedMerchCatalog();
    const titles = [...new Set(approved.map(v => v.title))];
    const variants = new Set(approved.map(v => v.variantId));
    if (approved.length !== 50 || titles.length !== 20 || variants.size !== 50)
      return reply({ error: "The approved catalog changed; no products registered." }, 409);

    const configured = titles.map(title => {
      const entry = DRAFT_PRODUCTS.find(p => p.title === title);
      const matches = approved.filter(v => v.title === title);
      const minPrice = Math.min(...matches.map(v => v.itemPriceCents));
      return { title, entry, matches, minPrice };
    });
    if (configured.some(p =>
      !p.entry || !p.entry.category || !p.matches.length ||
      p.entry.priceCents !== p.minPrice || p.minPrice < 100 ||
      p.matches.some(v => !Number.isSafeInteger(v.variantId) ||
        !Number.isSafeInteger(v.blueprintId) || !Number.isSafeInteger(v.providerId) ||
        !Number.isSafeInteger(v.printWidth) || !Number.isSafeInteger(v.printHeight) ||
        v.printWidth <= 0 || v.printHeight <= 0 ||
        !Number.isSafeInteger(v.itemPriceCents) || v.itemPriceCents < 100 ||
        !Number.isSafeInteger(v.productionCostCents) || v.productionCostCents <= 0 ||
        !Number.isSafeInteger(v.estimatedShippingCents) || v.estimatedShippingCents < 0 ||
        v.modeledContributionCents < 500)))
      return reply({ error: "Product or supplier price verification failed." }, 409);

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
    if (rowsError || !rows)
      return reply({ error: "Store records could not be inspected." }, 503);

    // Reject duplicates and price conflicts before making any writes.
    if (configured.some(({ title, minPrice }) => {
      const matches = rows.filter(row => row.title === title);
      return matches.length > 1 || (matches.length === 1 &&
        (!["draft", "active"].includes(matches[0].status) ||
         !Number.isFinite(Number(matches[0].price)) ||
         Math.round(Number(matches[0].price) * 100) !== minPrice));
    })) return reply({
      error: "Existing product status or price conflict. Nothing was published."
    }, 409);

    const missing = configured.filter(({ title }) => !rows.some(row => row.title === title));
    if (missing.length) {
      // New records go straight to ACTIVE, never via draft.
      const payload = missing.map(({ title, entry, minPrice }) => ({
        seller_id: mouse.seller_id, title, category: entry!.category,
        price: minPrice / 100, status: "active"
      }));
      const { data: inserted, error: insertError } = await admin.from("products")
        .insert(payload).select("id,title,status");
      if (insertError || inserted?.length !== payload.length)
        return reply({
          error: "Direct active registration was rejected; reconcile store records.",
          code: insertError?.code ?? "incomplete_registration",
          reason: String(insertError?.message ?? "").slice(0, 300)
        }, 409);
    }

    // If this style already exists as a draft from older work, activate it.
    const priorDrafts = rows.filter(row => row.status === "draft");
    if (priorDrafts.length) {
      const ids = priorDrafts.map(row => row.id);
      const { data: changed, error: updateError } = await admin.from("products")
        .update({ status: "active" }).eq("seller_id", mouse.seller_id)
        .in("id", ids).eq("status", "draft").select("id");
      if (updateError || changed?.length !== ids.length)
        return reply({ error: "Existing product activation requires reconciliation." }, 503);
    }

    const { data: finalRows, error: finalError } = await admin.from("products")
      .select("title,status,price").eq("seller_id", mouse.seller_id).in("title", titles);
    if (finalError || finalRows?.length !== 20 ||
        configured.some(({ title, minPrice }) => {
          const matching = (finalRows ?? []).filter(row => row.title === title);
          return matching.length !== 1 || matching[0].status !== "active" ||
            Math.round(Number(matching[0].price) * 100) !== minPrice;
        })) return reply({ error: "Product publication requires reconciliation." }, 503);

    return reply({
      success: true, activeStyles: 20, approvedVariants: 50,
      newlyRegistered: missing.length, activatedExisting: priorDrafts.length,
      checkoutEnabledByThisAction: false, printifyOrdersCreated: 0
    });
  } catch (error) {
    console.error("Merchandise publication failed", error);
    return reply({ error: "Unable to publish approved merchandise." }, 503);
  }
}
