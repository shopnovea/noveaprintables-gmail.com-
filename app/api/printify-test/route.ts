import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const token = process.env.PRINTIFY_API_TOKEN;

  if (!token) {
    return NextResponse.json(
      { connected: false, message: "API token missing" },
      { status: 500 }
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
        { connected: false, message: "Connection failed" },
        { status: 502 }
      );
    }

    const shops = await response.json();

    return NextResponse.json({
      connected: true,
      message: "Printify connection successful!",
      storesFound: shops.length,
    });
  } catch {
    return NextResponse.json(
      { connected: false, message: "Connection error" },
      { status: 500 }
    );
  }
}
