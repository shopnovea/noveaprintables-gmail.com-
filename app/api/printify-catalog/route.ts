
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const token = process.env.PRINTIFY_API_TOKEN;

  if (!token) {
    return NextResponse.json(
      { error: "Printify is not configured." },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(
      "https://api.printify.com/v1/catalog/blueprints.json",
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        {
          error: "Unable to retrieve Printify catalog.",
          status: response.status,
        },
        { status: 502 }
      );
    }

    const catalog = await response.json();

    const mousePads = catalog
      .filter((product: { title: string }) =>
        /mouse\s*pad/i.test(product.title)
      )
      .map((product: {
        id: number;
        title: string;
        brand: string;
        model: string;
        images: string[];
      }) => ({
        id: product.id,
        title: product.title,
        brand: product.brand,
        model: product.model,
        images: product.images,
      }));

    return NextResponse.json({
      connected: true,
      productsFound: mousePads.length,
      products: mousePads,
    });
  } catch {
    return NextResponse.json(
      { error: "Printify connection failed." },
      { status: 500 }
    );
  }
}
