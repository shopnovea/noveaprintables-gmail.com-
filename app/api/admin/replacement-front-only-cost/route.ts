import "server-only";
import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig} from "../../../../lib/printify";
import {TEMPLATE_IMAGE_NAME,internalTemplateImageBase64} from "../../../../lib/printify-template-artwork";
import {PENDING_MERCH_PRICE_REVIEW} from "../../../../lib/pending-merch-price-review";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const PRIVATE_PREFIX="NOVÉA INTERNAL REPLACEMENT FRONT ONLY DO NOT PRINT — ";
const PLACEHOLDER_RETAIL=19999;
const candidates={
 "long-sleeve":{index:0,title:"Youth Long Sleeve Competitor Tee",
   blueprintId:1141,providerId:217,variantId:87633,
   printPosition:"front",method:"dtf",width:2228,height:2733},
 "performance":{index:3,title:"Youth Competitor Tee",
   blueprintId:1142,providerId:217,variantId:87747,
   printPosition:"front",method:"dtf",width:2228,height:2733},
 // Gildan DryBlend 8800B: fixed SwiftPOD U.S. provider, original
 // owner-inspected variant 120770. Only left chest is considered;
 // optional catalog neck/back artwork slots are NEVER printed.
 // The actual live left-chest method and dimensions must be read from
 // Printify and rechecked in the saved HIDDEN DO NOT PRINT cost record.
 "polo-left-chest":{index:2,title:"DryBlend® Youth Jersey Polo",
   blueprintId:1947,providerId:39,variantId:120770,
   printPosition:"left_chest",method:"dtf",width:0,height:0},
 // Budget candidates selected from the latest owner-only U.S. shipping
 // and front-only catalog report. Public "starting at" amounts are NOT
 // used as shop manufacturing costs or retail approvals.
 "budget-cotton":{index:3,title:"Kids Heavy Cotton™ Tee",
   blueprintId:157,providerId:61,variantId:38526,
   printPosition:"front",method:"dtg",width:2228,height:2733},
 "budget-easy-cotton":{index:3,title:"Youth Easy Cotton Tee",
   blueprintId:3125,providerId:74,variantId:179114,
   printPosition:"front_dtg",method:"dtg",width:3000,height:3600},
 "budget-raglan":{index:4,title:"Unisex CVC Three-Quarter Sleeve Tee",
   blueprintId:5949,providerId:74,variantId:261570,
   printPosition:"front_dtg",method:"dtg",width:3528,height:4536},
 "budget-raglan-tri-blend":{index:4,title:"Unisex Tri-Blend 3\\4 Raglan Tee",
   blueprintId:147,providerId:29,variantId:38037,
   printPosition:"front",method:"dtg",width:3319,height:3761}
} as const;

type Provider={id?:number;title?:string;country?:string;location?:{country?:string}};
type Blueprint={id?:number;title?:string};
type Area={position?:string;decoration_method?:string;width?:number;height?:number};
type Variant={id?:number;title?:string;is_available?:boolean;placeholders?:Area[]};
type Variants=Variant[]|{variants?:Variant[]};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{
 shippingType?:string;variantId?:number;country?:{code?:string};
 shippingCost?:{firstItem?:{amount?:number;currency?:string}};
}}>} ;
type Product={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;
 variants?:Array<{id?:number;is_enabled?:boolean;is_available?:boolean;
   price?:number;cost?:number}>;
 print_areas?:Array<{variant_ids?:number[];placeholders?:Array<{
   position?:string;decoration_method?:string;images?:Array<{id?:string}>
 }>}>};
type ProductList={data?:Product[];last_page?:number};

