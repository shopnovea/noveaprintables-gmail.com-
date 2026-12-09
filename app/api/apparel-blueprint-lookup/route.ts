import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../lib/printify";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=35;
type Blueprint={id?:number;title?:string;brand?:string;model?:string;images?:string[]};
/** Read-only match for NOVÉA's unverified Gildan 64500P toddler T-shirt.
 * Do not turn candidate matches into sale SKUs. No POST, orders, drafts,
 * supplier templates, credentials or private catalog data.
 */
export async function GET(){
  try{
    const {token}=getPrintifyConfig();
    const res=await fetch("https://api.printify.com/v1/catalog/blueprints.json",{
      headers:{Authorization:"Bearer "+token,Accept:"application/json"},
      next:{revalidate:3600},signal:AbortSignal.timeout(20000)
    });
    if(!res.ok)throw new Error("Printify catalog unavailable");
    const catalog=await res.json() as Blueprint[];
    if(!Array.isArray(catalog))throw new Error("Unexpected catalog response");
    const candidates=catalog.filter(c=>
      Number.isSafeInteger(c.id)&&
      ((c.model??"").replace(/[^a-z0-9]/gi,"").toLowerCase()==="64500p"||
      (/toddler/i.test(c.title??"")&&/gildan/i.test(c.brand??""))));
    return NextResponse.json({readOnly:true,query:"Gildan 64500P Toddler T-Shirt",
      candidates:candidates.map(c=>({blueprintId:c.id,title:c.title,
        brand:c.brand,model:c.model,hasSupplierPhotos:!!c.images?.length})),
      checkoutEnabled:false},{headers:{"Cache-Control":"public, s-maxage=3600"}});
  }catch{return NextResponse.json({readOnly:true,
    candidates:[],error:"Supplier catalog could not be checked."},
    {status:503,headers:{"Cache-Control":"no-store"}});}
}
