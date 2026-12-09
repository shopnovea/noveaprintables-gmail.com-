import artwork from "../../../../lib/novea-gallery-artwork-2026.json";

export const runtime = "nodejs";
export const revalidate = 0;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const {slug}=await params;
  if(slug==="christmas-fireside-cat") {
    // The source image has an unwanted horizontal scan line at its top.
    // Preserve the original hand-drawn illustration and mask only that strip.
    const original=artwork["christmas-fireside-cat"];
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="522" height="731" viewBox="0 0 522 731">'+
      '<image width="522" height="731" href="data:image/png;base64,'+original+'"/>'+
      '<rect x="0" y="0" width="522" height="20" fill="white"/></svg>';
    return new Response(svg,{headers:{"Content-Type":"image/svg+xml; charset=utf-8",
      "Cache-Control":"public, max-age=0, s-maxage=0, must-revalidate",
      "X-Content-Type-Options":"nosniff"}});
  }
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
