import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig } from "../../../../lib/printify";
import { SELECTED_NEW_ARRIVALS } from "../../../../lib/selected-new-arrivals";

const PHONE_CASES = SELECTED_NEW_ARRIVALS.filter(p =>
  p.category==="Phone Cases & Accessories" &&
  /case/i.test(p.title) && Number.isSafeInteger(p.blueprintId)
).map(p=>({title:p.title,blueprintId:p.blueprintId!}));
import { TEMPLATE_IMAGE_NAME,internalTemplateImageBase64 } from "../../../../lib/printify-template-artwork";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const PREFIX="NOVÉA INTERNAL PHONE CASE DO NOT PRINT — ";
const PLACEHOLDER_PRICE=19999;
type Provider={id:number;title?:string;country?:string;location?:{country?:string}};
type Product={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;variants?:Array<{id:number;cost?:number;is_enabled?:boolean;is_available?:boolean}>};
type Page={data?:Product[];last_page?:number};
type Image={id?:string;file_name?:string;mime_type?:string;width?:number;height?:number};
type Images={data?:Image[];last_page?:number};
type Variant={id:number;title?:string;is_available?:boolean;
 placeholders?:Array<{position?:string;width?:number;height?:number;decoration_method?:string}>};
type Variants=Variant[]|{variants?:Variant[]};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type RateRow={attributes?:{shippingType?:string;variantId?:number;
 country?:{code?:string};shippingCost?:{firstItem?:{amount?:number;currency?:string}}}};
type Rates={data?:RateRow[]};
type ShippingMethod="economy"|"standard";
type Sku={variantId:number;option:string;placeholders:NonNullable<Variant["placeholders"]>;
 shippingMethod:ShippingMethod;shippingCents:number};
type Eligible={providerId:number;providerName:string;returnCountry:"US";sku:Sku};
function response(body:object,status=200){return NextResponse.json(body,{headers,status});}
async function owner(request:Request){
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!token||!url||!anon||!email)return false;
 const db=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await db.auth.getUser(token);
 return !error&&!!user?.email_confirmed_at&&user.email?.trim().toLowerCase()===email;
}
async function get<T>(path:string):Promise<T>{
 if(!/^\/v[12]\/(?:shops\/|catalog\/|uploads(?:\/|\.))/.test(path)||path.includes(".."))
  throw new Error("Unsupported Printify inventory read.");
 const {token}=getPrintifyConfig();
 const r=await fetch("https://api.printify.com"+path,{
  headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  cache:"no-store",signal:AbortSignal.timeout(13000)
 });
 if(!r.ok)throw new Error("Printify catalog unavailable (HTTP "+r.status+").");
 return r.json() as Promise<T>;
}
async function shopProducts(shopId:string):Promise<Product[]>{
 const products:Product[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const result=await get<Page>("/v1/shops/"+shopId+"/products.json?page="+page+"&limit=50");
  if(!Array.isArray(result.data)||!Number.isSafeInteger(result.last_page)||(result.last_page??0)<1)
   throw new Error("Current Printify shop inventory is incomplete.");
  products.push(...result.data.filter(v=>v.title?.startsWith(PREFIX)));
  if(page>=result.last_page!)return products;
 }
 throw new Error("Printify shop is too large to check hidden records safely.");
}
async function placeholder():Promise<string>{
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const data=await get<Images>("/v1/uploads.json?page="+page+"&limit=50");
  if(!Array.isArray(data.data)||!Number.isSafeInteger(data.last_page))
   throw new Error("Placeholder image inventory cannot be read.");
  const match=data.data.find(image=>image.file_name===TEMPLATE_IMAGE_NAME&&
   image.mime_type==="image/png"&&image.width===1536&&image.height===1536&&!!image.id);
  if(match?.id)return match.id;
  if(page>=data.last_page!)break;
 }
 const {token}=getPrintifyConfig();
 const upload=await fetch("https://api.printify.com/v1/uploads/images.json",{
  method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
  body:JSON.stringify({file_name:TEMPLATE_IMAGE_NAME,contents:internalTemplateImageBase64()}),
  cache:"no-store",signal:AbortSignal.timeout(30000)
 });
 if(!upload.ok)throw new Error("Unable to create INTERNAL DO NOT PRINT placeholder.");
 const result=await upload.json() as Image;
 if(!result.id||result.mime_type!=="image/png"||
   result.file_name!==TEMPLATE_IMAGE_NAME||result.width!==1536||result.height!==1536)
  throw new Error("Internal placeholder upload is not verified.");
 return result.id;
}
function cheapest99(cost:number,shipping:number):{retail:number;margin:number}|null{
 if(!Number.isSafeInteger(cost)||cost<1||!Number.isSafeInteger(shipping)||shipping<0)return null;
 for(let dollars=1;dollars<300;dollars++){
  const retail=dollars*100-1,fee=Math.ceil(retail*0.029)+30;
  const margin=retail-cost-shipping-fee;
  if(margin>=500)return {retail,margin};
 }
 return null;
}
function validatedPlaces(v:Variant){
 if(!Array.isArray(v.placeholders)||v.placeholders.length<1||
   v.placeholders.length>8)return null;
 const valid=v.placeholders.every(p=>p.position&&/^[a-z_]+$/.test(p.position)&&
  Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
  (p.width??0)>=100&&(p.height??0)>=100);
 return valid?v.placeholders:null;
}
/** Require a fixed, named provider with a United States provider address,
 * an available print layout and an exact variant-specific U.S. shipping rate.
 * The provider address is NOT by itself proof of US manufacturing.
 */
