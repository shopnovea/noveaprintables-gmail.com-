import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig } from "../../../../lib/printify";
import { PRODUCT_EXPANSION_PREVIEWS } from "../../../../lib/product-expansion-previews";
import { TEMPLATE_IMAGE_NAME, internalTemplateImageBase64 } from "../../../../lib/printify-template-artwork";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const PREFIX="NOVÉA INTERNAL EXPANSION DO NOT PRINT — ";
const INTERNAL_PRICE_CENTS=19999;
// Named, non-Choice providers selected from the owner's supplier reports.
// These are only review preferences, not promises of US manufacturing.
const PREFERRED:Record<number,number[]>={
  1155:[28],616:[1],532:[59],600:[73],661:[73],
  1268:[215],811:[73],598:[73],384:[1],
  1389:[10],5111:[217],1920:[],1288:[10]
};
type ShopVariant={id:number;cost?:number;is_enabled?:boolean};
type Product={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;variants?:ShopVariant[]};
type ShopPage={data?:Product[];last_page?:number};
type Provider={id:number;title?:string};
type Variant={id:number;is_available?:boolean;
 placeholders?:Array<{position?:string;width?:number;height?:number;
 decoration_method?:string}>};
type VariantResult=Variant[]|{variants?:Variant[]};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
 country?:{code?:string};shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>} ;
