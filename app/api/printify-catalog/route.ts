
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

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const products = [
    { id: 582, name: "Mouse Pad" },
    { id: 608, name: "Mouse Pad (Rectangle)" },
    { id: 895, name: "Rectangular Mouse Pad" },
  ];

  try {
    const results = await Promise.all(
      products.map(async (product) => {
        const response = await fetch(
          `https://api.printify.com/v1/catalog/blueprints/${product.id}/print_providers.json`,
          {
            headers,
            cache: "no-store",
          }
        );

        if (!response.ok) {
          return {
            ...product,
            error: "Unable to retrieve providers.",
            status: response.status,
          };
        }

        const providers = await response.json();

        return {
          ...product,
          providers: providers.map(
            (provider: {
              id: number;
              title: string;
              location: unknown;
            }) => ({
              id: provider.id,
              name: provider.title,
              location: provider.location,
            })
          ),
        };
      })
    );

    return NextResponse.json({
      connected: results.every(
        (result) => !("error" in result)
      ),
      products: results,
    });
  } catch {
    return NextResponse.json(
      { error: "Printify connection failed." },
      { status: 500 }
    );
  }
}
