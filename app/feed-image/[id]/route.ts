// Owner 12/30: Merchant Center couldn't load the product pictures ("In progress",
// "Unable to do quality & policy checks"). The feed pointed Google at
// images.printify.com, which our robots.txt doesn't control. This serves the same
// picture from noveaodelis.com, where Googlebot-Image is allowed.
export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const clean = id.replace(/\.(jpe?g|png)$/i, "");
  if (!/^[0-9a-f]{24}$/.test(clean)) return new Response("Not found", { status: 404 });
  const r = await fetch("https://images.printify.com/" + clean, { signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!r || !r.ok) return new Response("Not found", { status: 404 });
  const type = r.headers.get("content-type") || "image/jpeg";
  if (!type.startsWith("image/")) return new Response("Not found", { status: 404 });
  return new Response(await r.arrayBuffer(), {
    headers: { "Content-Type": type, "Cache-Control": "public, max-age=86400, s-maxage=604800" },
  });
}
