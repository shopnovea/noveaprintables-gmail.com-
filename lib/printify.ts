
import "server-only";
import { getFulfillmentMode } from "./keepsake-config";

export function getPrintifyConfig() {
  const token = process.env.PRINTIFY_API_TOKEN;
  const shopId = process.env.printify_shop_id;

  if (!token || !shopId || !/^\d+$/.test(shopId)) {
    throw new Error("Printify is not configured.");
  }

  return { token, shopId };
}

export async function printifyRequest<T>(
  path: string,
  method: "GET" | "POST" = "GET",
  body?: unknown
): Promise<T> {
  if (method === "POST") {
    if (getFulfillmentMode() === "disabled") {
      throw new Error("Printify fulfillment is disabled.");
    }
  }

  const { token } = getPrintifyConfig();

  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error("Invalid Printify API path.");
  }

  const response = await fetch(
    `https://api.printify.com/v1${path}`,
    {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Printify request failed: ${response.status}`
    );
  }

  const result = await response.text();

  return (result ? JSON.parse(result) : null) as T;
}
