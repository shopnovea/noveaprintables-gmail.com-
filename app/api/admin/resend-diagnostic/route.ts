import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
const reply = (value: object, status = 200) => NextResponse.json(value, { status, headers });
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

function maskedEmail(email: string) {
  const [user, host] = email.split("@");
  return user.slice(0, 2) + "***@" + host;
}

/**
 * Owner-only, explicitly initiated diagnostic.
 * Sends ONE ordinary delivery-check email to the configured store owner.
 * Never creates Stripe payments, customer orders, or Printify work.
 * The provider's accepted response is NOT proof of inbox delivery.
 */
export async function POST(request: Request) {
  const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const bearer = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!owner || !EMAIL.test(owner) || !url || !anon || !bearer)
    return reply({ error: "Owner email diagnostic is not configured." }, 401);

  const auth = createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: { user }, error } = await auth.auth.getUser(bearer);
  if (error || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== owner)
    return reply({ error: "Only the confirmed NOVÉA owner can request this email." }, 403);

  const input = await request.json().catch(() => null);
  if (input?.confirmEmailDiagnostic !== true)
    return reply({ error: "Confirm the email-only diagnostic first." }, 400);

  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return reply({ error: "Resend sending key is not configured." }, 503);
  const from = process.env.NOVEA_ORDER_ALERT_FROM?.trim() ||
    "NOVÉA ODELIS <orders@mail.noveaodelis.com>";
  // Fail closed if an unexpected sending domain has been configured.
  if (!/^(?:[^<>\r\n]+\s*)?<[^<>\r\n@]+@mail\.noveaodelis\.com>$|^[^<>\s\r\n@]+@mail\.noveaodelis\.com$/i.test(from))
    return reply({ error: "The configured sender does not match the verified-domain setup." }, 409);

  // Duplicate clicks within a 15-minute window cannot produce extra mail.
  const windowId = Math.floor(Date.now() / (15 * 60 * 1000));
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        "Idempotency-Key": "novea-owner-email-diagnostic-" + windowId
      },
      body: JSON.stringify({
        from,
        to: [owner],
        subject: "NOVÉA ODELIS — Email delivery check",
        text: [
          "NOVÉA ODELIS — Email delivery check",
          "",
          "This is a one-time check of the Resend email service for your store.",
          "If this message arrived in your inbox, the configured sender can",
          "deliver mail to your owner address.",
          "",
          "No payment, customer order, or Printify production was created.",
          "This does not establish that other recipients will receive mail.",
          "",
          "NOVÉA Admin: https://noveaodelis.com/admin"
        ].join("\n")
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000)
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const detail = body && typeof body === "object" && "message" in body &&
        typeof body.message === "string" ? body.message.slice(0, 230) : null;
      return reply({
        sent: false,
        providerStatus: response.status,
        error: detail || (response.status === 403
          ? "Resend rejected this sender. Check domain verification and sending-key permissions."
          : "The sending provider rejected the diagnostic email.")
      }, 502);
    }
    const id = body && typeof body === "object" && "id" in body &&
      typeof body.id === "string" ? body.id : null;
    return reply({
      accepted: true, deliveryVerified: false,
      recipient: maskedEmail(owner), emailId: id,
      note: "Resend accepted the email. Please check your owner inbox and spam folder; delivery remains unverified until it arrives."
    });
  } catch {
    return reply({ error: "Could not reach Resend to check sending. Please retry later." }, 503);
  }
}