function json(body:object,status=200){
 return NextResponse.json(body,{status,headers});
}
async function isOwner(request:Request){
 const bearer=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 if(!url||!anon||!email||!bearer)return false;
 const db=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await db.auth.getUser(bearer);
 return !error&&!!user?.email_confirmed_at&&
   user.email?.trim().toLowerCase()===email;
}
async function supplier<T>(url:string,token:string){
 if(!/^https:\/\/api\.printify\.com\/v[12]\/(catalog\/|shops\/[0-9]+\/products)/.test(url))
   throw Error("Restricted supplier endpoint.");
 const r=await fetch(url,{headers:{Authorization:"Bearer "+token,
   Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(13000)});
 if(!r.ok)throw Error("Printify supplier HTTP "+r.status);
 return await r.json() as T;
}
async function templateId(token:string){
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const r=await fetch("https://api.printify.com/v1/uploads.json?page="+
     page+"&limit=50",{headers:{Authorization:"Bearer "+token,
       Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(12000)});
   if(!r.ok)throw Error("No secure access to private sample artwork.");
   const data=await r.json() as {last_page?:number;data?:Array<{
     id?:string;file_name?:string;mime_type?:string;width?:number;height?:number
   }>};
   if(!Array.isArray(data.data)||!Number.isSafeInteger(data.last_page))
     throw Error("Private sample inventory incomplete.");
   const match=data.data.find(x=>x.file_name===TEMPLATE_IMAGE_NAME&&
     x.mime_type==="image/png"&&x.width===1536&&x.height===1536&&
     typeof x.id==="string"&&x.id.length>8);
   if(match?.id)return match.id;
   if(page>=data.last_page!)break;
 }
 const r=await fetch("https://api.printify.com/v1/uploads/images.json",{
   method:"POST",headers:{Authorization:"Bearer "+token,
     Accept:"application/json","Content-Type":"application/json"},
   body:JSON.stringify({file_name:TEMPLATE_IMAGE_NAME,
     contents:internalTemplateImageBase64()}),
   cache:"no-store",signal:AbortSignal.timeout(23000)});
 if(!r.ok)throw Error("Private sample upload unavailable.");
 const p=await r.json() as {id?:string;file_name?:string;
   mime_type?:string;width?:number;height?:number};
 if(!p.id||p.file_name!==TEMPLATE_IMAGE_NAME||p.mime_type!=="image/png"||
   p.width!==1536||p.height!==1536)
   throw Error("Unverified sample artwork upload.");
 return p.id;
}
async function inventory(token:string,shopId:string){
 const products:Product[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const rows=await supplier<ProductList>("https://api.printify.com/v1/shops/"+
     shopId+"/products.json?page="+page+"&limit=50",token);
   if(!Array.isArray(rows.data)||!Number.isSafeInteger(rows.last_page)||
     rows.last_page!<1)throw Error("Incomplete private supplier inventory.");
   products.push(...rows.data);
   if(page>=rows.last_page!)return products;
 }
 throw Error("Private product inventory exceeds review limit.");
}
function minimumRetail(cost:number,shipping:number){
 const surcharge=Date.now()>=Date.UTC(2026,9,15)&&
   Date.now()<Date.UTC(2027,0,18)?40:0;
 for(let dollars=1;dollars<=200;dollars++){
   const price=dollars*100-1;
   const fee=Math.ceil(price*.029)+30;
   const contribution=price-cost-shipping-surcharge-fee;
   if(contribution>=500)return {retailCents:price,contributionCents:contribution,
     cardFeeCents:fee,seasonalShippingAllowanceCents:surcharge};
 }
 return null;
}
function layout(full:Product,variantId:number,position:string,method:string,
 imageId:string){
 const groups=(full.print_areas??[]).filter(g=>g.variant_ids?.includes(variantId));
 if(groups.length!==1)return "Saved print-area groups are ambiguous.";
 const placeholders=groups[0].placeholders;
 if(!Array.isArray(placeholders)||!placeholders.length)
   return "Supplier returned no print placeholders.";
 const fronts=placeholders.filter(p=>p.position===position&&
   p.decoration_method===method&&p.images?.length===1&&
   p.images[0]?.id===imageId);
 if(fronts.length!==1)return "Verified front-only sample is missing or modified.";
 if(placeholders.some(p=>p!==fronts[0]&&(!Array.isArray(p.images)||
   p.images.length>0)))
   return "Printify added another printed area (including a possible neck print).";
 return null;
}

export async function POST(request:Request){
 if(!(await isOwner(request)))return json({error:"Verified NOVÉA owner sign-in required."},403);
 // Owner retired this product. No new hidden Printify templates or quotes.
 const retiredInput=await request.clone().json().catch(()=>null);
 if(retiredInput?.slot==="polo-left-chest")
   return json({error:"Youth polo removed from NOVÉA."},410);
 const input=await request.json().catch(()=>null);
 if(input?.confirmed!=="prepare_private_front_only_replacement_quote_no_purchase"||
   !Object.prototype.hasOwnProperty.call(candidates,input?.slot))
   return json({error:"Explicit owner approval and selected replacement required."},400);
 const slot=input.slot as keyof typeof candidates;
 const c=candidates[slot];
 const existingOriginal=PENDING_MERCH_PRICE_REVIEW[c.index];
 if(!existingOriginal||
   c.index===0&&existingOriginal.title!=="Youth Jersey Long Sleeve Tee"||
   c.index===3&&existingOriginal.title!=="Youth DryBlend T-Shirt"||
   c.index===2&&existingOriginal.title!=="DryBlend Youth Jersey Polo"||
   c.index===4&&existingOriginal.title!=="Unisex Three-Quarter Sleeve Raglan Shirt")
   return json({error:"Original held garment identity changed. Recovery stopped."},409);
 try{
   const {token,shopId}=getPrintifyConfig();
   const id=String(shopId);
   const base="/catalog/blueprints/"+c.blueprintId+
     "/print_providers/"+c.providerId;
   const [blueprint,provider,raw,methods]=await Promise.all([
     supplier<Blueprint>("https://api.printify.com/v1/catalog/blueprints/"+
       c.blueprintId+".json",token),
     supplier<Provider>("https://api.printify.com/v1/catalog/print_providers/"+
       c.providerId+".json",token),
     supplier<Variants>("https://api.printify.com/v1"+base+"/variants.json",token),
     supplier<Methods>("https://api.printify.com/v2"+base+"/shipping.json",token)
   ]);
   const isPolo=slot==="polo-left-chest";
   if(blueprint.id!==c.blueprintId||
     (isPolo?
       !/dryblend/i.test(blueprint.title??"")||
       !/youth/i.test(blueprint.title??"")||
       !/polo/i.test(blueprint.title??"")
       :blueprint.title!==c.title)||
     provider.id!==c.providerId||
     (provider.location?.country??provider.country)!=="US")
     throw Error("Product identity or fixed U.S. print provider no longer matches.");
   const variants=Array.isArray(raw)?raw:raw.variants??[];
   const cat=variants.find(v=>v.id===c.variantId&&v.is_available!==false);
   if(!cat)throw Error("Selected replacement size/color is unavailable.");
   // A polo provider can OFFER an OPTIONAL neck label without printing
   // it. Do not reject that catalog feature alone. The saved private
   // print areas below MUST have one painted left chest, no neck art.
   if(!isPolo&&(cat.placeholders??[])
      .some(p=>/neck|label/i.test(p.position??"")))
     throw Error("This supplier exposes unwanted neck/label printing.");
   const area=cat.placeholders?.find(p=>
     (isPolo?
       /^(left_chest|front_left_chest)$/i.test(p.position??"")&&
       ["dtf","dtg"].includes(p.decoration_method??"")&&
       Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
       (p.width??0)>=100&&(p.height??0)>=100:
       p.position===c.printPosition&&p.decoration_method===c.method&&
       p.width===c.width&&p.height===c.height));
   if(!area)throw Error(isPolo?
     "No verified supplier left-chest printing for this exact youth polo size/color.":
     "Fixed front artwork dimensions or method changed.");
   const printedPosition=isPolo?area.position!:c.printPosition;
   const printedMethod=isPolo?area.decoration_method!:c.method;
   const methodsAvailable=new Set((methods.data??[]).map(m=>m.attributes?.name));
   let shippingCents:number|null=null;
   let shippingMethod:"economy"|"standard"|null=null;
   for(const method of ["economy","standard"] as const){
     if(!methodsAvailable.has(method))continue;
     try{
       const rates=await supplier<Rates>(
         "https://api.printify.com/v2"+base+"/shipping/"+method+".json",token);
       const amounts=(rates.data??[]).flatMap(r=>{
         const a=r.attributes,s=a?.shippingCost?.firstItem;
         return a?.shippingType===method&&a.variantId===c.variantId&&
           a.country?.code==="US"&&s?.currency==="USD"&&
           Number.isSafeInteger(s.amount)&&(s.amount??-1)>=0?[s.amount!]:[];
       });
       if(amounts.length){shippingCents=Math.max(...amounts);shippingMethod=method;break;}
     }catch{/* Never guess missing shipping rates. */}
   }
   if(shippingCents===null||!shippingMethod)
     throw Error("No current exact U.S. basic shipping rate for this option.");
   // Existing hidden records from earlier garment reviews are never
   // modified. A separate identity is used for every blueprint/provider/SKU.
   const title=PRIVATE_PREFIX+c.title+" — "+c.blueprintId+"-"+c.providerId+
     "-"+c.variantId;
   const existing=(await inventory(token,id)).filter(p=>p.title===title);
   if(existing.length>1)throw Error("Duplicate private cost records; no changes allowed.");
   let record=existing[0];
   let created=false;
   const artworkId=await templateId(token);
   if(!record){
     const response=await fetch("https://api.printify.com/v1/shops/"+
       id+"/products.json",{
       method:"POST",headers:{Authorization:"Bearer "+token,
         Accept:"application/json","Content-Type":"application/json"},
       cache:"no-store",signal:AbortSignal.timeout(25000),
       body:JSON.stringify({
         title,visible:false,
         description:"NOVÉA INTERNAL PRIVATE COST AUDIT. DO NOT PRINT. "+
           "DO NOT PUBLISH. Not for customer use or checkout. "+
           "Private $199.99 placeholder is not the retail price.",
         blueprint_id:c.blueprintId,print_provider_id:c.providerId,
         variants:[{id:c.variantId,price:PLACEHOLDER_RETAIL,is_enabled:true}],
         print_areas:[{variant_ids:[c.variantId],placeholders:[{
           position:printedPosition,decoration_method:printedMethod,
           images:[{id:artworkId,x:0.5,y:0.5,scale:1,angle:0}]
         }]}]
       })
     });
     if(!response.ok)throw Error(
       "Printify rejected hidden one-sided supplier quote (HTTP "+
       response.status+").");
     record=await response.json() as Product;
     created=true;
   }
   if(!record.id||!/^[a-zA-Z0-9_-]+$/.test(record.id))
     throw Error("Invalid supplier private cost record identity.");
   const full=await supplier<Product>("https://api.printify.com/v1/shops/"+
     id+"/products/"+record.id+".json",token);
   if(full.id!==record.id||full.title!==title||full.visible!==false||
     full.blueprint_id!==c.blueprintId||full.print_provider_id!==c.providerId)
     throw Error("Supplier changed private quote identity.");
   const enabled=(full.variants??[]).filter(v=>v.is_enabled===true);
   if(enabled.length!==1||enabled[0]?.id!==c.variantId||
     enabled[0]?.price!==PLACEHOLDER_RETAIL)
     throw Error("Supplier added or modified enabled options/private placeholder pricing.");
   const reason=layout(full,c.variantId,printedPosition,printedMethod,artworkId);
   const cost=enabled[0].is_available!==false&&
     Number.isSafeInteger(enabled[0].cost)&&enabled[0].cost!>0&&
     !reason?enabled[0].cost!:null;
   const proposal=cost!==null?minimumRetail(cost,shippingCents):null;
   return json({
     slot,originalTitle:existingOriginal.title,replacementTitle:c.title,
     providerName:provider.title??"US supplier",providerId:c.providerId,
     blueprintId:c.blueprintId,variantId:c.variantId,
     option:cat.title??"Size/color",printPosition:printedPosition,
     decorationMethod:printedMethod,printWidth:area.width,
     printHeight:area.height,leftChestOnly:isPolo,neckArtworkPermitted:false,
     status:proposal?"EXACT_FRONT_ONLY_COST_FOUND_NOT_APPROVED":
       "HOLD_NO_VERIFIED_FRONT_ONLY_MANUFACTURING_COST",
     newPrivateRecordCreated:created,
     exactManufacturingCostCents:cost,
     observedCostNotApprovedCents:reason&&Number.isSafeInteger(enabled[0].cost)?
       enabled[0].cost:null,
     usShippingCents:shippingCents,shippingMethod,
     proposedRetailCents:proposal?.retailCents??null,
     modeledContributionCents:proposal?.contributionCents??null,
     seasonalShippingAllowanceCents:proposal?.seasonalShippingAllowanceCents??null,
     diagnostic:reason??(cost===null?"Exact shop cost missing or option unavailable.":null),
     noCheckout:true,noPublishing:true,noOrders:true,noManufacturing:true,
     noPayments:true,retailApproved:false,originalNeckRecordsUnchanged:true,
     note:isPolo?
       "Gildan 8800B youth polo fixed U.S. SwiftPOD supplier. ONLY left-chest custom printing. Catalog neck-label capability is NOT used: the hidden supplier record carries ZERO neck artwork and one chest design. Exact shop cost and U.S. shipping verified for a retail PROPOSAL only; not released for sale.":
       "New replacement garment style, NOT original. Private exact-cost proposal only. Customer artwork, final retail, refunds and fulfillment must pass independent checks."
   });
 }catch(e){
   return json({
     slot,originalTitle:existingOriginal.title,replacementTitle:c.title,
     status:"HOLD_REPLACEMENT_PRIVATE_COST_UNVERIFIED",
     error:e instanceof Error?e.message.slice(0,230):"Supplier rejected private one-sided quote.",
     exactManufacturingCostCents:null,proposedRetailCents:null,
     noCheckout:true,noPublishing:true,noOrders:true,noManufacturing:true,
     noPayments:true,retailApproved:false,originalNeckRecordsUnchanged:true
   },409);
 }
}
