import "server-only";
import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig} from "../../../../lib/printify";
import {KEEPSAKE_PRODUCTS} from "../../../../lib/keepsake-config";
import {TEMPLATE_IMAGE_NAME} from "../../../../lib/printify-template-artwork";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const reply=(value:object,status=200)=>NextResponse.json(value,{status,headers});
const PRIVATE_PREFIX="NOVÉA INTERNAL REPLACEMENT FRONT ONLY DO NOT PRINT — ";
const candidates={
 "long-sleeve":{title:"Youth Long Sleeve Competitor Tee",category:"Baby & Kids",
   blueprintId:1141,providerId:217,variantId:87633,
   position:"front",method:"dtf",width:2228,height:2733,
   expectedManufacturingCents:1818,expectedShippingCents:449,
   proposedRetailCents:2999},
 "performance":{title:"Youth Competitor Tee",category:"Baby & Kids",
   blueprintId:1142,providerId:217,variantId:87747,
   position:"front",method:"dtf",width:2228,height:2733,
   expectedManufacturingCents:1637,expectedShippingCents:449,
   proposedRetailCents:2799}
} as const;
type Supplier={id?:number;country?:string;location?:{country?:string}};
type Blueprint={id?:number;title?:string};
type Area={position?:string;decoration_method?:string;width?:number;height?:number};
type Variant={id?:number;title?:string;is_available?:boolean;placeholders?:Area[]};
type Variants=Variant[]|{variants?:Variant[]};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{
 shippingType?:string;variantId?:number;country?:{code?:string};
 shippingCost?:{firstItem?:{amount?:number;currency?:string}};
}}>} ;
type ShopProduct={id?:string;title?:string;visible?:boolean;
 blueprint_id?:number;print_provider_id?:number;
 variants?:Array<{id?:number;is_enabled?:boolean;is_available?:boolean;
  price?:number;cost?:number}>;
 print_areas?:Array<{variant_ids?:number[];placeholders?:Array<{
  position?:string;decoration_method?:string;images?:Array<{id?:string}>
 }>}>};
