import "server-only";
import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../lib/printify";
import {buildNovExpansion288} from "../../../lib/nov-build-288";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=45;
type Blueprint={id?:number;title?:string;brand?:string;images?:unknown};

/** Public catalog metadata ONLY. Never expose NOVÉA's Printify token,
 * supplier costs, unpublished Printify product records or owner data.
 * The storefront keeps every new style browse-only until owner approval.
 */
export async function GET(){
  try{
    const {token}=getPrintifyConfig();
    const response=await fetch("https://api.printify.com/v1/catalog/blueprints.json",{
      method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},
      next:{revalidate:21600},signal:AbortSignal.timeout(22000)
    });
    if(!response.ok)throw Error("Supplier catalog temporarily unavailable");
    const raw=await response.json() as Blueprint[]|{data?:Blueprint[]};
    const entries=Array.isArray(raw)?raw:raw.data;
    if(!Array.isArray(entries))throw Error("Supplier catalog format changed.");
    const batch=buildNovExpansion288(entries);
    if(batch.items.length!==288)
      throw Error("Incomplete public expansion batch; no partial listing served.");
    const items=batch.items.map(p=>({
      blueprintId:p.blueprintId,title:p.title,category:p.category,
      brand:p.brand,image:p.image
    }));
    return NextResponse.json({
      items,count:items.length,browseOnly:true,customerCheckoutEnabled:false
    },{headers:{"Cache-Control":"public, s-maxage=300, stale-while-revalidate=3600"}});
  }catch{
    return NextResponse.json({error:"Additional styles are temporarily unavailable."},{
      status:503,headers:{"Cache-Control":"no-store"}});
  }
}