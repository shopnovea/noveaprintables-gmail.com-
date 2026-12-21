import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

export const runtime = "nodejs";

const calendars: Record<string, string> = {
  botanical: "Botanical",
  "color-your-own": "Color Your Own",
  family: "Family Organizer",
  minimalist: "Minimalist",
  business: "Small Business",
};

const prices: Record<number, number> = {
  1: 199,
  2: 299,
  3: 358,
};

const PRINTABLES_ARE_FREE: boolean = true;

export async function POST(request: NextRequest) {
  // Every printable is free by email since 12/21 (owner: "no printables for sale").
  if (PRINTABLES_ARE_FREE)
    return NextResponse.json({ error: "All NOVÉA printables are now free! Get them at noveaodelis.com/free-coloring-pages." }, { status: 410 });
  const stripeKey = process.env.STRIPE_SECRET_KEY;

  if (!stripeKey) {
    return NextResponse.json(
      { error: "Stripe is not configured" },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const selected = body?.selectedCalendars;

    if (
      !Array.isArray(selected) ||
      selected.length < 1 ||
      selected.length > 3 ||
      new Set(selected).size !== selected.length ||
      !selected.every(
        (id: unknown) =>
          typeof id === "string" &&
          Object.prototype.hasOwnProperty.call(calendars, id)
      )
    ) {
      return NextResponse.json(
        { error: "Please select 1, 2, or 3 unique calendars" },
        { status: 400 }
      );
    }

    const price = prices[selected.length];
    const names = selected.map(id => calendars[id]);
    const stripe = new Stripe(stripeKey);
    const origin = "https://noveaodelis.com";

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],

      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `NOVÉA ODELIS - ${selected.length} ${
                selected.length === 1 ? "Calendar" : "Calendars"
              }`,
              description: `2027 Full-Year Calendars: ${names.join(", ")}`,
            },
            unit_amount: price,
          },
          quantity: 1,
        },
      ],

      metadata: {
        product_id: "calendar-bundle",
        calendar_year: "2027",
        calendar_count: String(selected.length),
        selected_calendars: selected.join(","),
      },

      success_url:
        `${origin}/calendars/success?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url: `${origin}/calendars`,
    });

    if (!session.url) {
      throw new Error("Missing checkout URL");
    }

    return NextResponse.json({ url: session.url });

  } catch (error) {
    console.error("Calendar checkout error:", error);

    return NextResponse.json(
      { error: "Unable to create calendar checkout" },
      { status: 500 }
    );
  }
}
