import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const calendars: Record<string, { name: string; file: string }> = {
  botanical: {
    name: "Botanical",
    file: "calendars/NOVEA_2027_Botanical_Calendar.pdf",
  },
  "color-your-own": {
    name: "Color Your Own",
    file: "calendars/2027_Complete_Calendar.pdf",
  },
  family: {
    name: "Family Organizer",
    file: "calendars/NOVEA_2027_Family_Organizer.pdf",
  },
  minimalist: {
    name: "Minimalist",
    file: "calendars/NOVEA_2027_Minimalist_Monthly.pdf",
  },
  business: {
    name: "Small Business",
    file: "calendars/NOVEA_2027_Small_Business_Calendar.pdf",
  },
};

const prices: Record<number, number> = {
  1: 199,
  2: 299,
  3: 358,
};

const responseHeaders = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
};

export async function GET(request: NextRequest) {
  try {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      ?.trim()
      .replace(/\/$/, "");
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!stripeKey || !supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: "Download service is not configured" },
        { status: 500 }
      );
    }

    const params = new URL(request.url).searchParams;
    const sessionId = params.get("session_id");
    const calendarId = params.get("calendar");

    if (!sessionId || !sessionId.startsWith("cs_")) {
      return NextResponse.json(
        { error: "Invalid checkout session" },
        { status: 400 }
      );
    }

    const stripe = new Stripe(stripeKey);
    const session =
      await stripe.checkout.sessions.retrieve(sessionId);

    const selected = (
      session.metadata?.selected_calendars ?? ""
    ).split(",").filter(Boolean);

    const count = selected.length;
    const expectedPrice = prices[count];

    const subtotal = session.amount_subtotal;
    const total = session.amount_total;
    const discount =
      session.total_details?.amount_discount ?? 0;

    const validAmounts =
      typeof subtotal === "number" &&
      typeof total === "number" &&
      Number.isInteger(subtotal) &&
      Number.isInteger(total) &&
      Number.isInteger(discount) &&
      subtotal === expectedPrice &&
      discount >= 0 &&
      discount <= subtotal &&
      total >= 0 &&
      total === subtotal - discount &&
      (session.total_details?.amount_tax ?? 0) === 0 &&
      (session.total_details?.amount_shipping ?? 0) === 0;

    const validPayment =
      (
        session.payment_status === "paid" &&
        typeof total === "number" &&
        total > 0
      ) ||
      (
        (
          session.payment_status === "paid" ||
          session.payment_status === "no_payment_required"
        ) &&
        total === 0 &&
        typeof subtotal === "number" &&
        subtotal > 0 &&
        discount === subtotal
      );

    if (
      session.status !== "complete" ||
      session.mode !== "payment" ||
      session.currency !== "usd" ||
      session.metadata?.product_id !== "calendar-bundle" ||
      session.metadata?.calendar_year !== "2027" ||
      session.metadata?.calendar_count !== String(count) ||
      count < 1 ||
      count > 3 ||
      new Set(selected).size !== count ||
      !selected.every(id =>
        Object.prototype.hasOwnProperty.call(calendars, id)
      ) ||
      !validAmounts ||
      !validPayment
    ) {
      return NextResponse.json(
        { error: "Payment not verified" },
        { status: 403 }
      );
    }

    if (calendarId === null) {
      return NextResponse.json(
        {
          calendars: selected.map(id => ({
            id,
            name: calendars[id].name,
          })),
          amount_paid: session.amount_total,
        },
        { headers: responseHeaders }
      );
    }

    if (!selected.includes(calendarId)) {
      return NextResponse.json(
        { error: "Calendar not included in your purchase" },
        { status: 403 }
      );
    }

    const headers: Record<string, string> = {
      apikey: supabaseKey,
      "Content-Type": "application/json",
    };

    if (supabaseKey.split(".").length === 3) {
      headers.Authorization = `Bearer ${supabaseKey}`;
    }

    const filePath = calendars[calendarId].file
      .split("/")
      .map(encodeURIComponent)
      .join("/");

    const response = await fetch(
      `${supabaseUrl}/storage/v1/object/sign/printable-files/${filePath}`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({ expiresIn: 60 }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error("Unable to generate download link");
    }

    const data = await response.json();
    const signedPath = data.signedURL ?? data.signedUrl;

    if (typeof signedPath !== "string" || !signedPath) {
      throw new Error("Missing download URL");
    }

    const downloadUrl = signedPath.startsWith("http")
      ? signedPath
      : `${supabaseUrl}/storage/v1${
          signedPath.startsWith("/") ? "" : "/"
        }${signedPath}`;

    return NextResponse.redirect(downloadUrl, {
      headers: responseHeaders,
    });

  } catch (error) {
    console.error("Calendar download error:", error);

    return NextResponse.json(
      { error: "Unable to prepare your calendar download" },
      { status: 500 }
    );
  }
}