type ProductList={data?:ShopProduct[];last_page?:number};
async function read<T>(url:string,token:string):Promise<T>{
 if(!/^https:\/\/api\.printify\.com\/v[12]\/(catalog\/|shops\/[0-9]+\/products)/.test(url))
  throw Error("Unapproved supplier endpoint.");
 const response=await fetch(url,{headers:{Authorization:"Bearer "+token,
   Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(12500)});
 if(!response.ok)throw Error("Printify supplier HTTP "+response.status);
 return await response.json() as T;
}
async function allProducts(token:string,shopId:string){
 const rows:ShopProduct[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const result=await read<ProductList>("https://api.printify.com/v1/shops/"+
   shopId+"/products.json?page="+page+"&limit=50",token);
  if(!Array.isArray(result.data)||!Number.isSafeInteger(result.last_page)||
    result.last_page!<1)throw Error("Shop supplier inventory incomplete.");
  rows.push(...result.data);
  if(page>=result.last_page!)return rows;
 }
 throw Error("Too many supplier products for a safe private cost approval.");
}
async function existingPrivateArtworkId(token:string){
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const response=await fetch("https://api.printify.com/v1/uploads.json?page="+
   page+"&limit=50",{headers:{Authorization:"Bearer "+token,
     Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error("Unable to confirm the private sample artwork.");
  const result=await response.json() as {last_page?:number;data?:Array<{
    id?:string;file_name?:string;mime_type?:string;width?:number;height?:number
  }>};
  if(!Array.isArray(result.data)||!Number.isSafeInteger(result.last_page))
    throw Error("Incomplete private sample inventory.");
  const found=result.data.find(i=>i.file_name===TEMPLATE_IMAGE_NAME&&
    i.mime_type==="image/png"&&i.width===1536&&i.height===1536&&
    typeof i.id==="string"&&i.id.length>8);
  if(found?.id)return found.id;
  if(page>=result.last_page!)break;
 }
 throw Error("Private exact-cost artwork was removed; no price approval.");
}
export async function POST(request:Request){
 const body=await request.json().catch(()=>null);
 if(body?.confirmed!=="approve_current_front_only_youth_replacement_draft"||
   typeof body?.slot!=="string"||
   !Object.prototype.hasOwnProperty.call(candidates,body.slot))
   return reply({error:"Explicit owner price and replacement selection required."},400);
 const slot=body.slot as keyof typeof candidates;
 const c=candidates[slot];
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const ownerEmail=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const authorization=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!url||!anon||!service||!ownerEmail||!authorization)
   return reply({error:"Verified NOVÉA owner credentials are required."},403);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(authorization);
 if(error||!user?.email_confirmed_at||
   user.email?.trim().toLowerCase()!==ownerEmail)
   return reply({error:"Owner-only price approval."},403);
 try{
  const {token,shopId}=getPrintifyConfig();
  const shop=String(shopId);
  const base="/catalog/blueprints/"+c.blueprintId+
   "/print_providers/"+c.providerId;
  const [blueprint,provider,variantData,methods,inventory,artworkId]=await Promise.all([
   read<Blueprint>("https://api.printify.com/v1/catalog/blueprints/"+
     c.blueprintId+".json",token),
   read<Supplier>("https://api.printify.com/v1/catalog/print_providers/"+
     c.providerId+".json",token),
   read<Variants>("https://api.printify.com/v1"+base+"/variants.json",token),
   read<Methods>("https://api.printify.com/v2"+base+"/shipping.json",token),
   allProducts(token,shop),
   existingPrivateArtworkId(token)
  ]);
  if(blueprint.id!==c.blueprintId||blueprint.title!==c.title||
    provider.id!==c.providerId||
    (provider.location?.country??provider.country)!=="US")
    throw Error("The replacement blueprint or U.S. fixed printer changed.");
  const cat=(Array.isArray(variantData)?variantData:variantData.variants??[])
   .find(v=>v.id===c.variantId&&v.is_available!==false);
  if(!cat||(cat.placeholders??[]).some(p=>/neck|label/i.test(p.position??""))||
    !(cat.placeholders??[]).some(p=>p.position===c.position&&
     p.decoration_method===c.method&&p.width===c.width&&p.height===c.height))
    throw Error("Replacement size/color or exact front-only print area changed.");
  const privateTitle=PRIVATE_PREFIX+c.title+" — "+c.blueprintId+"-"+
    c.providerId+"-"+c.variantId;
  const records=inventory.filter(p=>p.title===privateTitle);
  if(records.length!==1||!records[0].id)
    throw Error("Exactly one verified hidden supplier cost record is required.");
  const full=await read<ShopProduct>("https://api.printify.com/v1/shops/"+
    shop+"/products/"+records[0].id+".json",token);
  if(full.id!==records[0].id||full.title!==privateTitle||
    full.visible!==false||full.blueprint_id!==c.blueprintId||
    full.print_provider_id!==c.providerId)
    throw Error("Hidden supplier product identity is not valid.");
  const active=(full.variants??[]).filter(v=>v.is_enabled===true);
  if(active.length!==1||active[0].id!==c.variantId||
    active[0].price!==19999||active[0].is_available===false||
    active[0].cost!==c.expectedManufacturingCents)
    throw Error("Current supplier manufacturing cost changed; obtain a new quote.");
  const groups=(full.print_areas??[]).filter(x=>x.variant_ids?.includes(c.variantId));
  if(groups.length!==1||!Array.isArray(groups[0].placeholders))
    throw Error("Saved private print-area groups are incomplete.");
  const printAreas=groups[0].placeholders!;
  if(printAreas.some(x=>!Array.isArray(x.images))||
    printAreas.filter(x=>x.position===c.position&&
      x.decoration_method===c.method&&x.images?.length===1&&
      x.images[0]?.id===artworkId).length!==1||
    printAreas.some(x=>(x.images?.length??0)>0&&
      !(x.position===c.position&&x.decoration_method===c.method&&
        x.images?.length===1&&x.images[0]?.id===artworkId)))
    throw Error("Supplier inserted an extra print position; draft is on HOLD.");
  const names=new Set((methods.data??[]).map(m=>m.attributes?.name));
  let shipping:number|null=null;
  for(const method of ["economy","standard"] as const){
   if(!names.has(method))continue;
   try{
    const rates=await read<Rates>("https://api.printify.com/v2"+base+
      "/shipping/"+method+".json",token);
    const amounts=(rates.data??[]).flatMap(r=>{
     const a=r.attributes,x=a?.shippingCost?.firstItem;
     return a?.shippingType===method&&a.variantId===c.variantId&&
       a.country?.code==="US"&&x?.currency==="USD"&&
       Number.isSafeInteger(x.amount)&&(x.amount??-1)>=0?[x.amount!]:[];
    });
    if(amounts.length){shipping=Math.max(...amounts);break;}
   }catch{/* No guessed rates. */}
  }
  if(shipping!==c.expectedShippingCents)
    throw Error("Exact U.S. basic shipping changed; retail proposal needs review.");
  const retail=c.proposedRetailCents;
  const fee=Math.ceil(retail*.029)+30;
  const holiday=Date.now()>=Date.UTC(2026,9,15)&&
    Date.now()<Date.UTC(2027,0,18)?40:0;
  const contribution=retail-c.expectedManufacturingCents-shipping!-fee-holiday;
  if(retail%100!==99||contribution<500)
    throw Error("Proposed retail no longer preserves NOVÉA's minimum contribution.");
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:mouse,error:mouseError}=await db.from("products")
   .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if(mouseError||!mouse?.seller_id)throw Error("The verified NOVÉA seller is unavailable.");
  const baseCents=retail-shipping!;
  // A seller listing with this display title may belong to an older
  // product with different price/status/category. It is not evidence
  // that the replacement SKU was registered; NEVER overwrite it.
  const {data:existing,error:queryError}=await db.from("products")
   .select("id,title,status,price,category").eq("seller_id",mouse.seller_id)
   .eq("title",c.title).limit(3);
  if(queryError||!existing||existing.length>1)
    throw Error("Existing seller listings are duplicated or unavailable.");
  const exact=existing[0];
  const sameDraft=!!exact&&exact.status==="draft"&&
    exact.category===c.category&&
    Math.round(Number(exact.price)*100)===baseCents;
  // For the confirmed long-sleeve title conflict, create a DISTINCT
  // internal draft rather than silently recategorizing, repricing or
  // deactivating an existing listing. This is a separate replacement
  // style, not a correction to the original Bella+Canvas garment.
  const alternateTitle="Youth Long Sleeve Competitor Tee (Sport-Tek Front Print)";
  const needsDistinct=!!exact&&!sameDraft;
  if(needsDistinct&&slot!=="long-sleeve")
    throw Error("Existing unrelated seller product differs; manual review required.");
  const sellerTitle=needsDistinct?alternateTitle:c.title;
  const oldListingUnchanged=needsDistinct;
  if(sameDraft){
    return reply({slot,title:c.title,sellerTitle,
      status:"ALREADY_OWNER_APPROVED_DRAFT_NOT_FOR_SALE",
      manufacturingCents:c.expectedManufacturingCents,shippingCents:shipping,
      proposedRetailCents:retail,modeledContributionCents:contribution,
      oldListingUnchanged:true,
      noCheckout:true,noPrintifyOrders:true,noPayments:true,noManufacturing:true});
  }
  if(needsDistinct){
    const {data:alternate,error:alternateError}=await db.from("products")
      .select("id,title,status,price,category").eq("seller_id",mouse.seller_id)
      .eq("title",alternateTitle).limit(3);
    if(alternateError||!alternate||alternate.length>1)
      throw Error("Replacement draft title conflicts with multiple seller records.");
    if(alternate.length===1){
      const record=alternate[0];
      if(record.status!=="draft"||record.category!==c.category||
        Math.round(Number(record.price)*100)!==baseCents)
        throw Error("Existing distinct replacement listing differs; no change allowed.");
      return reply({slot,title:c.title,sellerTitle,
        status:"ALREADY_OWNER_APPROVED_DRAFT_NOT_FOR_SALE",
        existingListingPreserved:{title:c.title,
          status:exact.status,price:exact.price,category:exact.category},
        manufacturingCents:c.expectedManufacturingCents,
        shippingCents:shipping,proposedRetailCents:retail,
        modeledContributionCents:contribution,oldListingUnchanged:true,
        noCheckout:true,noPrintifyOrders:true,noPayments:true,noManufacturing:true});
    }
  }
  const {data:inserted,error:insertError}=await db.from("products")
   .insert({seller_id:mouse.seller_id,title:sellerTitle,
     category:c.category,price:baseCents/100,status:"draft"})
   .select("id,status,title").maybeSingle();
  if(insertError||inserted?.status!=="draft"||
     inserted.title!==sellerTitle)
    throw Error("The seller would not accept a distinct hidden draft; no sale approved.");
  return reply({slot,title:c.title,sellerTitle,
   status:needsDistinct?
     "OWNER_APPROVED_DISTINCT_DRAFT_OLD_LISTING_PRESERVED":
     "OWNER_APPROVED_DRAFT_CHECKOUT_BLOCKED",
   existingListingPreserved:needsDistinct?{title:c.title,
     status:exact.status,price:exact.price,category:exact.category}:null,
   manufacturingCents:c.expectedManufacturingCents,shippingCents:shipping,
   proposedRetailCents:retail,modeledContributionCents:contribution,
   oldListingUnchanged:true,
   noCheckout:true,noPrintifyOrders:true,noPayments:true,noManufacturing:true,
   note:"A new NOVÉA draft, never public or Printify-published. Existing product listings, customer checkout and original neck-print records were NOT changed. Photos, sizes/colors, editor and fulfillment still need approval."});
 }catch(e){
  return reply({slot,title:c.title,status:"HOLD_NO_DRAFT_REGISTRATION",
   reason:e instanceof Error?e.message.slice(0,230):
     "Live supplier cost and retail price could not be reverified.",
   noCheckout:true,noPrintifyOrders:true,noPayments:true,noManufacturing:true},409);
 }
}