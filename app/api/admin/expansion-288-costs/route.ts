import "server-only";
import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig} from "../../../../lib/printify";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const MIN_CONTRIBUTION=500;
const SEASONAL_RESERVE=100;
const quote=(payload:object,status=200)=>NextResponse.json(payload,{status,headers});

type Candidate={blueprintId:number;providerId:number;title:string};
type Provider={id?:number;title?:string;location?:{country?:string};country?:string};
type PrintArea={position?:string;width?:number;height?:number;decoration_method?:string};
type Variant={id?:number;title?:string;is_available?:boolean;placeholders?:PrintArea[]};
type ProductVariant={id:number;is_enabled?:boolean;is_available?:boolean;cost?:number};
type ShopProduct={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
  print_provider_id?:number;variants?:ProductVariant[]};
type ShopPage={data?:ShopProduct[];last_page?:number};
type MethodResponse={data?:{attributes?:{name?:string}}[]};
type ShippingResponse={data?:{attributes?:{
  shippingType?:string;variantId?:number;country?:{code?:string};
  shippingCost?:{firstItem?:{currency?:string;amount?:number}};
}}[]};

async function owner(request:Request):Promise<boolean>{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const email=process.env.KEEPSAKE_OWNER_EMAIL?.toLowerCase().trim();
  const bearer=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!url||!anon||!email||!bearer)return false;
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(bearer);
  return !error&&!!user?.email_confirmed_at&&user.email?.toLowerCase().trim()===email;
}
async function get<T>(path:string):Promise<T>{
  if(!/^\/v[12]\/(?:shops\/[0-9]+\/products\.json\?page=[0-9]+&limit=50|catalog\/print_providers\/[0-9]+\.json|catalog\/blueprints\/[0-9]+\/print_providers(?:\.json|\/[0-9]+\/(?:variants\.json|shipping(?:\/(?:economy|standard))?\.json)))$/.test(path))
    throw Error("Unsupported read-only supplier request.");
  const {token}=getPrintifyConfig();
  const response=await fetch("https://api.printify.com"+path,{
    method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    cache:"no-store",signal:AbortSignal.timeout(11000)});
  if(!response.ok)throw Error("Printify supplier read failed ("+response.status+").");
  return response.json() as Promise<T>;
}
let shopCache:{id:string;until:number;rows:ShopProduct[]}|null=null;
async function shopProducts(shopId:string):Promise<ShopProduct[]>{
  if(shopCache?.id===shopId&&shopCache.until>Date.now())return shopCache.rows;
  const rows:ShopProduct[]=[];
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
    const response=await get<ShopPage>(
      "/v1/shops/"+shopId+"/products.json?page="+page+"&limit=50");
    if(!Array.isArray(response.data)||!Number.isSafeInteger(response.last_page)||
      (response.last_page??0)<1||response.last_page!>MAX_PRINTIFY_PAGES)
      throw Error("Shop inventory pagination cannot be verified.");
    rows.push(...response.data);
    if(page===response.last_page){
      shopCache={id:shopId,until:Date.now()+45000,rows};
      return rows;
    }
  }
  throw Error("Supplier inventory exceeds a safe scan limit.");
}
const valid=(n:unknown):n is number=>Number.isSafeInteger(n)&&typeof n==="number"&&n>=0;
function retail99(cost:number,shipping:number):number|null{
  for(let dollars=1;dollars<=500;dollars++){
    const price=dollars*100-1;
    const fee=Math.ceil(price*0.029)+30;
    if(price-cost-shipping-fee-SEASONAL_RESERVE>=MIN_CONTRIBUTION)return price;
  }
  return null;
}
function parseVariants(raw:Variant[]|{variants?:Variant[]}):Variant[]{
  return Array.isArray(raw)?raw:Array.isArray(raw?.variants)?raw.variants:[];
}
/** Exact shop prices are only present on matching shop product variants.
 * Avoid multiple Printify catalog calls for a blueprint that has NO cost
 * records yet. This is a cost-data gap, not a failed supplier check.
 */
