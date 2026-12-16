import "server-only";
import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {SIMPLE_PROFIT_MAKERS} from "../../../../lib/simple-profit-makers";
import {getPrintifyConfig} from "../../../../lib/printify";
import {PAPER_PRODUCT_PRICING_POLICY,proposedPaperRetail} from "../../../../lib/paper-product-pricing-policy";
import {TEMPLATE_IMAGE_NAME,internalTemplateImageBase64} from "../../../../lib/printify-template-artwork";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const reply=(value:object,status=200)=>NextResponse.json(value,{status,headers});
const paperProducts=SIMPLE_PROFIT_MAKERS.filter(p=>p.title==="Hardcover Journal"||p.title==="Spiral Notebook"||p.title==="Gloss Poster");
const templateTitle=(p:typeof paperProducts[number])=>
  "NOVÉA PRIVATE PAPER-GOODS COST DO NOT PRINT — "+p.blueprintId+"-"+p.providerId+"-"+p.variantId;
type Provider={id?:number;country?:string;location?:{country?:string}};
type Area={position?:string;width?:number;height?:number;decoration_method?:string};
type Variant={id?:number;title?:string;is_available?:boolean;is_enabled?:boolean;cost?:number;placeholders?:Area[]};
type Variants=Variant[]|{variants?:Variant[]};
type Shipping={data?:Array<{attributes?:{shippingType?:string;variantId?:number;country?:{code?:string};shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>} ;
type ShopProduct={id?:string;title?:string;visible?:boolean;blueprint_id?:number;print_provider_id?:number;variants?:Variant[];
 print_areas?:Array<{variant_ids?:number[];placeholders?:Array<{position?:string;decoration_method?:string;images?:Array<{id?:string}>}>}>};
type ShopList={data?:ShopProduct[];last_page?:number};
type UploadList={data?:Array<{id?:string;file_name?:string;mime_type?:string;width?:number;height?:number}>;last_page?:number};
async function owner(request:Request){
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 if(!token||!url||!anon||!email)return false;
 const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await client.auth.getUser(token);
 return !error&&!!user?.email_confirmed_at&&user.email?.trim().toLowerCase()===email;
}
async function read<T>(url:string,token:string):Promise<T>{
 if(!/^https:\/\/api\.printify\.com\/v[12]\/(catalog\/|shops\/[0-9]+\/products|uploads\.json)/.test(url))
   throw Error("Only selected read-only supplier resources are supported.");
 const response=await fetch(url,{headers:{Authorization:"Bearer "+token,Accept:"application/json"},
   method:"GET",cache:"no-store",signal:AbortSignal.timeout(13000)});
 if(!response.ok)throw Error("Printify GET HTTP "+response.status);
 return response.json() as Promise<T>;
}
async function inventory(shopId:string,token:string){
 const all:ShopProduct[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const rows=await read<ShopList>("https://api.printify.com/v1/shops/"+shopId+
    "/products.json?page="+page+"&limit=50",token);
  if(!Array.isArray(rows.data)||!Number.isSafeInteger(rows.last_page)||
     rows.last_page!<1||rows.last_page!>MAX_PRINTIFY_PAGES)throw Error("Incomplete supplier shop inventory.");
  all.push(...rows.data);
  if(page>=rows.last_page!)return all;
 }
 throw Error("Supplier inventory exceeds safe review limit.");
}
async function supplierState(p:typeof paperProducts[number],token:string){
 const base="https://api.printify.com";
 const bp="/catalog/blueprints/"+p.blueprintId+"/print_providers/"+p.providerId;
 const [prov,raw,methods,shipping]=await Promise.all([
  read<Provider>(base+"/v1/catalog/print_providers/"+p.providerId+".json",token),
  read<Variants>(base+"/v1"+bp+"/variants.json",token),
  read<{data?:Array<{attributes?:{name?:string}}>}>(base+"/v2"+bp+"/shipping.json",token),
  read<Shipping>(base+"/v2"+bp+"/shipping/"+p.shippingMethod+".json",token)
 ]);
 if(prov.id!==p.providerId||(prov.location?.country??prov.country)!=="US")
  throw Error("Supplier is not a verified U.S.-addressed fixed provider.");
 const variants=Array.isArray(raw)?raw:raw.variants??[];
 const matching=variants.filter(v=>v.id===p.variantId&&v.is_available!==false);
 if(matching.length!==1)throw Error("Exact journal, notebook or poster option unavailable.");
 const areas=(matching[0].placeholders??[]).filter(a=>
   a.position===p.printPosition&&
   a.width===p.printWidth&&a.height===p.printHeight&&
   typeof a.decoration_method==="string"&&
   ["digital-printing","dye-sublimation","uv"].includes(a.decoration_method));
 if(areas.length!==1)throw Error("Supplier print area/print method changed.");
 if(!(methods.data??[]).some(x=>x.attributes?.name===p.shippingMethod))
  throw Error("Selected U.S. shipping method no longer offered.");
 const amounts=(shipping.data??[]).flatMap(row=>{
  const a=row.attributes,c=a?.shippingCost?.firstItem;
  return a?.shippingType===p.shippingMethod&&
    a?.variantId===p.variantId&&a?.country?.code==="US"&&
    c?.currency==="USD"&&Number.isSafeInteger(c.amount)&&(c.amount??-1)>=0?
    [c.amount!]:[];
 });
 if(!amounts.length)throw Error("Exact U.S. shipping price unavailable.");
 const shippingCents=Math.max(...amounts);
 if(shippingCents>15000)throw Error("Supplier shipping exceeds a safe review limit.");
 return {area:areas[0],shippingCents,option:matching[0].title??p.option};
}
function validPrintedCost(full:ShopProduct,p:typeof paperProducts[number],method:string){
 if(full.blueprint_id!==p.blueprintId||full.print_provider_id!==p.providerId)return null;
 const matching=full.variants?.filter(v=>v.id===p.variantId&&
   v.is_enabled===true&&v.is_available!==false&&
   Number.isSafeInteger(v.cost)&&(v.cost??0)>0)??[];
 if(matching.length!==1)return null;
 const groups=(full.print_areas??[]).filter(g=>g.variant_ids?.includes(p.variantId));
 if(groups.length!==1)return null;
 const parts=groups[0].placeholders??[];
 const printed=parts.filter(x=>(x.images?.length??0)>0);
 const unprinted=parts.filter(x=>x!==printed[0]);
 if(printed.length!==1||printed[0].position!==p.printPosition||
   printed[0].decoration_method!==method||
   printed[0].images?.length!==1||!printed[0].images?.[0]?.id||
   unprinted.some(x=>(x.images?.length??0)!==0))return null;
 return matching[0].cost!;
}
async function matchingPrivateCosts(shopId:string,token:string,p:typeof paperProducts[number],
 items:ShopProduct[],method:string){
 const candidate=items.filter(row=>
   row.blueprint_id===p.blueprintId&&row.print_provider_id===p.providerId&&
   row.variants?.some(v=>v.id===p.variantId&&v.is_enabled===true));
 if(candidate.length>30)throw Error("Too many conflicting supplier product records.");
 const costs=new Set<number>();
 for(const row of candidate){
  if(!row.id||!/^[A-Za-z0-9_-]+$/.test(row.id))continue;
  const full=await read<ShopProduct>("https://api.printify.com/v1/shops/"+shopId+
   "/products/"+row.id+".json",token);
  const value=validPrintedCost(full,p,method);
  if(value!==null)costs.add(value);
 }
 return {cost:costs.size===1?[...costs][0]:null,
  reason:costs.size>1?"Different manufacturing costs in matching shop records.":
  costs.size===0?"No matching fully printed shop product with exact supplier cost.":null};
}
async function review(index:number,allowPrepare=false){
 const p=paperProducts[index];
 const {token,shopId}=getPrintifyConfig();
 const supplier=await supplierState(p,token);
 const records=await inventory(String(shopId),token);
 const exact=await matchingPrivateCosts(String(shopId),token,p,records,
   supplier.area.decoration_method!);
 let createdPrivateTemplate=false;
 let cost=exact.cost,reason=exact.reason;
 if(allowPrepare&&cost===null){
  const name=templateTitle(p);
  const exists=records.filter(row=>row.title===name);
  if(exists.length)throw Error("An existing private paper-goods quote needs manual review before another is created.");
  const artwork=await placeholder(token);
  const body={
   title:name,visible:false,blueprint_id:p.blueprintId,print_provider_id:p.providerId,
   description:"NOVÉA INTERNAL PAPER-GOODS COST REVIEW ONLY. DO NOT PUBLISH, PRINT OR ORDER. PRICE IS A PLACEHOLDER.",
   variants:[{id:p.variantId,price:19999,is_enabled:true}],
   print_areas:[{variant_ids:[p.variantId],placeholders:[{
    position:p.printPosition,decoration_method:supplier.area.decoration_method,
    images:[{id:artwork,x:0.5,y:0.5,scale:1,angle:0}]
   }]}]
  };
  const response=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products.json",{
   method:"POST",headers:{Authorization:"Bearer "+token,
     "Content-Type":"application/json",Accept:"application/json"},
   cache:"no-store",signal:AbortSignal.timeout(26000),body:JSON.stringify(body)});
  if(!response.ok)throw Error("Printify declined private unpublished quote (HTTP "+response.status+").");
  const saved=await response.json() as ShopProduct;
  if(!saved.id||!/^[A-Za-z0-9_-]+$/.test(saved.id))throw Error("Private quote record needs manual review.");
  const full=await read<ShopProduct>("https://api.printify.com/v1/shops/"+shopId+
    "/products/"+saved.id+".json",token);
  if(full.title!==name||full.visible!==false||full.id!==saved.id||
     full.blueprint_id!==p.blueprintId||full.print_provider_id!==p.providerId)
   throw Error("Private quote supplier identity could not be confirmed.");
  cost=validPrintedCost(full,p,supplier.area.decoration_method!);
  createdPrivateTemplate=true;
  reason=cost===null?"Supplier did not return a verifiable cost/layout for its private quote.":null;
 }
 const minimum=cost===null?null:proposedPaperRetail(cost,supplier.shippingCents,
   PAPER_PRODUCT_PRICING_POLICY.comparisonFloorCents);
 const recommended=cost===null?null:proposedPaperRetail(cost,supplier.shippingCents);
 return {
  index,title:p.title,variantId:p.variantId,option:supplier.option,
  blueprintId:p.blueprintId,providerId:p.providerId,
  basicUsShippingMethod:p.shippingMethod,basicUsShippingCents:supplier.shippingCents,
  productionCostCents:cost,minimumRetail:minimum,recommendedRetail:recommended,
  priceBasis:PAPER_PRODUCT_PRICING_POLICY.printifyPlan,
  premiumDiscountApplied:PAPER_PRODUCT_PRICING_POLICY.premiumDiscountApplied,
  basicUSShippingIncluded:PAPER_PRODUCT_PRICING_POLICY.includeBasicUSShipping,
  targetContributionCents:PAPER_PRODUCT_PRICING_POLICY.contributionTargetCents,
  status:recommended?"PRICE_PROPOSAL_READY_NOT_APPROVED":
    "HOLD_EXACT_SHOP_COST_OR_LAYOUT_MISSING",
  holdReason:recommended?null:reason??"Retail could not be validated.",
  createdPrivateTemplate,checkoutEnabled:false,retailApproved:false,
  noPayments:true,noOrders:true,noManufacturing:true,noPublishing:true,
  note:"Regular (non-Premium) Printify shop-product cost only. Never use Premium discount or catalog starting-at cost. Shipping included; each exact SKU must target >= $8 modeled contribution. Owner-only quote, not a retail release. Excludes refunds, advertising, income taxes and other expenses."
 };
}
async function placeholder(token:string){
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const files=await read<UploadList>("https://api.printify.com/v1/uploads.json?page="+page+"&limit=50",token);
  if(!Array.isArray(files.data)||!Number.isSafeInteger(files.last_page))
   throw Error("Private supplier image inventory unavailable.");
  const found=files.data.find(f=>f.file_name===TEMPLATE_IMAGE_NAME&&
    f.mime_type==="image/png"&&f.width===1536&&f.height===1536&&
    typeof f.id==="string"&&f.id.length>8);
  if(found?.id)return found.id;
  if(page>=files.last_page!)break;
 }
 const {token:apiToken}=getPrintifyConfig();
 const response=await fetch("https://api.printify.com/v1/uploads/images.json",{
  method:"POST",headers:{Authorization:"Bearer "+apiToken,
   Accept:"application/json","Content-Type":"application/json"},
  body:JSON.stringify({file_name:TEMPLATE_IMAGE_NAME,contents:internalTemplateImageBase64()}),
  cache:"no-store",signal:AbortSignal.timeout(25000)
 });
 if(!response.ok)throw Error("Private supplier placeholder could not be prepared.");
 const image=await response.json() as {id?:string;file_name?:string};
 if(!image.id||image.file_name!==TEMPLATE_IMAGE_NAME)
  throw Error("Private sample image could not be verified.");
 return image.id;
}
function checkedIndex(value:unknown){
 return typeof value==="number"&&Number.isSafeInteger(value)&&value>=0&&value<paperProducts.length;
}
export async function GET(request:Request){
 if(!(await owner(request)))return reply({error:"NOVÉA owner login required."},403);
 const raw=new URL(request.url).searchParams.get("index")??"";
 const index=Number(raw);
 if(!/^(0|[1-9]\d?)$/.test(raw)||!checkedIndex(index))
  return reply({error:"Choose a valid private journal/notebook/poster review index."},400);
 try{return reply(await review(index));}
 catch(error){return reply({index,title:paperProducts[index].title,
  status:"HOLD_AUDIT_UNAVAILABLE",error:error instanceof Error?error.message.slice(0,190):
   "Private supplier cost review unavailable.",checkoutEnabled:false},503);}
}
export async function POST(request:Request){
 if(!(await owner(request)))return reply({error:"NOVÉA owner login required."},403);
 const input=await request.json().catch(()=>null);
 if(input?.confirmed!=="owner_prepare_unpublished_paper_goods_cost_only"||
    !checkedIndex(input?.index))
  return reply({error:"Explicit owner approval and a single paper-goods index required."},400);
 try{return reply(await review(input.index,true));}
 catch(error){return reply({index:input.index,title:paperProducts[input.index].title,
  status:"HOLD_UNPUBLISHED_QUOTE_FAILED",
  error:error instanceof Error?error.message.slice(0,190):
   "Private quote preparation unavailable.",checkoutEnabled:false,
   noPayments:true,noOrders:true,noManufacturing:true},409);}
}
