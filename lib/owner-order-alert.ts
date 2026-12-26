import "server-only";
import { after } from "next/server";
import { getFulfillmentMode } from "./keepsake-config";
import { customerAllowsOrderEmail, customerUnsubscribeLinks } from "./order-email-preferences";

type PaidOrder = {
  orderId: string;
  buyerId: string;
  productName: string;
  amountPaidCents: number;
  customerEmail: string | null;
  isTest: boolean;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/**
 * Schedule independent owner/customer transactional messages only after a
 * VERIFIED paid live order was newly and successfully recorded in NOVÉA.
 *
 * A repeated Stripe webhook must not call this function for an existing order.
 * Resend idempotency keys provide a second duplicate-send safeguard.
 *
 * Outbound mail is optional: a missing service or delivery failure NEVER
 * changes paid-order recording or starts Printify production.
 */
export function notifyPartiesOfNewOrder(order: PaidOrder): void {
  if (order.isTest ||
      order.orderId.toLowerCase() === "d3d33981-90c9-4ac9-bd07-908f1b8bad5a" ||
      !UUID.test(order.orderId) ||
      !Number.isSafeInteger(order.amountPaidCents) ||
      order.amountPaidCents < 1) return;

  after(async () => {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      console.warn("NOVÉA order emails not sent: RESEND_API_KEY is not configured.");
      return;
    }

    const from = process.env.NOVEA_ORDER_ALERT_FROM?.trim()
      || "NOVÉA ODELIS <orders@mail.noveaodelis.com>";
    const ownerEmail = process.env.NOVEA_ORDER_ALERT_TO?.trim()
      || process.env.KEEPSAKE_OWNER_EMAIL?.trim();
    const customerEmail = order.customerEmail?.trim();
    const name = order.productName.replace(/[\r\n]/g, " ").slice(0, 120);
    const total = "$" + (order.amountPaidCents / 100).toFixed(2);

    async function send(
      to: string,
      audience: "owner" | "customer",
      subject: string,
      message: string,
      customHeaders?: Record<string, string>,
      html?: string
    ) {
      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + apiKey,
            "Content-Type": "application/json",
            "Idempotency-Key": "novea-" + audience + "-paid-" + order.orderId
          },
          body: JSON.stringify({ from, to: [to], subject, text: message, ...(html ? { html } : {}), ...(customHeaders ? { headers: customHeaders } : {}) }),
          cache: "no-store",
          signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) {
          console.error("NOVÉA " + audience + " order notification failed with provider status", response.status);
        }
      } catch {
        console.error("NOVÉA " + audience + " order notification provider unavailable.");
      }
    }

    // Short order number (start of the order reference shown in My Orders),
    // so every order email gets its own line in the inbox.
    const shortRef = "#" + String(order.orderId).slice(0, 8).toUpperCase();
    const pending: Promise<void>[] = [];

    if (ownerEmail && EMAIL.test(ownerEmail)) {
      pending.push(send(ownerEmail, "owner",
        "NOVÉA: New paid order " + shortRef + " — " + name,
        [
          "NOVÉA — New paid order",
          "",
          "Product: " + name,
          "Amount paid: " + total,
          getFulfillmentMode() === "automatic" ? "Status: Paid — automatic production checks queued. Exceptions will need owner review." : "Status: Paid — awaiting owner review and Printify production",
          "Order ID: " + order.orderId,
          "",
          "Review the order and approved artwork:",
          "https://noveaodelis.com/admin",
          "",
          "This is an owner notification, not a request to charge Printify."
        ].join("\n")
      ));
    } else {
      console.warn("NOVÉA owner order notification email is not configured.");
    }

    const links = customerUnsubscribeLinks(order.buyerId);
    const customerOptedIn = customerEmail && EMAIL.test(customerEmail) &&
      links !== null &&
      await customerAllowsOrderEmail(order.buyerId, customerEmail);
    if (customerOptedIn && customerEmail && links) {
      pending.push(send(customerEmail, "customer",
        "NOVÉA ODELIS — Order " + shortRef + " is confirmed",
        customerLines(name, total, order.orderId, links.page).join("\n"),
        {
          "List-Unsubscribe": "<" + links.oneClick + ">",
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click"
        },
        customerHtml(customerLines(name, total, order.orderId, links.page), links.page)
      ));
    } else if (customerEmail && links) {
      // A saved opt-out is intentional. Do not send an optional email.
      console.info("NOVÉA optional customer notification skipped by preference or address verification.");
    } else {
      console.warn("NOVÉA customer order email unavailable: missing address or unsubscribe configuration.");
    }

    await Promise.allSettled(pending);
  });
}

/** Customer confirmation lines (plain-text version). */
function customerLines(name: string, total: string, orderId: string, unsubscribe: string): string[] {
  return [
          "Thank you for your order from NOVÉA ODELIS!",
          "",
          "We received your payment and saved your approved design.",
          "",
          "Product: " + name,
          "Total paid: " + total,
          "Order reference: " + orderId,
          "Order status: Paid — awaiting production",
          "",
          getFulfillmentMode() === "automatic" ? "The approved design will be automatically checked before printing." : "Your personalized product will be reviewed before it is sent",
          "for printing and shipping. This is an order confirmation,",
          "not a shipping confirmation.",
          "",
          "You can view your order status after signing in:",
          "https://noveaodelis.com/my-orders",
          "",
          "Thank you for creating with NOVÉA ODELIS!",
          "",
          "Unsubscribe from optional NOVÉA order emails:",
          unsubscribe,
          "Essential payment, security, and shipping messages may still be sent."
        ];
}
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Same email with real links (owner 12/26: the long unsubscribe address
 * looked bad, so it's a short "Unsubscribe" link now). */
function customerHtml(lines: string[], unsubscribe: string): string {
  const body: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line === unsubscribe) continue;
    if (line.startsWith("Unsubscribe from optional")) {
      body.push(`<p style="font-size:12px;color:#777">Don't want optional order emails? <a href="${esc(unsubscribe)}" style="color:#777">Unsubscribe</a>`);
      continue;
    }
    if (line.startsWith("Essential payment")) { body.push(`<br>${esc(line)}</p>`); continue; }
    if (line === "https://noveaodelis.com/my-orders") { body.push(`<p><a href="https://noveaodelis.com/my-orders" style="color:#652c46;font-weight:bold">View my orders</a></p>`); continue; }
    body.push(line === "" ? "" : `<p style="margin:0 0 6px">${esc(line)}</p>`);
  }
  return `<div style="font-family:Arial,sans-serif;font-size:15px;color:#222;line-height:1.5">${body.join("\n")}</div>`;
}