function costCoverage(item:Candidate,products:ShopProduct[]){
  const same=products.filter(p=>p.blueprint_id===item.blueprintId&&
    p.print_provider_id===item.providerId&&Array.isArray(p.variants));
  const hasExactCost=same.some(p=>(p.variants??[]).some(v=>
    v.is_enabled===true&&v.is_available!==false&&
    valid(v.cost)&&v.cost>0));
  const info={blueprintId:item.blueprintId,title:item.title,
    providerId:item.providerId,shopRecords:same.length,
    pricedVariants:0,quotableVariants:0,samples:[]};
  return hasExactCost?
    {...info,status:"SHOP_COST_FOUND_AWAITING_VERIFICATION",
      reason:"Matching Printify shop cost exists; supplier location, print area, shipping and exact variant still need verification."}:
    {...info,status:"HOLD_EXACT_SHOP_COST",
      reason:"No active matching Printify shop variant has an exact manufacturing cost. This is a cost-record gap, not evidence the U.S. supplier or shipping is unavailable."};
}
async function inspect(item:Candidate,products:ShopProduct[],international=false){
  const coverage=costCoverage(item,products);
  if(coverage.status==="HOLD_EXACT_SHOP_COST")return coverage;
  const root="/catalog/blueprints/"+item.blueprintId+"/print_providers/"+item.providerId;
  const [provider,associated,rawVariants,methods]=await Promise.all([
    get<Provider>("/v1/catalog/print_providers/"+item.providerId+".json"),
    get<Provider[]|{data?:Provider[]}>(
      "/v1/catalog/blueprints/"+item.blueprintId+"/print_providers.json"),
    get<Variant[]|{variants?:Variant[]}>("/v1"+root+"/variants.json"),
    get<MethodResponse>("/v2"+root+"/shipping.json"),
  ]);
  const location=provider.location?.country??provider.country??null;
  const related=Array.isArray(associated)?associated:associated.data??[];
  if(provider.id!==item.providerId||(!international&&location!=="US")||
    !related.some(p=>p.id===item.providerId))
    return {blueprintId:item.blueprintId,title:item.title,providerId:item.providerId,
      status:"HOLD_US_PROVIDER",reason:"Current blueprint/provider identity or required location was not verified.",
      pricedVariants:0,quotableVariants:0,samples:[]};
  const variants=parseVariants(rawVariants).filter(v=>
    valid(v.id)&&v.id>0&&v.is_available!==false&&
    v.placeholders?.some(a=>typeof a.position==="string"&&
      /^[a-z_]+$/.test(a.position)&&valid(a.width)&&a.width>=100&&
      valid(a.height)&&a.height>=100));
  if(variants.length===0)return {blueprintId:item.blueprintId,title:item.title,
    providerId:item.providerId,providerName:provider.title??"U.S. supplier",
    status:"HOLD_PRINT_AREA",reason:"No available variant with a valid print area.",
    pricedVariants:0,quotableVariants:0,samples:[]};

  const supported=new Set((methods.data??[]).map(m=>m.attributes?.name));
  const rates=new Map<number,{method:"economy"|"standard";cost:number}>();
  for(const method of (["economy","standard"] as const)){
    if(!supported.has(method))continue;
    const data=await get<ShippingResponse>("/v2"+root+"/shipping/"+method+".json");
    for(const row of data.data??[]){
      const v=row.attributes,amount=v?.shippingCost?.firstItem?.amount;
      if(v?.shippingType!==method||v.country?.code!=="US"||
        v.shippingCost?.firstItem?.currency!=="USD"||
        !valid(v.variantId)||!valid(amount)||amount>100000)continue;
      const old=rates.get(v.variantId);
      if(!old||method==="economy"&&old.method==="standard")
        rates.set(v.variantId,{method,cost:amount});
      else if(old.method===method)
        rates.set(v.variantId,{method,cost:Math.max(old.cost,amount)});
    }
  }
  const shippable=variants.filter(v=>rates.has(v.id!));
  if(!shippable.length)return {blueprintId:item.blueprintId,title:item.title,
    providerId:item.providerId,providerName:provider.title??"U.S. supplier",
    status:"HOLD_US_SHIPPING",reason:"No exact available variant has confirmed basic U.S. shipping.",
    pricedVariants:0,quotableVariants:0,samples:[]};

  const same=products.filter(p=>p.blueprint_id===item.blueprintId&&
    p.print_provider_id===item.providerId&&Array.isArray(p.variants));
  const costs=new Map<number,number>();
  const conflicts=new Set<number>();
  for(const product of same)for(const v of product.variants??[]){
    if(v.is_enabled!==true||v.is_available===false||!valid(v.cost)||v.cost<=0)continue;
    const previous=costs.get(v.id);
    if(previous!==undefined&&previous!==v.cost)conflicts.add(v.id);
    costs.set(v.id,v.cost);
  }
  const priced=shippable.flatMap(v=>{
    const id=v.id!,cost=costs.get(id),ship=rates.get(id);
    if(!ship||cost===undefined||conflicts.has(id))return [];
    const price=retail99(cost,ship.cost);
    if(price===null)return [];
    const fee=Math.ceil(price*0.029)+30;
    const area=v.placeholders!.find(a=>a.position&&/^[a-z_]+$/.test(a.position)&&
      valid(a.width)&&a.width>=100&&valid(a.height)&&a.height>=100)!;
    return [{variantId:id,option:v.title??"Supplier option",
      printPosition:area.position!,printWidth:area.width!,printHeight:area.height!,
      manufacturingCostCents:cost,basicUSShippingCents:ship.cost,
      basicShippingMethod:ship.method,
      proposedRetailCents:price,seasonalReserveCents:SEASONAL_RESERVE,
      modeledContributionCents:price-cost-ship.cost-fee-SEASONAL_RESERVE}];
  }).sort((a,b)=>a.proposedRetailCents-b.proposedRetailCents||a.variantId-b.variantId);
  return {blueprintId:item.blueprintId,title:item.title,
    providerId:item.providerId,providerName:provider.title??"U.S. supplier",
    status:priced.length?"PRICE_PROPOSAL_READY":
      conflicts.size?"HOLD_CONFLICTING_SHOP_COST":"HOLD_EXACT_SHOP_COST",
    reason:priced.length?
      "Exact shop costs and basic U.S. shipping found; owner retail, product photography, editor, and checkout still NOT approved.":
      conflicts.size?"Conflicting Printify shop costs for one or more variants; no price can be approved.":
      "No matching exact shop manufacturing cost; public catalog starting prices are not accepted.",
    shippableVariants:shippable.length,shopRecords:same.length,
    pricedVariants:priced.length,quotableVariants:priced.length,
    samples:priced};
}
/** Authenticated, read-only SKU quoting. This route never creates Printify
 * products, uploads artwork, starts payment, or touches customer checkout. */
