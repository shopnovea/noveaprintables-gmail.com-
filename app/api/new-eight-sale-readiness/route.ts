import "server-only";
import {MAX_PRINTIFY_PAGES} from "../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig} from "../../../lib/printify";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
// Only fixed, previously validated Printify catalog SKUs. This owner-only check
// returns no supplier cost, private product, store identifier, or credentials.
const samples=[
 {title:"Sublimation Socks",blueprint:376,provider:1,sku:45132,
  positions:["front_left_leg","front_right_leg","back_left_leg","back_right_leg"]},
 {title:"Classic Dad Cap",blueprint:1447,provider:410,sku:105372,
  positions:["front_dtf"]},
 {title:"Accessory Pouch w T-bottom",blueprint:357,provider:10,sku:44526,
  positions:["front"]},
 {title:"Custom Pin Buttons",blueprint:430,provider:1,sku:62070,
  positions:["front"]},
 {title:"Cushioned Crew Socks",blueprint:574,provider:64,sku:71924,
  positions:["left_leg","right_leg"]},
 {title:"Poker Playing Cards",blueprint:675,provider:59,sku:72763,
  positions:["front"]},
 {title:"Apron (AOP)",blueprint:418,provider:10,sku:61434,
  positions:["front"]},
 {title:"Tablet Folio Case",blueprint:1598,provider:23,sku:111492,
  positions:["front"]},
] as const;
type Item=(typeof samples)[number];
type Provider={id?:number;location?:{country?:string};country?:string};
type Area={position?:string;width?:number;height?:number;decoration_method?:string};
type Variant={id?:number;title?:string;is_available?:boolean;placeholders?:Area[]};
type Variants=Variant[]|{variants?:Variant[]};
type Shipping={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
 country?:{code?:string};shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>} ;
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Product={id?:string;visible?:boolean;blueprint_id?:number;print_provider_id?:number;
 variants?:Array<{id?:number;cost?:number;is_enabled?:boolean;is_available?:boolean}>;
 print_areas?:Array<{variant_ids?:number[];placeholders?:Array<{
 position?:string;decoration_method?:string;images?:Array<{id?:string}>}>}>};