async function eligible(blueprintId:number,candidate:Provider):Promise<Eligible|null>{
 if(!candidate.id||candidate.id===99)return null; // Printify Choice: unknown factory.
 const detail=await get<Provider>("/v1/catalog/print_providers/"+candidate.id+".json");
 if(detail.id!==candidate.id||detail.location?.country!=="US")return null;
 const base="/catalog/blueprints/"+blueprintId+"/print_providers/"+candidate.id;
 const [raw,methods]=await Promise.all([
  get<Variants>("/v1"+base+"/variants.json"),
  get<Methods>("/v2"+base+"/shipping.json")
 ]);
 const variants=Array.isArray(raw)?raw:Array.isArray(raw.variants)?raw.variants:[];
 const names=new Set((methods.data??[]).map(m=>m.attributes?.name));
 const costByVariant=new Map<number,{method:ShippingMethod;cents:number}>();
 for(const method of (["economy","standard"] as const)){
  if(!names.has(method))continue;
  const data=await get<Rates>("/v2"+base+"/shipping/"+method+".json");
  const amounts=new Map<number,number>();
  for(const row of data.data??[]){
   const a=row.attributes,price=a?.shippingCost?.firstItem;
   if(a?.shippingType!==method||a.country?.code!=="US"||
     price?.currency!=="USD"||!Number.isSafeInteger(price.amount)||
     (price.amount??-1)<0||(price.amount??0)>20000||!Number.isSafeInteger(a.variantId))continue;
   amounts.set(a.variantId!,Math.max(amounts.get(a.variantId!)??0,price.amount!));
  }
  for(const [id,cents] of amounts)if(!costByVariant.has(id))
   costByVariant.set(id,{method,cents});
 }
 const choices=variants.flatMap(v=>{
  const shipping=costByVariant.get(v.id),places=validatedPlaces(v);
  if(!shipping||!places||v.is_available===false)return [];
  return [{
    variantId:v.id,option:v.title??("Supplier option "+v.id),
    placeholders:places,shippingMethod:shipping.method,shippingCents:shipping.cents
  } satisfies Sku];
 }).sort((a,b)=>{
   const modelRank=(title:string)=>{
     const n=title.toLowerCase();
     if(/iphone 18/.test(n))return 0;
     if(/iphone 17/.test(n))return 1;
     if(/iphone 16/.test(n))return 2;
     if(/galaxy s26/.test(n))return 3;
     if(/galaxy s25/.test(n))return 4;
     if(/galaxy s24/.test(n))return 5;
     if(/iphone 15/.test(n))return 6;
     return 7;
   };
   return modelRank(a.option)-modelRank(b.option)||
     a.shippingCents-b.shippingCents||a.variantId-b.variantId;
 });
 if(!choices.length)return null;
 return {providerId:candidate.id,providerName:detail.title??candidate.title??"Print provider",
  returnCountry:"US",sku:choices[0]};
}
async function createdCost(product:Product,variantId:number){
 if(!product.id||product.visible!==false||
   !Array.isArray(product.variants))return null;
 const found=product.variants.filter(v=>v.id===variantId&&v.is_enabled===true&&
  v.is_available!==false&&Number.isSafeInteger(v.cost)&&(v.cost??0)>0);
 if(found.length!==1)return null;
 return found[0].cost as number;
}
/** Reconcile EXACTLY 12 shortlisted phone-case styles, two per call.
 * Creates at most two unpublished DO NOT PRINT supplier-cost records per style.
 * No customer listing, checkout, production, charges, or Stripe sessions.
 */
