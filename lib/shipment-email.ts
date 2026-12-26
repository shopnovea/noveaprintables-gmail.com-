import "server-only";
import { after } from "next/server";
import { customerUnsubscribeLinks } from "./order-email-preferences";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

type TrackingNotice = {
  orderId: string;
  buyerId: string;
  customerEmail: string;
  productName: string;
  trackingNumber: string;
  trackingUrl: string | null;
  carrier: string | null;
  isTest: boolean;
};

/**
 * Essential shipping status email, sent only when verified Printify tracking
 * is recorded for a real order for the first time.
 *
 * Called only after an authenticated owner sync or CRON sync successfully
 * persists the Printify tracking information. No supplier writes.
 * Email failures must not interrupt tracking synchronization.
 */
export function notifyCustomerOfTracking(order: TrackingNotice): void {
  if (order.isTest ||
      !UUID.test(order.orderId) ||
      !UUID.test(order.buyerId) ||
      order.orderId.toLowerCase() === "d3d33981-90c9-4ac9-bd07-908f1b8bad5a" ||
      !EMAIL.test(order.customerEmail) ||
      !order.trackingNumber?.trim()) return;

  after(async () => {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      console.warn("NOVÉA tracking email not sent: RESEND_API_KEY missing.");
      return;
    }

    const sender = process.env.NOVEA_ORDER_ALERT_FROM?.trim()
      || "NOVÉA ODELIS <orders@mail.noveaodelis.com>";
    const productName = order.productName.replace(/[\r\n]/g, " ").slice(0, 120);
    const carrier = order.carrier?.replace(/[\r\n]/g, " ").slice(0, 80) || "Shipping carrier";
    const number = order.trackingNumber.replace(/[\r\n]/g, " ").slice(0, 150);
    const url = (() => {
      if (!order.trackingUrl) return null;
      try {
        const parsed = new URL(order.trackingUrl);
        return parsed.protocol === "https:" ? parsed.href : null;
      } catch { return null; }
    })();

    const optionalPreferences = customerUnsubscribeLinks(order.buyerId);
    const text = [
      "NOVÉA ODELIS — Your shipping update",
      "",
      "Good news! Tracking information is now available for your order.",
      "",
      "Product: " + productName,
      "Order reference: " + order.orderId,
      "Carrier: " + carrier,
      "Tracking number: " + number,
      ...(url ? ["Track your package: " + url] : []),
      "",
      "The carrier may need some time to display the first tracking scan.",
      "You can also view your order and delivery status by signing in:",
      "https://noveaodelis.com/my-orders",
      "",
      "Thank you for shopping with NOVÉA ODELIS!",
      ...(optionalPreferences
        ? ["", "Manage optional NOVÉA emails: " + optionalPreferences.page,
           "Essential shipping updates may still be sent when necessary."]
        : [])
    ].join("\n");
    // Owner 12/26: real links instead of long web addresses.
    const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const p = (t: string) => `<p style="margin:0 0 6px">${t}</p>`;
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#222;line-height:1.5">` + [
      p("<b>Good news!</b> Tracking information is now available for your order."),
      p("Product: " + esc(productName)), p("Order reference: " + esc(order.orderId)),
      p("Carrier: " + esc(carrier)), p("Tracking number: " + esc(number)),
      url ? `<p><a href="${esc(url)}" style="color:#652c46;font-weight:bold">Track your package</a></p>` : "",
      p("The carrier may need some time to display the first tracking scan."),
      `<p><a href="https://noveaodelis.com/my-orders" style="color:#652c46;font-weight:bold">View my orders</a></p>`,
      p("Thank you for shopping with NOVÉA ODELIS!"),
      optionalPreferences ? `<p style="font-size:12px;color:#777">Don't want optional emails? <a href="${esc(optionalPreferences.page)}" style="color:#777">Unsubscribe</a><br>Essential shipping updates may still be sent when necessary.</p>` : "",
    ].join("\n") + `</div>`;

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + apiKey,
          "Content-Type": "application/json",
          "Idempotency-Key": "novea-tracking-" + order.orderId
        },
        body: JSON.stringify({
          from: sender,
          to: [order.customerEmail],
          subject: "NOVÉA ODELIS — Your package tracking is available",
          text,
          html
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok)
        console.error("NOVÉA shipping notification failed with email provider status", response.status);
    } catch {
      console.error("NOVÉA shipping notification provider unavailable.");
    }
  });
}
