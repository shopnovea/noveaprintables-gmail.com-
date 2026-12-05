import { NextResponse } from "next/server";
import {
  isValidUserId, validateUnsubscribeToken, mailAdminClient
} from "../../../lib/order-email-preferences";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const responseHeaders = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff"
};

function response(message: string, status: number) {
  return new NextResponse(message, {
    status,
    headers: { ...responseHeaders, "Content-Type": "text/plain; charset=utf-8" }
  });
}

/**
 * RFC 8058 one-click unsubscribe and browser form submission.
 * GET does not mutate anything: scanners can safely follow links.
 * A long-lived signed link grants *only* permission to opt out of optional
 * NOVÉA order email messages for the account, never access to its orders.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const userId = url.searchParams.get("userId") ?? "";
  const signature = url.searchParams.get("signature") ?? "";
  if (!isValidUserId(userId) ||
      !validateUnsubscribeToken(userId, signature)) {
    return response("This unsubscribe link is invalid.", 400);
  }

  const form = await request.formData().catch(() => null);
  // Both a browser confirmation and mail-provider one-click POST are allowed.
  if (!form || (
      form.get("intent") !== "unsubscribe" &&
      form.get("List-Unsubscribe") !== "One-Click")) {
    return response("Please confirm unsubscribe on the NOVÉA page.", 400);
  }

  const admin = mailAdminClient();
  if (!admin) return response("Unsubscribe is temporarily unavailable.", 503);

  const { data, error } = await admin.auth.admin.getUserById(userId);
  const user = data?.user;
  if (error || !user) return response("This account is unavailable.", 404);

  if (user.app_metadata?.novea_optional_order_emails_unsubscribed !== true) {
    // Merge existing role/provider app metadata; never discard auth claims.
    const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
      app_metadata: {
        ...(user.app_metadata ?? {}),
        novea_optional_order_emails_unsubscribed: true
      }
    });
    if (updateError) return response("Unsubscribe could not be saved.", 503);
  }

  if (form.get("intent") === "unsubscribe") {
    return NextResponse.redirect(
      new URL("/unsubscribe?status=success", request.url),
      { status: 303, headers: responseHeaders }
    );
  }
  return response("You have been unsubscribed from optional NOVÉA order emails.", 200);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const userId = url.searchParams.get("userId") ?? "";
  const signature = url.searchParams.get("signature") ?? "";
  if (!isValidUserId(userId) ||
      !validateUnsubscribeToken(userId, signature)) {
    return response("This unsubscribe link is invalid.", 400);
  }
  return NextResponse.redirect(
    new URL("/unsubscribe?" + new URLSearchParams({ userId, signature }), request.url),
    { status: 307, headers: responseHeaders }
  );
}