export async function POST(request:Request){
 if(!(await owner(request)))return response({error:"NOVÉA owner authentication required."},403);
 const body=await request.json().catch(()=>null),offset=body?.offset;
 if(body?.confirmed!=="make_hidden_phone_case_cost_records_only"||
   body?.expectedCount!==12||!Number.isSafeInteger(offset)||
   offset<0||offset>=PHONE_CASES.length||offset%2!==0||
   PHONE_CASES.length!==12)
  return response({error:"Explicit owner approval and a valid 12-phone-case batch are required."},400);
 try{
  const {shopId,token}=getPrintifyConfig();
  const current=await shopProducts(shopId);
  const results=[];
  let imageId:string|null=null;
  for(const item of PHONE_CASES.slice(offset,offset+2)){
   const candidates=[];
   const blueprintId=item.blueprintId;
   try{
    const list=await get<Provider[]>("/v1/catalog/blueprints/"+blueprintId+
     "/print_providers.json");
    if(!Array.isArray(list)||!list.length)
     throw new Error("No supported Printify print providers for this product.");
    const providers=list.filter(p=>Number.isSafeInteger(p.id)&&p.id>0&&p.id!==99);
    // Up to 12 providers inspected per item; failures are not approvals.
    const checks=await Promise.allSettled(providers.slice(0,12).map(p=>eligible(blueprintId,p)));
    const options=checks.flatMap(c=>c.status==="fulfilled"&&c.value?[c.value]:[])
      .slice(0,2);
    if(!options.length){
     results.push({title:item.title,blueprintId,status:"HOLD",
      reason:"No fixed US-address provider with exact US delivery and print-area verification. UK/unknown providers are excluded."});
     continue;
    }
    for(const option of options){
     const providerId=option.providerId,variantId=option.sku.variantId;
     const title=PREFIX+item.title+" — "+blueprintId+"-"+providerId;
     const duplicate=current.filter(p=>p.title===title);
     if(duplicate.length>1)throw new Error("Duplicate internal records require review.");
     let product=duplicate[0],created=false;
     if(product){
      if(product.blueprint_id!==blueprintId||product.print_provider_id!==providerId||
        product.visible!==false||!product.id)
       throw new Error("Existing internal cost record does not match fixed supplier.");
     }else{
      if(!imageId)imageId=await placeholder();
      const areas=option.sku.placeholders.map(place=>({
       position:place.position,images:[{id:imageId!,x:0.5,y:0.5,scale:1,angle:0}],
       ...(place.decoration_method?{decoration_method:place.decoration_method}:{})
      }));
      const payload={
       title,visible:false,
       description:"NOVÉA INTERNAL COST-REVIEW ONLY — DO NOT PRINT OR PUBLISH. No customer artwork. $199.99 IS NOT A RETAIL PRICE.",
       blueprint_id:blueprintId,print_provider_id:providerId,
       variants:[{id:variantId,price:PLACEHOLDER_PRICE,is_enabled:true}],
       print_areas:[{variant_ids:[variantId],placeholders:areas}]
      };
      const write=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products.json",{
       method:"POST",headers:{Authorization:"Bearer "+token,
        "Content-Type":"application/json","User-Agent":"NOVEA-Phone-Cost-Review-DoNotPrint"},
       cache:"no-store",body:JSON.stringify(payload),signal:AbortSignal.timeout(25000)
      });
      if(!write.ok)throw new Error("Printify rejected hidden internal record for provider "+
        providerId+" (HTTP "+write.status+").");
      product=await write.json() as Product;
      if(!product.id||product.visible!==false||product.blueprint_id!==blueprintId||
        product.print_provider_id!==providerId)
       throw new Error("Created record does not match the hidden supplier configuration.");
      current.push(product);created=true;
     }
     let cost=await createdCost(product,variantId);
     if(cost===null&&product.id){
      const fresh=await get<Product>("/v1/shops/"+shopId+"/products/"+
        encodeURIComponent(product.id)+".json");
      cost=await createdCost(fresh,variantId);
     }
     const suggestion=cost!==null?cheapest99(cost,option.sku.shippingCents):null;
     candidates.push({
      status:cost===null?"HOLD — supplier cost not available":created?"CREATED_HIDDEN":"EXISTING_HIDDEN",
      providerId,provider:option.providerName,providerCountry:"US",variantId,
      option:option.sku.option,printAreas:option.sku.placeholders.map(p=>({
       position:p.position,width:p.width,height:p.height})),
      shippingMethod:option.sku.shippingMethod,shippingCents:option.sku.shippingCents,
      productionCostCents:cost,proposedRetailCents:suggestion?.retail??null,
      modeledContributionCents:suggestion?.margin??null,
      requiresFactoryOriginConfirmation:true
     });
    }
    results.push({title:item.title,blueprintId,
     status:candidates.some(x=>x.proposedRetailCents!==null)?
      "COSTS_FOUND_NOT_FOR_SALE":"HOLD",candidates,
     noCustomerCheckout:true,noProduction:true});
   }catch(error){
    results.push({title:item.title,blueprintId,status:"HOLD",candidates,
     reason:error instanceof Error?error.message.slice(0,180):
       "U.S. supplier cost preparation failed."});
   }
  }
  return response({results,offset,processed:results.length,total:PHONE_CASES.length,
   nextOffset:offset+results.length<PHONE_CASES.length?offset+results.length:null,
   hiddenInternalRecordsOnly:true,customerListingsEnabled:false,pricesApproved:false,
   purchaseCreated:false,productionAuthorized:false,
   note:"Provider US address and US shipping are verified for listed candidates, but do not independently certify factory origin. No UK-address providers selected. Hidden red-X DO NOT PRINT cost templates only."});
 }catch(error){
  return response({error:error instanceof Error?error.message.slice(0,180):
   "Supplier inventory unavailable. No checkout changes made."},503);
 }
}
