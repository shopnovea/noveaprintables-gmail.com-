import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SIGNATURE = /^[a-f0-9]{64}$/;

export function isValidUserId(userId: string): boolean {
  return UUID.test(userId);
}

function signingSecret(): string | null {
  const value = process.env.NOVEA_UNSUBSCRIBE_SECRET?.trim();
  return value && /^[a-f0-9]{64,}$/i.test(value) ? value : null;
}

function signatureFor(userId: string, secret: string): string {
  return createHmac("sha256", secret)
    .update("novea-optional-order-emails:v1:" + userId.toLowerCase())
    .digest("hex");
}

export function unsubscribeTokenFor(userId: string): string | null {
  const secret = signingSecret();
  if (!secret || !isValidUserId(userId)) return null;
  return signatureFor(userId, secret);
}

export function validateUnsubscribeToken(userId: string, supplied: string): boolean {
  const secret = signingSecret();
  if (!secret || !isValidUserId(userId) || !SIGNATURE.test(supplied)) return false;
  return timingSafeEqual(
    Buffer.from(signatureFor(userId, secret), "hex"),
    Buffer.from(supplied, "hex")
  );
}

export function customerUnsubscribeLinks(userId: string) {
  const signature = unsubscribeTokenFor(userId);
  if (!signature) return null;
  const query = "userId=" + encodeURIComponent(userId) +
    "&signature=" + signature;
  return {
    page: "https://noveaodelis.com/unsubscribe?" + query,
    oneClick: "https://noveaodelis.com/api/unsubscribe?" + query
  };
}

export function mailAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

/** A customer can opt out of optional NOVÉA order emails without impacting payment or order recording. */
export async function customerAllowsOrderEmail(userId: string, customerEmail: string): Promise<boolean> {
  if (!isValidUserId(userId)) return false;
  const client = mailAdminClient();
  if (!client) return false;
  const { data, error } = await client.auth.admin.getUserById(userId);
  const user = data?.user;
  if (error || !user || !user.email ||
      user.email.trim().toLowerCase() !== customerEmail.trim().toLowerCase()) return false;
  return user.app_metadata?.novea_optional_order_emails_unsubscribed !== true;
}
