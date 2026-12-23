import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getApprovedMerchCatalog } from "../../../lib/keepsake-approved-merch";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const answer = (enabled: boolean, message = "") =>
  NextResponse.json({ enabled, testMode: true, message }, { headers });

/** Owner-only Stripe TEST availability; never enables live payments. */
export async function GET(request: Request) {
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!owner || !url || !anon || !token) return answer(false);
  try {
    const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const {data:{user},error} = await auth.auth.getUser(token);
    if (error || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== owner)
      return answer(false);
    const ready = process.env.STRIPE_TEST_SECRET_KEY?.startsWith("sk_test_") === true &&
      process.env.KEEPSAKE_TEST_WEBHOOK_SECRET?.startsWith("whsec_") === true &&
      !!process.env.SUPABASE_SERVICE_ROLE_KEY &&
      getApprovedMerchCatalog().length >= 50;
    const missing=[process.env.STRIPE_TEST_SECRET_KEY?.startsWith("sk_test_")===true?"":"Stripe test secret key",
      process.env.KEEPSAKE_TEST_WEBHOOK_SECRET?.startsWith("whsec_")===true?"":"Stripe test webhook secret",
      process.env.SUPABASE_SERVICE_ROLE_KEY?"":"storage key",
      getApprovedMerchCatalog().length>=50?"":"approved product list"].filter(Boolean);
    return answer(ready, ready ? "Use a Stripe test card. No real charges or Printify orders." :
      "Missing in Vercel settings: " + missing.join(", ") + ". (Names only; no values are shown.)");
  } catch { return answer(false); }
}
