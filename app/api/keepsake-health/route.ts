
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  getPrintifyConfig,
  printifyRequest,
} from "../../../lib/printify";
import {
  getKeepsakeMode,
  getFulfillmentMode,
} from "../../../lib/keepsake-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  let stage = "Configuration";

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const owner = process.env.KEEPSAKE_OWNER_EMAIL
      ?.trim()
      .toLowerCase();

    const authorization =
      request.headers.get("authorization") || "";

    if (
      !url ||
      !key ||
      !owner ||
      !authorization.startsWith("Bearer ")
    ) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const supabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(
      authorization.slice(7).trim()
    );

    if (
      error ||
      !user?.email_confirmed_at ||
      user.email?.trim().toLowerCase() !== owner
    ) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    stage = "Printify configuration";

    const { shopId } = getPrintifyConfig();

    stage = "Store access";

    const shops = await printifyRequest<
      { id: number; title: string }[]
    >("/shops.json");

    const shop = shops.find(
      (item) => String(item.id) === shopId
    );

    if (!shop) {
      return NextResponse.json(
        { error: "Configured Printify store not found." },
        { status: 502 }
      );
    }

    stage = "Order access";

    await printifyRequest(
      `/shops/${shopId}/orders.json?limit=1`
    );

    stage = "Artwork access";

    await printifyRequest(
      "/uploads.json?limit=1"
    );

    return NextResponse.json(
      {
        connected: true,
        store: shop.title,
        shopId,
        storeAccess: true,
        orderReadAccess: true,
        artworkReadAccess: true,
        ordering: getKeepsakeMode(),
        fulfillment: getFulfillmentMode(),
        writeAccessTested: false,
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    const message =
      error instanceof Error &&
      /^Printify request failed: \d{3}$/.test(error.message)
        ? error.message
        : "Configuration or connection failed.";

    return NextResponse.json(
      {
        error: `${stage}: ${message}`,
      },
      {
        status: 502,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
