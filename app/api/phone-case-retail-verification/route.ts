import {MAX_PRINTIFY_PAGES} from "../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../lib/printify";
import {SELECTED_NEW_ARRIVALS} from "../../../lib/selected-new-arrivals";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const h={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const required=[
 {title:"Slim Phone Cases",blueprintId:268,providerId:1,model:"iPhone 17",cost:987,retail:2099},
 {title:"Tough Phone Cases",blueprintId:269,providerId:1,model:"iPhone 18 Pro",cost:1125,retail:2199},
 {title:"Phone Case With Card Holder",blueprintId:1022,providerId:23,model:"iPhone 18 Pro / Glossy / Without gift packaging",cost:1314,retail:2399},
 {title:"Magnetic Clear Impact Cases",blueprintId:1487,providerId:23,model:"iPhone 17",cost:1806,retail:2899},
 {title:"Flexi Cases",blueprintId:370,providerId:23,model:"iPhone 18 Pro",cost:1094,retail:2199},
 {title:"Flip Cases",blueprintId:1230,providerId:23,model:"iPhone 17",cost:2053,retail:3199},
 {title:"Clear Cases",blueprintId:529,providerId:23,model:"iPhone 18 Pro / Without gift packaging",cost:1059,retail:2099},
 {title:"Tough Magnetic Cases",blueprintId:1521,providerId:23,model:"iPhone 18 Pro / Glossy",cost:1860,retail:2999},
 {title:"Tough Magnetic Cases with Camera Protection",blueprintId:12678,providerId:23,model:"iPhone 18 Pro Max / Glossy",cost:1967,retail:3099},
 {title:"Tough Cases",blueprintId:421,providerId:1,model:"iPhone 17 / Glossy",cost:1151,retail:2199},
 {title:"Tough Cases",blueprintId:421,providerId:23,model:"iPhone 18 Pro / Glossy",cost:1477,retail:2599},
 {title:"Snap Cases",blueprintId:371,providerId:23,model:"iPhone 18 Pro / Glossy",cost:1346,retail:2399},
 {title:"Eco-Friendly Phone Case",blueprintId:477,providerId:23,model:"iPhone 18 Pro",cost:1478,retail:2599}
] as const;
type Template={title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;variants?:Array<{id?:number;cost?:number;
  is_enabled?:boolean;is_available?:boolean}>};
type Page={data?:Template[];last_page?:number};
type Variant={id?:number;title?:string;is_available?:boolean;
 placeholders?:Array<{position?:string;width?:number;height?:number;
  decoration_method?:string}>};
type Variants=Variant[]|{variants?:Variant[]};
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
 country?:{code?:string};shippingCost?:{firstItem?:{currency?:string;amount?:number}}}}>};