type List={data?:Product[];last_page?:number};
const headers={"Cache-Control":"private, no-store"};
async function isOwner(request:Request){
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 if(!token||!url||!anon||!owner)return false;
 const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await client.auth.getUser(token);
 return !error&&!!user?.email_confirmed_at&&
  user.email?.trim().toLowerCase()===owner;
}
const respond=(x:object,status=200)=>NextResponse.json(x,{status,headers});
async function read<T>(path:string,token:string):Promise<T>{
 if(!/^\/v[12]\/catalog\//.test(path)&&
    !/^\/v1\/shops\/[0-9]+\/products(?:\/[a-zA-Z0-9_-]+)?\.json(?:\?.*)?$/.test(path))
  throw Error("Unsupported read-only supplier path");
 const response=await fetch("https://api.printify.com"+path,{
  headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  cache:"no-store",signal:AbortSignal.timeout(12500)
 });
 if(!response.ok)throw Error("Supplier returned HTTP "+response.status);
 return response.json() as Promise<T>;
}
function eligibleLayout(record:Product,item:Item,areas:Area[]){
 const groups=(record.print_areas??[]).filter(g=>g.variant_ids?.includes(item.sku));
 if(groups.length!==1)return false;
 const parts=groups[0].placeholders??[];
 const expected=new Map(areas.map(a=>[a.position,a.decoration_method]));
 if(expected.size!==item.positions.length)return false;
 // For multiple-sided sock prints require an identifiable artwork for ALL
 // supplier-declared positions; a single print position is not a valid cost.
 return parts.length===item.positions.length&&
  parts.every(p=>!!p.position&&expected.has(p.position)&&
    p.decoration_method===expected.get(p.position)&&
    p.images?.length===1&&!!p.images[0]?.id);
}
function priceProposal(cost:number,shipping:number):number|null{
 // Seasonal allowance during 2026 holiday surcharge window; no price guesses.
 const now=Date.now();
 const buffer=now>=Date.UTC(2026,9,15)&&now<Date.UTC(2027,0,18)?40:0;
 for(let dollars=1;dollars<=200;dollars++){
  const price=dollars*100-1;
  const fee=Math.ceil(price*.029)+30;
  if(price-cost-shipping-buffer-fee>=500)return price;
 }
 return null;
}
export async function GET(request:Request){
 if(!(await isOwner(request)))return respond({error:"Verified NOVÉA owner required."},403);
 const indexText=new URL(request.url).searchParams.get("index")??"";
 if(!/^[0-7]$/.test(indexText))return respond({error:"Choose one of eight fixed products."},400);
 const item=samples[Number(indexText)];
 try{
  const {token,shopId}=getPrintifyConfig();
  const base="/catalog/blueprints/"+item.blueprint+"/print_providers/"+item.provider;
  const [provider,variantsResponse,shippingMethods]=await Promise.all([
   read<Provider>("/v1/catalog/print_providers/"+item.provider+".json",token),
   read<Variants>("/v1"+base+"/variants.json",token),
   read<Methods>("/v2"+base+"/shipping.json",token)
  ]);
  const variants=Array.isArray(variantsResponse)?variantsResponse:variantsResponse.variants??[];
  const matching=variants.filter(v=>v.id===item.sku&&v.is_available!==false);
  const variant=matching.length===1?matching[0]:null;
  const areas=(variant?.placeholders??[]).filter(a=>
    a.position&&item.positions.some(p=>p===a.position)&&
    a.decoration_method!=="embroidery"&&Number.isSafeInteger(a.width)&&
    Number.isSafeInteger(a.height)&&(a.width??0)>=100&&(a.height??0)>=100);
  const layoutIsCorrect=areas.length===item.positions.length&&
    new Set(areas.map(a=>a.position)).size===item.positions.length;
  if(provider.id!==item.provider||
    (provider.location?.country??provider.country)!=="US"||
    !variant||!layoutIsCorrect)
    return respond({title:item.title,sku:item.sku,status:"HOLD_SUPPLIER_LAYOUT",
      priceProposalCents:null,checkoutEnabled:false});
  const methods=new Set((shippingMethods.data??[]).map(r=>r.attributes?.name));
  let shipping:{method:"economy"|"standard";cents:number}|null=null;
  for(const method of ["economy","standard"] as const){
   if(!methods.has(method))continue;
   const data=await read<Shipping>("/v2"+base+"/shipping/"+method+".json",token);
   const costs=(data.data??[]).flatMap(row=>{
    const a=row.attributes,c=a?.shippingCost?.firstItem;
    return a?.shippingType===method&&a.variantId===item.sku&&
      a.country?.code==="US"&&c?.currency==="USD"&&
      Number.isSafeInteger(c.amount)&&(c.amount??-1)>=0?[c.amount!]:[];
   });
   if(costs.length){shipping={method,cents:Math.max(...costs)};break;}
  }
  if(!shipping)return respond({title:item.title,sku:item.sku,
    status:"HOLD_US_SHIPPING",priceProposalCents:null,checkoutEnabled:false});
  // Only the owner's EXISTING records are read; no supplier templates are
  // created or published and no new SKU gets authorized for checkout.
  const matches:Product[]=[];
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const batch=await read<List>("/v1/shops/"+shopId+
     "/products.json?page="+page+"&limit=50",token);
   if(!Array.isArray(batch.data)||!Number.isSafeInteger(batch.last_page)||
     batch.last_page!<1)return respond({title:item.title,sku:item.sku,
       status:"HOLD_SHOP_INVENTORY_INCOMPLETE",priceProposalCents:null,checkoutEnabled:false});
   for(const p of batch.data){
    if(p.blueprint_id===item.blueprint&&p.print_provider_id===item.provider&&
      p.variants?.some(v=>v.id===item.sku&&v.is_enabled===true))
     matches.push(p);
   }
   if(page>=batch.last_page!)break;
   if(page===MAX_PRINTIFY_PAGES)return respond({title:item.title,sku:item.sku,
     status:"HOLD_SHOP_INVENTORY_INCOMPLETE",priceProposalCents:null,checkoutEnabled:false});
  }
  if(!matches.length)return respond({title:item.title,sku:item.sku,
    status:"HOLD_EXACT_SHOP_COST_MISSING",priceProposalCents:null,
    checkoutEnabled:false,privateTemplateRequired:true});
  if(matches.length>8)return respond({title:item.title,sku:item.sku,
    status:"HOLD_CONFLICTING_SHOP_RECORDS",priceProposalCents:null,checkoutEnabled:false});
  const costSeen=new Set<number>();
  for(const m of matches){
   if(!m.id||!/^[a-zA-Z0-9_-]+$/.test(m.id))continue;
   const record=await read<Product>("/v1/shops/"+shopId+"/products/"+m.id+".json",token);
   if(record.blueprint_id!==item.blueprint||
     record.print_provider_id!==item.provider)continue;
   const variantRecord=record.variants?.find(v=>v.id===item.sku&&
     v.is_enabled===true&&v.is_available!==false);
   if(!Number.isSafeInteger(variantRecord?.cost)||
     (variantRecord?.cost??0)<=0||!eligibleLayout(record,item,areas))continue;
   costSeen.add(variantRecord!.cost!);
  }
  if(costSeen.size!==1)return respond({title:item.title,sku:item.sku,
    status:"HOLD_EXACT_PRINTED_COST_UNVERIFIED",priceProposalCents:null,checkoutEnabled:false,
    privateTemplateRequired:true});
  const cost=[...costSeen][0];
  const proposal=priceProposal(cost,shipping.cents);
  return respond({title:item.title,sku:item.sku,
    status:proposal?"EXACT_COST_VERIFIED_PROPOSAL_ONLY":"HOLD_MARGIN",
    option:variant.title??null,priceProposalCents:proposal,
    shippingMethod:shipping.method,
    costAndPrintLayoutVerified:true,retailApproved:false,
    checkoutEnabled:false,productionEnabled:false,
    note:"Pricing proposal is not owner retail approval or checkout authorization. Manufacturing address needs independent verification. No payment, order, product creation or publishing."});
 }catch{
  return respond({title:item.title,sku:item.sku,
   status:"HOLD_READ_ONLY_VERIFICATION_UNAVAILABLE",
   priceProposalCents:null,checkoutEnabled:false},503);
 }
}
