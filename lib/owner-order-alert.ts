import "server-only";
import { after } from "next/server";

/**
 * Owner-only notification of an actual newly-recorded, paid order.
 * Stripe can deliver the same event more than once: callers MUST schedule
 * this only after the first successful database insert, never on duplicates.
 *
 * Email is optional and cannot block order recording or the Stripe webhook.
 * Set RESEND_API_KEY after verifying noveaodelis.com as a sending domain.
 * The sender can be overridden by NOVEA_ORDER_ALERT_FROM and recipient by
 * NOVEA_ORDER_ALERT_TO. Both settings are server-only.
 */
export function notifyOwnerOfNewOrder(input: {
  orderId: string;
  productName: string;
  amountPaidCents: number;
  isTest: boolean;
}): void {
  if (input.isTest ||
      input.orderId.toLowerCase() === "d3d33981-90c9-4ac9-bd07-908f1b8bad5a" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.orderId) ||
      !Number.isSafeInteger(input.amountPaidCents) ||
      input.amountPaidCents < 1) return;

  // Next.js 15.5's after() allows the webhook to acknowledge Stripe without
  // waiting on an external email provider. Errors are logged, never thrown.
  after(async () => {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    const to = process.env.NOVEA_ORDER_ALERT_TO?.trim()
      || process.env.KEEPSAKE_OWNER_EMAIL?.trim();
    const from = process.env.NOVEA_ORDER_ALERT_FROM?.trim()
      || "NOVÉA Orders <orders@noveaodelis.com>";

    if (!apiKey || !to) {
      console.warn("NOVÉA new-order email not sent: notification service is not configured.");
      return;
    }

    const name = input.productName.slice(0, 120);
    const total = "$" + (input.amountPaidCents / 100).toFixed(2);
    const message = [
      "NOVÉA — New paid order",
      "",
      "Product: " + name,
      "Amount paid: " + total,
      "Status: Paid — awaiting owner review and Printify production",
      "Order ID: " + input.orderId,
      "",
      "Review the order and its approved artwork:",
      "https://noveaodelis.com/admin",
      "",
      "This notification does not authorize Printify production."
    ].join("\n");

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + apiKey,
          "Content-Type": "application/json",
          // Provider-side safeguard if the same invocation is retried.
          "Idempotency-Key": "novea-paid-order/" + input.orderId
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: "NOVÉA: New paid order — " + name,
          text: message
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) {
        console.error("NOVÉA order alert failed with email provider status", response.status);
      }
    } catch {
      console.error("NOVÉA order alert could not reach the configured email provider.");
    }
  });
}