export async function POST(request:Request){
  if(!(await owner(request)))return quote({error:"NOVÉA owner sign-in required."},403);
  const body=await request.json().catch(()=>null) as
    {items?:unknown;mode?:unknown;international?:unknown}|null;
  const input=body?.items;
  const coverageOnly=body?.mode==="coverage";
  const maxItems=coverageOnly?288:2;
  if(!Array.isArray(input)||input.length<1||input.length>maxItems||
     input.some(p=>!p||typeof p!=="object"||
       !Number.isSafeInteger(p.blueprintId)||p.blueprintId<1||
       !Number.isSafeInteger(p.providerId)||p.providerId<1||
       typeof p.title!=="string"||p.title.length<3||p.title.length>130)||
     new Set(input.map(p=>p.blueprintId)).size!==input.length)
    return quote({error:"Supply one or two distinct audited product blueprints and exact provider IDs."},400);
  try{
    const {shopId}=getPrintifyConfig();
    const inventory=await shopProducts(shopId);
    if(coverageOnly){
      return quote({readOnly:true,coverageOnly:true,
        results:(input as Candidate[]).map(item=>costCoverage(item,inventory)),
        totalChecked:input.length,noPayment:true,noSupplierProductCreated:true,
        noPublicListing:true,retailApproval:false,checkoutApproved:false,
        note:"Shop cost coverage only: does not claim variant, shipping or supplier eligibility and creates no records."});
    }
    const results=[];
    for(const entry of input as Candidate[]){
      try{results.push(await inspect(entry,inventory,body?.international===true));}
      catch(error){results.push({blueprintId:entry.blueprintId,title:entry.title,
        providerId:entry.providerId,status:"HOLD_SUPPLIER_READ",
        reason:error instanceof Error?error.message:"Read-only cost verification failed.",
        pricedVariants:0,quotableVariants:0,samples:[]});}
    }
    return quote({readOnly:true,results,minimumContributionCents:MIN_CONTRIBUTION,
      seasonalReserveCents:SEASONAL_RESERVE,shippingIncluded:true,
      noPayment:true,noSupplierProductCreated:true,noPublicListing:true,
      retailApproval:false,checkoutApproved:false,
      note:"Real Printify shop cost is mandatory; verified shipping and modelled retail proposals alone never authorize a customer sale."});
  }catch(error){
    return quote({error:error instanceof Error?error.message:
      "Unable to retrieve the current Printify shop for exact-cost review."},503);
  }
}