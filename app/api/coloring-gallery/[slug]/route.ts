import artwork from "../../../../lib/novea-gallery-artwork-2026.json";

export const runtime = "nodejs";
export const revalidate = 0;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const {slug}=await params;
  if(!Object.prototype.hasOwnProperty.call(artwork,slug)) {
    return new Response("Not found",{status:404});
  }
  const encoded=artwork[slug as keyof typeof artwork];
  const png=new Uint8Array(Buffer.from(encoded,"base64"));
  return new Response(png,{
    status:200,
    headers:{
      "Content-Type":"image/png",
      "Cache-Control":"public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      "X-Content-Type-Options":"nosniff",
    },
  });
}