type Provider={id?:number;title?:string;location?:{country?:string}};
async function supplier<T>(path:string,token:string):Promise<T>{
 if(!/^\/v[12]\/(?:catalog\/|shops\/)/.test(path)||path.includes(".."))throw Error("Invalid path");
 const r=await fetch("https://api.printify.com"+path,{
  headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  cache:"no-store",signal:AbortSignal.timeout(14000)});
 if(!r.ok)throw Error("Supplier HTTP "+r.status);
 return r.json() as Promise<T>;
}
export async function GET(request:Request){
 const raw=new URL(request.url).searchParams.get("blueprintId")??"";
 if(!/^[1-9][0-9]{0,7}$/.test(raw))return NextResponse.json({error:"Invalid case style"},{status:400,headers:h});
 const blueprintId=Number(raw);
 const expected=required.filter(r=>r.blueprintId===blueprintId);
 const selected=SELECTED_NEW_ARRIVALS.find(r=>r.blueprintId===blueprintId&&
   r.category==="Phone Cases & Accessories");
 if(!expected.length||!selected)return NextResponse.json({error:"Unknown case style"},{status:404,headers:h});
 try{
  const {shopId,token}=getPrintifyConfig();
  const first=await supplier<Page>("/v1/shops/"+shopId+"/products.json?page=1&limit=50",token);
  if(!Array.isArray(first.data)||!Number.isSafeInteger(first.last_page)||first.last_page!<1||first.last_page!>MAX_PRINTIFY_PAGES)
   throw Error("Incomplete internal inventory");
  const other=await Promise.all(Array.from({length:first.last_page!-1},(_,i)=>
   supplier<Page>("/v1/shops/"+shopId+"/products.json?page="+(i+2)+"&limit=50",token)));
  const products=[first,...other].flatMap(p=>p.data??[]);
  const options=await Promise.all(expected.map(async e=>{
   const prefix="NOVÉA INTERNAL PHONE CASE DO NOT PRINT — "+e.title+
    " — "+e.blueprintId+"-"+e.providerId;
   const records=products.filter(p=>p.title===prefix&&p.visible===false&&
    p.blueprint_id===e.blueprintId&&p.print_provider_id===e.providerId);
   if(records.length!==1||!Array.isArray(records[0].variants))return {model:e.model,verified:false,reason:"Hidden cost record missing"};
   const costVariants=records[0].variants!.filter(v=>v.is_enabled===true&&
    v.is_available!==false&&Number.isSafeInteger(v.id)&&v.cost===e.cost);
   if(costVariants.length!==1)return {model:e.model,verified:false,reason:"Supplier manufacturing cost differs"};
   const id=costVariants[0].id!;
   const base="/catalog/blueprints/"+e.blueprintId+"/print_providers/"+e.providerId;
   const [p,raw,s]=await Promise.all([
    supplier<Provider>("/v1/catalog/print_providers/"+e.providerId+".json",token),
    supplier<Variants>("/v1"+base+"/variants.json",token),
    supplier<Rates>("/v2"+base+"/shipping/economy.json",token)
   ]);
   if(p.id!==e.providerId||p.location?.country!=="US")return {model:e.model,verified:false,reason:"Provider location not verified"};
   const listed=Array.isArray(raw)?raw:raw.variants??[];
   const matches=listed.filter(v=>v.id===id&&v.title===e.model&&
    v.is_available!==false);
   const print=matches[0]?.placeholders;
   if(matches.length!==1||!print?.length||print.length!==1||!print[0].position||
     !/^[a-z_]+$/.test(print[0].position)||!Number.isSafeInteger(print[0].width)||
     !Number.isSafeInteger(print[0].height)||(print[0].width??0)<100||(print[0].height??0)<100||
     !print[0].decoration_method)
     return {model:e.model,verified:false,reason:"Exact model or print layout is unavailable"};
   const shipping=(s.data??[]).filter(row=>row.attributes?.variantId===id&&
    row.attributes.shippingType==="economy"&&row.attributes.country?.code==="US"&&
    row.attributes.shippingCost?.firstItem?.currency==="USD")
    .map(row=>row.attributes?.shippingCost?.firstItem?.amount)
    .filter((c):c is number=>Number.isSafeInteger(c)&&typeof c==="number"&&c>=0);
   if(!shipping.length||Math.max(...shipping)!==439)
     return {model:e.model,verified:false,reason:"Shipping cost differs from owner review"};
   const fee=Math.ceil(e.retail*.029)+30;
   if(e.retail%100!==99||e.retail-e.cost-439-fee<500)
     return {model:e.model,verified:false,reason:"Retail margin below approval"};
   return {title:e.title,blueprintId:e.blueprintId,providerId:e.providerId,
    variantId:id,option:e.model,printPosition:print[0].position,
    printWidth:print[0].width!,printHeight:print[0].height!,
    decorationMethod:print[0].decoration_method!,retailCents:e.retail,
    shippingMethod:"economy",verified:true};
  }));
  return NextResponse.json({
    title:selected.title,blueprintId,verifiedOptions:options,
    allVerified:options.every(v=>v.verified),checkoutEnabled:false,
    note:"Exact supplier and manufacturing cost matched owner review; no products or orders created."
  },{headers:h});
 }catch{
  return NextResponse.json({title:selected.title,blueprintId,allVerified:false,
    error:"Current Printify review records could not be confirmed"},{status:503,headers:h});
 }
}
