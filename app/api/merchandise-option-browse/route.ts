import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../lib/printify";
import {groups} from "../../../lib/merch-supplier-variant-groups";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=45;
type CatalogVariant={
 id?:number;title?:string;is_available?:boolean;
 placeholders?:Array<{position?:string;width?:number;height?:number}>;
};
type CatalogResponse=CatalogVariant[]|{variants?:CatalogVariant[]};
type Choice={variantId:number;option:string;approved:boolean};

/**
 * Read-only on-demand supplier catalog, scoped to an existing NOVÉA
 * owner-reviewed product and its exact fixed Printify provider(s).
 * An additional supplier variant is a BROWSING choice only. Returning it
 * NEVER registers it, grants checkout, creates a Stripe session or changes
 * an existing owner-approved SKU. Supplier credentials stay on the server.
 *
 * Called only when a shopper explicitly opens "More sizes and colors" to
 * avoid loading 2,290 variants across 99 product/provider groups at once.
 */
export async function GET(request:Request){
 const title=new URL(request.url).searchParams.get("title")?.trim()??"";
 if(!title||title.length>160||/[\u0000-\u001f]/.test(title))
   return NextResponse.json({error:"Choose a NOVÉA product."},
     {status:400,headers:{"Cache-Control":"no-store"}});
 const matching=groups().filter(g=>g.title===title);
 if(!matching.length)
   return NextResponse.json({error:"No approved supplier mapping for this product."},
     {status:404,headers:{"Cache-Control":"no-store"}});
 try{
   const {token}=getPrintifyConfig();
   const collected=await Promise.all(matching.slice(0,3).map(async g=>{
     try{
       const url="https://api.printify.com/v1/catalog/blueprints/"+
         g.blueprintId+"/print_providers/"+g.providerId+"/variants.json";
       const response=await fetch(url,{
         headers:{Authorization:"Bearer "+token,Accept:"application/json"},
         next:{revalidate:300},signal:AbortSignal.timeout(15000)
       });
       if(!response.ok)throw Error("Supplier lookup HTTP "+response.status);
       const body=await response.json() as CatalogResponse;
       const variants=Array.isArray(body)?body:body.variants??[];
       if(!Array.isArray(variants))throw Error("Invalid supplier variant list.");
       const approvedIds=new Set(g.approved.map(row=>row.variantId));
       if(!variants.some(v=>approvedIds.has(v.id??-1)))
         throw Error("The original owner-approved supplier SKU is absent.");
       const output=variants.flatMap(v=>{
         if(!Number.isSafeInteger(v.id)||v.is_available===false||
           typeof v.title!=="string"||!v.title.trim()||
           v.title.length>220)return [];
         // Supplier's print position must exist. A catalog-only variant
         // without artwork placement is not shown as selectable.
         const printable=(v.placeholders??[]).some(p=>
           typeof p.position==="string"&&p.position.length>0&&
           Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
           (p.width??0)>=100&&(p.height??0)>=100);
         if(!printable)return [];
         return [{
           variantId:v.id!,option:v.title.trim(),
           approved:approvedIds.has(v.id!)
         } satisfies Choice];
       });
       return {ok:true,options:output};
     }catch{
       return {ok:false,options:[] as Choice[]};
     }
   }));
   const choices=new Map<string,Choice>();
   for(const item of collected){
     for(const variant of item.options){
       // Never conflate two providers' SKUs or claim an unapproved SKU
       // is owner-approved. We show one stable display name per option,
       // preferring an actual approved SKU if there is a duplicate label.
       const key=variant.option.toLocaleLowerCase("en-US");
       const existing=choices.get(key);
       if(!existing||(!existing.approved&&variant.approved))
         choices.set(key,variant);
     }
   }
   if(!collected.some(result=>result.ok))
     return NextResponse.json({
       error:"Supplier size and color listings are temporarily unavailable."
     },{status:503,headers:{"Cache-Control":"no-store"}});
   const variants=[...choices.values()].sort((a,b)=>
     a.option.localeCompare(b.option,"en-US",{numeric:true,sensitivity:"base"}));
   return NextResponse.json({
     title,readOnly:true,checkoutAuthorized:false,
     allGroupsChecked:collected.every(v=>v.ok),
     variants,
     additionalCount:variants.filter(v=>!v.approved).length,
     note:"Additional supplier choices are for browsing only. NOVÉA must "+
       "verify each exact variant's manufacturing cost, US shipping, "+
       "print dimensions and approved retail before purchase."
   },{headers:{"Cache-Control":"public,max-age=0,s-maxage=300"}});
 }catch{
   return NextResponse.json({error:"Additional supplier options unavailable."},
     {status:503,headers:{"Cache-Control":"no-store"}});
 }
}
