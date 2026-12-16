import "server-only";
import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig} from "../../../../lib/printify";
import {TEMPLATE_IMAGE_NAME,internalTemplateImageBase64} from "../../../../lib/printify-template-artwork";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const json=(x:object,status=200)=>NextResponse.json(x,{status,headers});
// Exact provider/SKU matches from read-only supplier audits.
// Fixed owner-reviewed samples only, never expanded using user input.
const samples=[
 {title:"Sublimation Socks",bp:376,provider:1,sku:45132,
  positions:["front_left_leg","front_right_leg","back_left_leg","back_right_leg"]},
 {title:"Classic Dad Cap",bp:1447,provider:410,sku:105372,
  positions:["front_dtf"]},
 {title:"Accessory Pouch w T-bottom",bp:357,provider:10,sku:44526,
  positions:["front"]},
 {title:"Custom Pin Buttons",bp:430,provider:1,sku:62070,
  positions:["front"]},
 {title:"Cushioned Crew Socks",bp:574,provider:64,sku:71924,
  positions:["left_leg","right_leg"]},
 {title:"Poker Playing Cards",bp:675,provider:59,sku:72763,
  positions:["front"]},
 {title:"Kitchen Apron",bp:10697,provider:80,sku:397068,
  positions:["front"]},
 {title:"Full-Length Apron",bp:5541,provider:217,sku:250676,
  positions:["front_dtf"]},
 {title:"Waist Apron with Pockets",bp:7390,provider:217,sku:316169,
  positions:["front_pocket_dtf"]},
 {title:"Tablet Folio Case",bp:1598,provider:23,sku:111492,
  positions:["front"]},
 // Ten additional customer-selected apron colors. Private cost-only records;
 // NEVER publish, charge, submit a Printify order or initiate manufacture.
 {title:"Full-Length Apron",bp:5541,provider:217,sku:250677,
  positions:["front_dtf"]},
 {title:"Full-Length Apron",bp:5541,provider:217,sku:250678,
  positions:["front_dtf"]},
 {title:"Full-Length Apron",bp:5541,provider:217,sku:250679,
  positions:["front_dtf"]},
 {title:"Full-Length Apron",bp:5541,provider:217,sku:250680,
  positions:["front_dtf"]},
 {title:"Full-Length Apron",bp:5541,provider:217,sku:250681,
  positions:["front_dtf"]},
 {title:"Full-Length Apron",bp:5541,provider:217,sku:250682,
  positions:["front_dtf"]},
 {title:"Waist Apron with Pockets",bp:7390,provider:217,sku:316171,
  positions:["front_pocket_dtf"]},
 {title:"Waist Apron with Pockets",bp:7390,provider:217,sku:316173,
  positions:["front_pocket_dtf"]},
 {title:"Waist Apron with Pockets",bp:7390,provider:217,sku:316174,
  positions:["front_pocket_dtf"]},
 {title:"Waist Apron with Pockets",bp:7390,provider:217,sku:316175,
  positions:["front_pocket_dtf"]},
] as const;
type Area={position?:string;width?:number;height?:number;decoration_method?:string};
type Variant={id?:number;title?:string;is_available?:boolean;placeholders?:Area[]};
type VariantList=Variant[]|{variants?:Variant[]};
type ShopProduct={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;
 variants?:Array<{id?:number;cost?:number;is_enabled?:boolean;is_available?:boolean}>;
 print_areas?:Array<{variant_ids?:number[];placeholders?:Array<{
 position?:string;decoration_method?:string;images?:Array<{id?:string}>}>}>};
type ShopList={data?:ShopProduct[];last_page?:number};
type Provider={id?:number;title?:string;country?:string;location?:{country?:string}};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
 country?:{code?:string};shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>} ;
type Uploads={data?:Array<{id?:string;file_name?:string;mime_type?:string;
 width?:number;height?:number}>;last_page?:number};

