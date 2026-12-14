import "server-only";
import {NextResponse} from "next/server";
import {OPTION_PHOTO_BUCKET,serviceStorage,type PhotoManifest} from "../../../lib/option-photos";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
/** Public: one "cover" photo per product (its first option photo, shown with
 * NOVÉA's sample design) so listings can use it instead of a blank catalog
 * photo. Built from the public photo manifests; cached at the edge. */
export async function GET(){
  const admin=serviceStorage();
  if(!admin)return NextResponse.json({covers:{}});
  const covers:Record<string,string>={};
  try{
    const names:string[]=[];
    for(let offset=0;offset<2000;offset+=1000){
      const {data,error}=await admin.storage.from(OPTION_PHOTO_BUCKET)
        .list("manifests",{limit:1000,offset});
      if(error||!data?.length)break;
      names.push(...data.map(f=>f.name).filter(n=>/^\d+\.json$/.test(n)));
      if(data.length<1000)break;
    }
    for(let i=0;i<names.length;i+=12){
      await Promise.all(names.slice(i,i+12).map(async name=>{
        const {data}=await admin.storage.from(OPTION_PHOTO_BUCKET).download("manifests/"+name);
        if(!data)return;
        try{
          const m=JSON.parse(await data.text()) as PhotoManifest;
          const first=Object.values(m.photos??{}).find(v=>typeof v==="string"&&v.startsWith("https://"));
          if(first&&Number.isSafeInteger(m.blueprintId))covers[String(m.blueprintId)]=first;
        }catch{/* skip unreadable manifest */}
      }));
    }
  }catch{/* return what we have */}
  return NextResponse.json({covers},{headers:{
    "Cache-Control":"public, s-maxage=900, stale-while-revalidate=3600"}});
}
