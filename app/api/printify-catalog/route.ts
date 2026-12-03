
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const token = process.env.PRINTIFY_API_TOKEN;

  if (!token) {
    return NextResponse.json(
      { error: "Printify is not configured." },
      { status: 503 }
    );
  }

  try {
    const response = await fetch(
      "https://api.printify.com/v1/shops.json",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Unable to retrieve stores." },
        { status: 502 }
      );
    }

    const stores = await response.json();

    return NextResponse.json({
      connected: true,
      stores: stores.map(
        (store: {
          id: number;
          title: string;
          sales_channel: string;
        }) => ({
          id: store.id,
          title: store.title,
          salesChannel: store.sales_channel,
        })
      ),
    });
  } catch {
    return NextResponse.json(
      { error: "Printify connection failed." },
      { status: 500 }
    );
  }
}