async function isOwner(request:Request){
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!token||!email||!url||!anon)return false;
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(token);
 return !error&&!!user?.email_confirmed_at&&user.email?.toLowerCase()===email;
}
async function supplier<T>(path:string,token:string):Promise<T>{
 if(!/^\/v[12]\/catalog\//.test(path)&&
    !/^\/v1\/shops\/[0-9]+\/products/.test(path)&&
    !/^\/v1\/uploads\.json/.test(path))
  throw Error("Unsupported read-only supplier API path.");
 const response=await fetch("https://api.printify.com"+path,{
  method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  cache:"no-store",signal:AbortSignal.timeout(13000)
 });
 if(!response.ok)throw Error("Printify read request HTTP "+response.status);
 return response.json() as Promise<T>;
}
async function ownerPlaceholder(token:string){
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const found=await supplier<Uploads>("/v1/uploads.json?page="+page+"&limit=50",token);
  if(!Array.isArray(found.data)||!Number.isSafeInteger(found.last_page))
   throw Error("Private sample image inventory incomplete.");
  const saved=found.data.find(x=>x.file_name===TEMPLATE_IMAGE_NAME&&
   x.mime_type==="image/png"&&x.width===1536&&x.height===1536&&
   typeof x.id==="string"&&x.id.length>8);
  if(saved?.id)return saved.id;
  if(page>=found.last_page!)break;
 }
 const response=await fetch("https://api.printify.com/v1/uploads/images.json",{
  method:"POST",headers:{Authorization:"Bearer "+token,
   Accept:"application/json","Content-Type":"application/json"},
  body:JSON.stringify({file_name:TEMPLATE_IMAGE_NAME,
    contents:internalTemplateImageBase64()}),
  cache:"no-store",signal:AbortSignal.timeout(25000)
 });
 if(!response.ok)throw Error("Printify declined internal sample artwork.");
 const image=await response.json() as {
  id?:string;file_name?:string;mime_type?:string;width?:number;height?:number};
 if(!image.id||image.file_name!==TEMPLATE_IMAGE_NAME||
   image.mime_type!=="image/png"||image.width!==1536||image.height!==1536)
  throw Error("Internal sample image not verified.");
 return image.id;
}
function retailProposal(cost:number,shipping:number){
 const holiday=Date.now()>=Date.UTC(2026,9,15)&&
   Date.now()<Date.UTC(2027,0,18)?40:0;
 for(let n=1;n<=200;n++){
  const retail=n*100-1,fee=Math.ceil(retail*.029)+30;
  if(retail-cost-shipping-fee-holiday>=500)
   return {price:retail,contribution:retail-cost-shipping-fee-holiday};
 }
 return null;
}
/** Internal fixed-scope preparation; never takes payments or submits orders. */
async function prepareSingle(index:number){
 const item=samples[index];
 try{
  const {token,shopId}=getPrintifyConfig();
  const base="/catalog/blueprints/"+item.bp+"/print_providers/"+item.provider;
  const [provider,raw,methods]=await Promise.all([
   supplier<Provider>("/v1/catalog/print_providers/"+item.provider+".json",token),
   supplier<VariantList>("/v1"+base+"/variants.json",token),
   supplier<Methods>("/v2"+base+"/shipping.json",token)
  ]);
  if(provider.id!==item.provider||
     (provider.location?.country??provider.country)!=="US")
   throw Error("Fixed provider's US address not verified.");
  const variants=Array.isArray(raw)?raw:raw.variants??[];
  const matches=variants.filter(v=>v.id===item.sku&&v.is_available!==false);
  if(matches.length!==1)throw Error("Exact provider SKU unavailable.");
  const areas=(matches[0].placeholders??[]).filter(a=>
    a.position&&item.positions.some(p=>p===a.position)&&
    a.decoration_method!=="embroidery"&&a.decoration_method&&
    Number.isSafeInteger(a.width)&&Number.isSafeInteger(a.height)&&
    (a.width??0)>=100&&(a.height??0)>=100);
  if(areas.length!==item.positions.length||
    new Set(areas.map(x=>x.position)).size!==item.positions.length)
   throw Error("Required print positions do not match.");
  let shipping:{method:string;cents:number}|null=null;
  const allowed=new Set((methods.data??[]).map(x=>x.attributes?.name));
  for(const method of ["economy","standard"] as const){
   if(!allowed.has(method))continue;
   const rates=await supplier<Rates>("/v2"+base+"/shipping/"+method+".json",token);
   const found=(rates.data??[]).flatMap(x=>{
    const a=x.attributes,c=a?.shippingCost?.firstItem;
    return a?.shippingType===method&&a.variantId===item.sku&&
      a.country?.code==="US"&&c?.currency==="USD"&&
      Number.isSafeInteger(c.amount)&&(c.amount??-1)>=0?[c.amount!]:[];
   });
   if(found.length){shipping={method,cents:Math.max(...found)};break;}
  }
  if(!shipping)throw Error("No exact basic US shipping quote.");
  // Preserve legacy name so existing hidden price records remain reusable.
  const prefix=index>=10?"NOVÉA PRIVATE APRON COLOR COST DO NOT PRINT — ":
   "NOVÉA PRIVATE EIGHT COST DO NOT PRINT — ";
  const title=prefix+item.title+" — "+item.bp+"-"+item.provider+
   (index>=10?" — SKU "+item.sku:"");
  const existing:ShopProduct[]=[];
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const batch=await supplier<ShopList>(
     "/v1/shops/"+shopId+"/products.json?page="+page+"&limit=50",token);
   if(!Array.isArray(batch.data)||!Number.isSafeInteger(batch.last_page)||
     batch.last_page!<1)throw Error("Printify shop inventory incomplete.");
   existing.push(...batch.data.filter(x=>x.title===title));
   if(page>=batch.last_page!)break;
   if(page===MAX_PRINTIFY_PAGES)throw Error("Too many supplier products to audit.");
  }
  if(existing.length>1)throw Error("Conflicting private cost records.");
  let record=existing[0],created=false;
  if(record){
   const enabled=record.variants?.filter(v=>v.is_enabled===true)??[];
   if(!record.id||record.visible!==false||
     record.blueprint_id!==item.bp||record.print_provider_id!==item.provider||
     enabled.length!==1||enabled[0].id!==item.sku)
    throw Error("Existing private supplier record changed.");
  }else{
   const artworkId=await ownerPlaceholder(token);
   const requestBody={
    title,visible:false,
    description:"NOVÉA PRIVATE COST REVIEW — DO NOT PRINT, DO NOT PUBLISH. "+
      "$199.99 is an internal placeholder, not an approved selling price.",
    blueprint_id:item.bp,print_provider_id:item.provider,
    variants:[{id:item.sku,price:19999,is_enabled:true}],
    print_areas:[{variant_ids:[item.sku],placeholders:areas.map(a=>({
      position:a.position!,decoration_method:a.decoration_method!,
      images:[{id:artworkId,x:0.5,y:0.5,scale:1,angle:0}]
    }))}]
   };
   const response=await fetch("https://api.printify.com/v1/shops/"+
     shopId+"/products.json",{
     method:"POST",headers:{Authorization:"Bearer "+token,
       "Content-Type":"application/json",Accept:"application/json"},
     body:JSON.stringify(requestBody),cache:"no-store",
     signal:AbortSignal.timeout(26000)
   });
   if(!response.ok)throw Error("Printify refused hidden cost template (HTTP "+response.status+").");
   record=await response.json() as ShopProduct;
   created=true;
  }
  if(!record.id||!/^[a-zA-Z0-9_-]+$/.test(record.id))
   throw Error("Supplier record ID missing.");
  const verified=await supplier<ShopProduct>(
    "/v1/shops/"+shopId+"/products/"+record.id+".json",token);
  if(verified.id!==record.id||verified.title!==title||
    verified.visible!==false||verified.blueprint_id!==item.bp||
    verified.print_provider_id!==item.provider)
   throw Error("Hidden supplier record failed identity verification.");
  const full=verified.variants?.filter(v=>v.id===item.sku&&
   v.is_enabled===true&&v.is_available!==false&&
   Number.isSafeInteger(v.cost)&&(v.cost??0)>0)??[];
  const groups=(verified.print_areas??[]).filter(g=>
    g.variant_ids?.includes(item.sku));
  const parts=groups.length===1?groups[0].placeholders??[]:[];
  const methodsExpected=new Map(areas.map(a=>[a.position,a.decoration_method]));
  // Printify appends an empty "all" template location on these catalog
  // styles. It has NO images and therefore adds no printing cost. Reject any
  // other additional printed areas or missing required supplier positions.
  const printed=parts.filter(p=>p.images?.length);
  const blankAll=parts.filter(p=>p.position==="all"&&
    Array.isArray(p.images)&&p.images.length===0&&
    areas.some(a=>a.decoration_method===p.decoration_method));
  const layoutValid=printed.length===item.positions.length&&
    blankAll.length<=1&&parts.length===printed.length+blankAll.length&&
    printed.every(p=>!!p.position&&methodsExpected.has(p.position)&&
      p.decoration_method===methodsExpected.get(p.position)&&
      p.images?.length===1&&!!p.images[0]?.id)&&
    new Set(printed.map(p=>p.position)).size===item.positions.length;
  const cost=full.length===1&&layoutValid?full[0].cost!:null;
  const proposed=cost!==null?retailProposal(cost,shipping.cents):null;
  return json({title:item.title,index,variantId:item.sku,
   option:matches[0].title??"Supplier sample",providerId:item.provider,
   status:proposed?"PRICE_PROPOSAL_READY_NOT_APPROVED":
     "HOLD_PRINT_LAYOUT_OR_SHOP_COST",
   createdPrivateTemplate:created,hiddenVerified:verified.visible===false,
   printPositions:areas.map(a=>a.position),
   exactManufacturingCostCents:cost,shippingMethod:shipping.method,
   usShippingCents:shipping.cents,proposedRetailCents:proposed?.price??null,
   modeledContributionCents:proposed?.contribution??null,
   internalDiagnostic:{
    catalogAreaCount:areas.length,savedAreaCount:parts.length,
    savedGroupCount:groups.length,savedPositions:parts.map(p=>({
     position:p.position??null,method:p.decoration_method??null,
     imageCount:p.images?.length??null,
    })),
    savedCostCents:verified.variants?.find(v=>v.id===item.sku)?.cost??null,
    savedEnabled:verified.variants?.find(v=>v.id===item.sku)?.is_enabled??null,
    savedAvailable:verified.variants?.find(v=>v.id===item.sku)?.is_available??null,
    layoutValid,validCostCount:full.length
   },
   checkoutEnabled:false,retailApproved:false,
   noPayments:true,noManufacturing:true,noOrders:true,noPublishing:true,
   note:"These are private owner-only cost quotations. Not live retail pricing."});
 }catch(error){
  return json({title:item.title,index,
   status:"HOLD_PRIVATE_COST_PREPARATION_FAILED",
   error:error instanceof Error?error.message.slice(0,160):
     "Supplier record preparation unavailable.",
   checkoutEnabled:false,noPayments:true,noManufacturing:true,
   noOrders:true,noPublishing:true},409);
 }
}

/** Existing owner-signed flow retained for NOVÉA Management. */
export async function POST(request:Request){
 if(!(await isOwner(request)))return json({error:"Owner sign-in required."},403);
 const input=await request.json().catch(()=>null);
 if(input?.confirmed!=="prepare_eight_private_unpublished_costs_only"||
   !Number.isSafeInteger(input?.index)||input.index<0||input.index>=samples.length)
  return json({error:"Explicit owner approval and an exact sample index required."},400);
 return prepareSingle(input.index);
}
