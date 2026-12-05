import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getApprovedMerchCatalog } from "../../../../lib/keepsake-approved-merch";
import { verifyCurrentSupplierSku } from "../../../../lib/merch-supplier-verification";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store" };
function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers });
}

/** Owner-only live supplier price audit. All actions are read-only. */
export async function GET(request: Request) {
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!owner || !url || !key || !token)
    return reply({ error: "Owner authentication required." }, 401);
  const auth = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: { user }, error } = await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== owner)
    return reply({ error: "Owner access required." }, 403);

  const raw = new URL(request.url).searchParams.get("variantId");
  if (!raw || !/^[1-9][0-9]{1,8}$/.test(raw))
    return reply({ error: "Select one approved variant." }, 400);
  const list = getApprovedMerchCatalog().filter(v => v.variantId === Number(raw));
  if (list.length !== 1)
    return reply({ error: "This variant has no verified retail price." }, 409);

  const sku = list[0];
  try {
    const current = await verifyCurrentSupplierSku(sku);
    const chargedTotal = sku.itemPriceCents + sku.estimatedShippingCents;
    const fee = Math.ceil(chargedTotal * 0.029) + 30;
    return reply({
      readOnly: true, verified: true, variantId: sku.variantId,
      style: sku.title, priceCents: sku.itemPriceCents,
      supplierProductionCents: current.productionCostCents,
      supplierShippingCents: current.supplierShippingCents,
      approvedShippingAllowanceCents: sku.estimatedShippingCents,
      modeledContributionCents: sku.itemPriceCents - current.productionCostCents - fee,
      checkoutStarted: false, printifyWrites: false,
    });
  } catch (error) {
    return reply({
      readOnly: true, verified: false, variantId: sku.variantId,
      style: sku.title, reason: error instanceof Error ? error.message.slice(0, 180)
        : "Supplier review could not be completed.",
      checkoutStarted: false, printifyWrites: false,
    });
  }
}
