import {productPhotoGalleries} from "../../creative-studio/products/productPhotoGalleries";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const allowedShirts=new Set([
  "Classic Crew Neck",
  "Premium Crew Neck",
  "Premium V-Neck",
  "Classic Women's V-Neck",
]);
const cacheHeaders={
  "Cache-Control":"public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
  "X-Content-Type-Options":"nosniff",
};

/** Read-only, same-origin proxy for the genuine first Printify product photo.
 * The browser uses its pixels for an *approximate* color view; the selected
 * variant is still verified independently before payment. No client URL input
 * is accepted, and only these catalog-allowlisted Printify images are fetched.
 */
export async function GET(request:Request){
  const url=new URL(request.url);
  const name=url.searchParams.get("name")||"";
  if(!allowedShirts.has(name))return new Response(null,{status:404});
  const photo=productPhotoGalleries[name]?.[0];
  if(!photo)return new Response(null,{status:404});
  let remote:URL;
  try{remote=new URL(photo)}catch{return new Response(null,{status:404})}
  if(remote.protocol!=="https:"||remote.hostname!=="images.printify.com")
    return new Response(null,{status:404});
  try{
    const upstream=await fetch(remote.toString(),{
      next:{revalidate:86400},signal:AbortSignal.timeout(12000),
      headers:{Accept:"image/avif,image/webp,image/png,image/jpeg,*/*"},
    });
    if(!upstream.ok)return new Response(null,{status:502});
    const type=upstream.headers.get("content-type")||"";
    if(!/^image\/(jpeg|png|webp|avif)(?:;|$)/i.test(type))
      return new Response(null,{status:502});
    const bytes=await upstream.arrayBuffer();
    if(bytes.byteLength===0||bytes.byteLength>3_000_000)
      return new Response(null,{status:502});
    return new Response(bytes,{status:200,headers:{
      ...cacheHeaders,"Content-Type":type,
    }});
  }catch{return new Response(null,{status:502})}
}