type Upload={id?:string;file_name?:string;mime_type?:string;width?:number;height?:number};
type UploadPage={data?:Upload[];last_page?:number};
async function authorized(request:Request){
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.toLowerCase().trim();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const bearer=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!email||!url||!anon||!bearer)return false;
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(bearer);
 return !error&&!!user?.email_confirmed_at&&user.email?.trim().toLowerCase()===email;
}
async function get<T>(path:string):Promise<T>{
 if(!/^\/v[12]\/(?:catalog\/|shops\/|uploads(?:\/|\.))/.test(path)||path.includes(".."))
   throw new Error("Unsupported Printify review path");
 const {token}=getPrintifyConfig();
 const response=await fetch("https://api.printify.com"+path,{
   headers:{Authorization:"Bearer "+token,Accept:"application/json"},
   cache:"no-store",signal:AbortSignal.timeout(11000)
 });
 if(!response.ok)throw new Error("Printify supplier read failed: HTTP "+response.status);
 return response.json() as Promise<T>;
}
async function existing(shopId:string):Promise<Product[]>{
 const output:Product[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const r=await get<ShopPage>("/v1/shops/"+shopId+
     "/products.json?page="+page+"&limit=50");
   if(!Array.isArray(r.data)||!Number.isSafeInteger(r.last_page)||
     (r.last_page??0)<1)throw new Error("Cannot verify the current shop inventory.");
   output.push(...r.data.filter(p=>p.visible===false&&
     typeof p.title==="string"&&p.title.startsWith(PREFIX)));
   if(page>=r.last_page!)return output;
 }
 throw new Error("Supplier inventory exceeds the safe scan limit.");
}
async function placeholder():Promise<string>{
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const r=await get<UploadPage>("/v1/uploads.json?page="+page+"&limit=50");
   if(!Array.isArray(r.data)||!Number.isSafeInteger(r.last_page))
     throw new Error("Cannot verify the existing placeholder image.");
   for(const img of r.data){
     if(img.file_name===TEMPLATE_IMAGE_NAME&&img.mime_type==="image/png"&&
       img.width===1536&&img.height===1536&&
       typeof img.id==="string"&&img.id.length>8)return img.id;
   }
   if(page>=r.last_page!)break;
 }
 // Upload only the existing conspicuous DO NOT PRINT test image.
 const {token}=getPrintifyConfig();
 const response=await fetch("https://api.printify.com/v1/uploads/images.json",{
   method:"POST",
   headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
   body:JSON.stringify({file_name:TEMPLATE_IMAGE_NAME,
     contents:internalTemplateImageBase64()}),
   cache:"no-store",signal:AbortSignal.timeout(30000)
 });
 if(!response.ok)throw new Error("Internal placeholder image creation rejected: HTTP "+response.status);
 const img=await response.json() as Upload;
 if(!img.id||img.mime_type!=="image/png"||img.file_name!==TEMPLATE_IMAGE_NAME||
   img.width!==1536||img.height!==1536)throw new Error("Placeholder image response needs review.");
 return img.id;
}
async function shortlist(blueprint:number,provider:number){
 const base="/v1/catalog/blueprints/"+blueprint+"/print_providers/"+provider;
 const [raw,methods]=await Promise.all([
   get<VariantResult>(base+"/variants.json"),
   get<Methods>("/v2/catalog/blueprints/"+blueprint+"/print_providers/"+provider+"/shipping.json")
 ]);
 const all=Array.isArray(raw)?raw:Array.isArray(raw.variants)?raw.variants:[];
 const allowed=new Set((methods.data??[]).map(m=>m.attributes?.name));
 const rateIds=new Set<number>();
 for(const method of (["economy","standard"] as const)){
   if(!allowed.has(method))continue;
   const r=await get<Rates>("/v2/catalog/blueprints/"+blueprint+
     "/print_providers/"+provider+"/shipping/"+method+".json");
   for(const row of r.data??[]){
     const a=row.attributes,cost=a?.shippingCost?.firstItem;
     if(a?.shippingType===method&&a.country?.code==="US"&&
       cost?.currency==="USD"&&Number.isSafeInteger(cost.amount)&&
       (cost.amount??-1)>=0&&Number.isSafeInteger(a.variantId))
       rateIds.add(a.variantId!);
   }
 }
 // Keep a single safe print position per hidden record.
 const selected:Array<{id:number;position:string;decorationMethod?:string}>=[];
 let position="";
 let method="";
 for(const v of all){
   if(selected.length>=4)break;
   if(!rateIds.has(v.id)||v.is_available===false)continue;
   const area=v.placeholders?.find(p=>p.position&&
     /^[a-z_]+$/.test(p.position)&&Number.isSafeInteger(p.width)&&
     Number.isSafeInteger(p.height)&&(p.width??0)>=100&&(p.height??0)>=100);
   if(!area?.position)continue;
   const decoration=area.decoration_method??"";
   if(selected.length&&(area.position!==position||decoration!==method))continue;
   if(!selected.length){position=area.position;method=decoration;}
   selected.push({id:v.id,position,decorationMethod:method||undefined});
 }
 return selected;
}
export async function POST(request:Request){
 if(!(await authorized(request)))return NextResponse.json({
   error:"Verified owner sign-in required."},{status:403,headers});
 const body=await request.json().catch(()=>null);
 const offset=body?.offset;
 if(body?.confirmed!=="create_hidden_cost_records_only"||
   !Number.isSafeInteger(offset)||offset<0||
   offset>=PRODUCT_EXPANSION_PREVIEWS.length||offset%2!==0)
   return NextResponse.json({error:"Explicit owner approval and valid offset required."},
     {status:400,headers});
 try{
   const {shopId,token}=getPrintifyConfig();
   const current=await existing(shopId);
   const styles=PRODUCT_EXPANSION_PREVIEWS.slice(offset,offset+2);
   const results=[];
   let imgId:string|null=null;
   for(const item of styles){
     const ids=PREFERRED[item.blueprintId]??[];
     if(ids.length===0){
       results.push({title:item.title,status:"blocked",
         reason:"No fixed non-Choice supplier was verified. Cannot prepare costs."});
       continue;
     }
     const providerId=ids[0];
     const title=PREFIX+item.title+" — "+item.blueprintId+"-"+providerId;
     const duplicates=current.filter(p=>p.title===title);
     if(duplicates.length>1){
       results.push({title:item.title,status:"blocked",
         reason:"Multiple internal templates found; no changes attempted."});
       continue;
     }
     try{
       const variants=await shortlist(item.blueprintId,providerId);
       if(variants.length===0){
         results.push({title:item.title,status:"blocked",
           reason:"No current exact printable SKU with valid US shipping."});
         continue;
       }
       const saved=duplicates[0];
       if(saved){
         if(!saved.id||saved.visible!==false||saved.blueprint_id!==item.blueprintId||
           saved.print_provider_id!==providerId||!Array.isArray(saved.variants)||
           variants.some(v=>!saved.variants?.some(s=>s.id===v.id&&s.is_enabled===true))){
           results.push({title:item.title,status:"blocked",
             reason:"Existing hidden record does not match current supplier options."});
           continue;
         }
         results.push({title:item.title,status:"existing",
           providerId,variantIds:variants.map(v=>v.id),
           costs:variants.map(v=>({variantId:v.id,
             costCents:saved.variants?.find(x=>x.id===v.id)?.cost??null}))});
         continue;
       }
       if(!imgId)imgId=await placeholder();
       const imageId=imgId;
       const position=variants[0].position;
       const decorationMethod=variants[0].decorationMethod;
       const place:{position:string;images:Array<{id:string;x:number;y:number;
         scale:number;angle:number}>;decoration_method?:string}={
         position,images:[{id:imageId,x:0.5,y:0.5,scale:1,angle:0}]
       };
       if(decorationMethod)place.decoration_method=decorationMethod;
       const payload={
         title,visible:false,
         description:"NOVÉA INTERNAL COST-ONLY RECORD. DO NOT PUBLISH OR PRINT. NO CUSTOMER ARTWORK. $199.99 IS A PLACEHOLDER, NOT A RETAIL PRICE.",
         blueprint_id:item.blueprintId,print_provider_id:providerId,
         variants:variants.map(v=>({id:v.id,price:INTERNAL_PRICE_CENTS,is_enabled:true})),
         print_areas:[{variant_ids:variants.map(v=>v.id),placeholders:[place]}]
       };
       const resp=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products.json",{
         method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json",
           "User-Agent":"NOVEA-Owner-Cost-Review/1.0"},
         cache:"no-store",body:JSON.stringify(payload),signal:AbortSignal.timeout(25000)
       });
       if(!resp.ok)throw new Error("Printify rejected hidden product: HTTP "+resp.status);
       const created=await resp.json() as Product;
       if(!created.id||created.visible!==false||
         created.blueprint_id!==item.blueprintId||
         created.print_provider_id!==providerId||
         !Array.isArray(created.variants)||variants.some(v=>
           !created.variants?.some(x=>x.id===v.id&&x.is_enabled===true)))
         throw new Error("Supplier returned an unexpected record; review before retrying.");
       current.push(created);
       results.push({title:item.title,status:"created_hidden",
         providerId,variantIds:variants.map(v=>v.id),
         costs:variants.map(v=>({variantId:v.id,
           costCents:created.variants?.find(x=>x.id===v.id)?.cost??null}))});
     }catch(error){
       results.push({title:item.title,status:"blocked",
         reason:error instanceof Error?error.message.slice(0,180):
           "Current supplier record cannot be verified."});
     }
   }
   return NextResponse.json({
     results,processed:results.length,offset,total:PRODUCT_EXPANSION_PREVIEWS.length,
     nextOffset:offset+results.length<PRODUCT_EXPANSION_PREVIEWS.length?
       offset+results.length:null,
     hiddenPrintifyRecordsOnly:true,storefrontPublished:false,
     checkoutApproved:false,purchasesCreated:false,productionAuthorized:false,
     note:"May create internal, unpublished Printify cost-only records with conspicuous DO NOT PRINT artwork. No buyer, order, charge or published listing."
   },{headers});
 }catch(error){
   return NextResponse.json({error:error instanceof Error?error.message.slice(0,180):
     "Unable to verify Printify shop for owner cost review."},{status:502,headers});
 }
}
