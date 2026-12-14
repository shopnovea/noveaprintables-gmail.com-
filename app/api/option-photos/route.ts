import "server-only";
import {NextResponse} from "next/server";
import {readPhotoManifest} from "../../../lib/option-photos";
export const runtime="nodejs";
export const dynamic="force-dynamic";
/** Public: photo URL for each priced option of one product (sample design).
 * Read-only; contains only public image URLs. */
export async function GET(request:Request){
  const id=Number(new URL(request.url).searchParams.get("blueprintId"));
  if(!Number.isSafeInteger(id)||id<=0)return NextResponse.json({photos:{}},{status:400});
  const manifest=await readPhotoManifest(id).catch(()=>null);
  return NextResponse.json({photos:manifest?.photos??{}},{headers:{
    "Cache-Control":"public, s-maxage=600, stale-while-revalidate=3600"}});
}
