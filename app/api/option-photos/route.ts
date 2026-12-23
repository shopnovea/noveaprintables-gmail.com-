import "server-only";
import {after,NextResponse} from "next/server";
import {readPhotoManifest} from "../../../lib/option-photos";
import {optionPhotoTargets} from "../../../lib/novea-expansion-sale";
import {runOptionPhotos} from "../../../lib/option-photo-job";
import {readHiddenPhotos} from "../../../lib/hidden-photos";
import {createHash} from "node:crypto";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
/** Public: photo URL for each priced option of one product (sample design).
 * If photos are missing, make them right after responding (one product at a
 * time site-wide, only for NOVÉA's own priced products; no orders). */
export async function GET(request:Request){
  const id=Number(new URL(request.url).searchParams.get("blueprintId"));
  if(!Number.isSafeInteger(id)||id<=0)return NextResponse.json({photos:{}},{status:400});
  const manifest=await readPhotoManifest(id).catch(()=>null);
  // Only plain-product photos (no sample art) are shown to shoppers.
  // Only real-photo sets (drawings filtered out) are shown to shoppers.
  let photos:Record<string,string>=manifest?.art==="real-v1"?manifest.photos:{};
  // Owner 12/23: a color photo is NOVÉA's copy of a regular photo (its file
  // name is a code made from the original's address). When the owner hides
  // the original, hide the copy too.
  try{
    const hidden=await readHiddenPhotos();
    const codes=new Set(Object.values(hidden.photos??{}).map(h=>typeof h?.url==="string"?createHash("sha1").update(h.url).digest("hex").slice(0,20):""));
    photos=Object.fromEntries(Object.entries(photos).filter(([,u])=>{
      const m=/\/c-([0-9a-f]{20})\.[a-z]+$/i.exec(u.split("?")[0]);return !(m&&codes.has(m[1]));
    }));
  }catch{/* photos stay as they are */}
  let pending=false;
  try{
    const target=(await optionPhotoTargets()).find(t=>t.blueprintId===id);
    // Pending only until this product has been checked once; options with
    // no real photo stay without one (the regular photo is shown).
    pending=!!target&&manifest?.art!=="real-v1";
    if(pending)after(async()=>{
      await runOptionPhotos({limit:1,blueprintId:id,useLock:true}).catch(()=>null);
    });
  }catch{/* Photos stay as they are. */}
  return NextResponse.json({photos,pending},{headers:{
    "Cache-Control":pending?"public, s-maxage=20, stale-while-revalidate=20":
      "public, s-maxage=60, stale-while-revalidate=60"}});
}
