import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import "server-only";
import {NextResponse} from "next/server";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {timingSafeEqual} from "node:crypto";
import {getPrintifyConfig} from "../../../../lib/printify";
import {requireUSPrintifyProvider} from "../../../../lib/us-supplier-only";
import {NOV_PUBLIC_288_STYLES} from "../../../../lib/nov-public-288-styles";
import {legacyStyle,NOV_LEGACY_PRICES} from "../../../../lib/nov-legacy-styles";
import {roundMerchTotalTo99} from "../../../../lib/merch-pricing";
import {NOV_OWNER_AUDIT_STYLE_QUOTES,NOV_OWNER_AUDIT_UNMATCHED}
  from "../../../../lib/nov-owner-audit-price-summaries";

/** One-time recovery of owner-quoted products from EXISTING unpublished
 * Printify cost templates. It never creates products at Printify, changes
 * a customer price, removes a storefront item, or initiates a charge/order.
 * Every sale candidate is checked against the actual U.S. supplier, current
 * variant cost, print layout, U.S. delivery cost and $5 contribution floor.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
const BUCKET="novea-private-pricing";
const INDEX="internal/owner-pricing/recovered-template-index.json";
const OUTPUT="internal/owner-pricing/auto-recovered-288.json";
const PREFIX="NOVÉA INTERNAL 288 COST DO NOT PRINT — ";
const response=(v:object,status=200)=>NextResponse.json(v,{status,headers:{"Cache-Control":"private, no-store"}});
type Entry={id:string;blueprintId:number;providerId:number;title:string};
type Variant={id:number;cost?:number;price?:number;is_enabled?:boolean;is_available?:boolean};
type TemplateImage={id?:string;x?:number;y?:number;scale?:number;angle?:number};
type TemplateArea={variant_ids?:number[];background?:string;
  placeholders?:Array<{position?:string;decoration_method?:string;images?:TemplateImage[]}>};
type Product={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
  print_provider_id?:number;variants?:Variant[];print_areas?:TemplateArea[]};
/** Printify allows at most 100 enabled variants on one product. */
const MAX_ENABLED_VARIANTS=100;
/** Lowest .99 retail at or above the fixed style quote that still leaves the
 * owner's $5 contribution after cost, U.S. shipping, 2.9%+30c and $1 reserve. */
function fiveDollarRetail(quote:number,cost:number,ship:number){
  let retail=Math.max(quote,Math.ceil((cost+ship+630)/0.971/100)*100-1);
  if(retail%100!==99)retail=Math.ceil((retail+1)/100)*100-1;
  while(retail-cost-ship-(Math.ceil(retail*0.029)+30)-100<500)retail+=100;
  return retail;
}
type Listing={data?:Product[];last_page?:number};
type CatalogVariant={id:number;title?:string;is_available?:boolean;
  placeholders?:Array<{position?:string;width?:number;height?:number;
    decoration_method?:string}>};
type Rates={data?:Array<{attributes?:{variantId?:number;
  shippingType?:string;country?:{code?:string};
  shippingCost?:{firstItem?:{currency?:string;amount?:number}}}}>};
type Sample={variantId:number;option:string;
  manufacturingCostCents:number;basicUSShippingCents:number;
  proposedRetailCents:number;modeledContributionCents:number;
  basicShippingMethod:"economy"|"standard";printPosition:string;
  printWidth:number;printHeight:number;decorationMethod:string|null};
type Review={blueprintId:number;title:string;providerId:number;
  providerName:string;hiddenCostRecordId:string;
  status:"PRICE_PROPOSAL_READY";samples:Sample[]};
type PublicItem={blueprintId:number;title:string;category:string;brand:string;image:string};
type Recover={kind:"NOVEA_AUTO_RECOVERED_EXACT_COST";checkoutApproved:false;
  items:PublicItem[];priceReviews:Record<string,Review>;
  cursor:number;totalRecords:number;updatedAt:string;registered:number;held:number;
  retryIds?:number[];heldRecheckStarted?:boolean;layoutRecheckVersion?:string;fullVariantRecoveryVersion?:string};
type Quote={title:string;retailCents:number};
const quotedByBlueprint=new Map<number,Quote>(
  NOV_OWNER_AUDIT_STYLE_QUOTES.map(q=>[q.blueprintId,{title:q.title,retailCents:q.retailCents}])
);
const quotedByTitle=new Map<string,Quote>(
  NOV_OWNER_AUDIT_UNMATCHED.map(q=>[q.title,{title:q.title,retailCents:q.retailCents}])
);
const publicByBlueprint=new Map(NOV_PUBLIC_288_STYLES.map(x=>[x.blueprintId,x]));
/** Owner-audit quote when one exists; otherwise a catalog product is priced
 * purely from its real cost + shipping at the $5-profit floor. */
function quoteFor(blueprintId:number,title:string):Quote|undefined{
  const q=quotedByBlueprint.get(blueprintId)??quotedByTitle.get(title);
  if(q)return q;
  const p=publicByBlueprint.get(blueprintId);
  if(p&&p.title===title)return {title,retailCents:599};
  // Older products moving onto the same system: priced like the others,
  // except options they already sold keep their exact approved price.
  const l=legacyStyle(blueprintId);
  return l&&l.title===title?{title,retailCents:599}:undefined;
}
const valid=(n:unknown,min=0):n is number=>typeof n==="number"&&
  Number.isSafeInteger(n)&&n>=min&&n<=5000000;
function authorized(request:Request){
  // Supplier recovery remains server-only. There are no public query-key
  // access paths and no customer checkout or manufacturing side effects.
  const secret=process.env.CRON_SECRET??"";
  if(secret.length<32)return false;
  const received=Buffer.from(request.headers.get("authorization")??"");
  const expected=Buffer.from("Bearer "+secret);
  return received.length===expected.length&&timingSafeEqual(received,expected);
}
async function get<T>(path:string):Promise<T>{
  const {token}=getPrintifyConfig();
  // Printify throttles bursts (HTTP 429) and has brief outages. Wait and
  // retry instead of failing the whole product on the first refusal.
  let last="Supplier response failed";
  for(let attempt=0;attempt<4;attempt++){
    try{
      const r=await fetch("https://api.printify.com"+path,{
        headers:{Authorization:"Bearer "+token,Accept:"application/json"},
        cache:"no-store",signal:AbortSignal.timeout(16000)
      });
      if(r.ok)return await r.json() as T;
      // Owner 12/27: say which Printify step failed, so a stuck product can be traced.
      const what=/\/catalog\/blueprints\/\d+\/print_providers\/\d+\/variants/.test(path)?"Printify's list of sizes/colors":
        /\/catalog\/.*shipping/.test(path)?"Printify shipping prices":/\/catalog\//.test(path)?"Printify catalog":
        /\/shops\/\d+\/products\/[a-f0-9]+/.test(path)?"your hidden DO NOT PRINT price-check product in Printify":
        /\/shops\/\d+\/products/.test(path)?"your Printify product list":"Printify";
      last="Supplier response HTTP "+r.status+" while reading "+what;
      if(![429,500,502,503,504].includes(r.status))break;
      const wait=Number(r.headers.get("retry-after"));
      await new Promise(resolve=>setTimeout(resolve,
        Number.isFinite(wait)&&wait>0?Math.min(wait,20)*1000:2500*(attempt+1)));
    }catch(e){
      last=e instanceof Error?e.message:last;
      await new Promise(resolve=>setTimeout(resolve,2000*(attempt+1)));
    }
  }
  throw Error(last);
}
async function optionalShipping(path:string):Promise<Rates|null>{
  try{return await get<Rates>(path);}catch(error){
    // A supplier simply may not offer one of the two methods. However,
    // throttle errors or supplier outages must be RETRIED, not reported
    // as an unavailable product.
    if(error instanceof Error&&/HTTP (400|404)(?:\D|$)/.test(error.message))return null;
    throw error;
  }
}
async function inventory(){
  const {shopId}=getPrintifyConfig();
  const path="/v1/shops/"+shopId+"/products.json?page=";
  // Owner 12/28: Printify answers HTTP 500 on big pages of this large shop
  // ("while reading your Printify product list"), so fall back to smaller pages.
  let records:NonNullable<Listing["data"]>=[];
  let lastError:unknown=null;
  for(const limit of [50,20,10]){
    try{
      const first=await get<Listing>(path+"1&limit="+limit);
      const last=first.last_page??0;
      if(!Array.isArray(first.data)||!Number.isSafeInteger(last)||
         last<1||last>MAX_PRINTIFY_PAGES*(50/limit))throw Error("Supplier shop inventory is incomplete.");
      const got=[...first.data];
      for(let i=2;i<=last;i+=6){
        const pages=await Promise.all(Array.from({length:Math.min(6,last-i+1)},
          (_,j)=>get<Listing>(path+(i+j)+"&limit="+limit)));
        if(pages.some(p=>!Array.isArray(p.data)||p.last_page!==last))
          throw Error("Supplier inventory changed between pages.");
        for(const p of pages)got.push(...p.data!);
      }
      records=got;lastError=null;break;
    }catch(e){lastError=e;}
  }
  if(lastError)throw lastError;
  const matched=records.flatMap(p=>{
    if(p.visible!==false||typeof p.id!=="string"||
       !/^[a-zA-Z0-9]{12,64}$/.test(p.id)||
       !p.title?.startsWith(PREFIX))return [];
    const body=p.title.slice(PREFIX.length);
    const match=/^([0-9]+)-([0-9]+) — (.+)$/.exec(body);
    if(!match)return [];
    const blueprintId=Number(match[1]),providerId=Number(match[2]),title=match[3];
    if(!Number.isSafeInteger(blueprintId)||!Number.isSafeInteger(providerId)||
       p.blueprint_id!==blueprintId||p.print_provider_id!==providerId)return [];
    const q=quoteFor(blueprintId,title);
    if(!q||q.title!==title)return [];
    return [{id:p.id,blueprintId,providerId,title}];
  });
  const grouped=new Map<number,Entry[]>();
  for(const r of matched)grouped.set(r.blueprintId,[...(grouped.get(r.blueprintId)??[]),r]);
  // Conflicting unpublished records are never assigned to a customer item.
  return matched.filter(x=>grouped.get(x.blueprintId)?.length===1)
    .sort((a,b)=>a.blueprintId-b.blueprintId);
}
/** The artwork bucket intentionally accepts images only. Price JSON must
 * live in its own nonpublic bucket, never mislabelled as a PNG.
 */
async function ensurePrivatePricingBucket(admin:SupabaseClient){
  const {data,error}=await admin.storage.getBucket(BUCKET);
  if(!error&&data){
    if(data.public)throw Error("Internal pricing bucket cannot be public.");
    return;
  }
  const {error:createError}=await admin.storage.createBucket(BUCKET,{
    public:false,allowedMimeTypes:["application/json"],fileSizeLimit:5242880
  });
  if(createError&&!/already exists|duplicate/i.test(createError.message))
    throw Error("Could not prepare private price storage: "+createError.message.slice(0,160));
}
async function readStorage<T>(_admin:SupabaseClient,file:string):Promise<T|null>{
  // A fixed object key is overwritten after each batch. Fetch the private
  // object with a distinct query to avoid stale CDN reads losing progress.
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!service)throw Error("Private price storage credentials unavailable.");
  const key=file.split("/").map(encodeURIComponent).join("/");
  const endpoint=url.replace(/\/$/,"")+"/storage/v1/object/authenticated/"+
    BUCKET+"/"+key+"?recovery_revision="+Date.now()+"-"+Math.random().toString(36).slice(2);
  const r=await fetch(endpoint,{method:"GET",headers:{
    apikey:service,Authorization:"Bearer "+service,
    "Cache-Control":"no-cache",Pragma:"no-cache"
  },cache:"no-store",signal:AbortSignal.timeout(14000)});
  if(r.status===404)return null;
  if(!r.ok)throw Error("Private price storage read HTTP "+r.status);
  try{return await r.json() as T;}catch{throw Error("Private price JSON record is invalid.");}
}
async function save(admin:SupabaseClient,file:string,data:unknown){
  const {error}=await admin.storage.from(BUCKET).upload(file,
    new Blob([JSON.stringify(data)],{type:"application/json"}),
    {upsert:true,cacheControl:"0",contentType:"application/json"});
  if(error)throw Error("Private cost recovery storage is unavailable: "+error.message.slice(0,160));
}
type Diag={templateVariants:number;enabledBefore:number;printAreaBefore:number;
  added:number;priced:number;listedAdded?:number;printAreaDetail?:string};
async function recoverOne(
  entry:Entry,hold:(reason:string)=>void=()=>{},diag?:Diag
):Promise<{item:PublicItem;review:Review}|null>{
  const {shopId}=getPrintifyConfig();
  await requireUSPrintifyProvider(entry.providerId);
  const base="/v1/catalog/blueprints/"+entry.blueprintId+
    "/print_providers/"+entry.providerId;
  const shippingBase="/v2/catalog/blueprints/"+entry.blueprintId+
    "/print_providers/"+entry.providerId+"/shipping/";
  let [record,variants,eco,std]=await Promise.all([
    get<Product>("/v1/shops/"+shopId+"/products/"+entry.id+".json"),
    get<CatalogVariant[]|{variants?:CatalogVariant[]}>(base+"/variants.json"),
    optionalShipping(shippingBase+"economy.json"),
    optionalShipping(shippingBase+"standard.json")
  ]);
  if(record.id!==entry.id||record.visible!==false||
     record.blueprint_id!==entry.blueprintId||
     record.print_provider_id!==entry.providerId||
     record.title!==PREFIX+entry.blueprintId+"-"+entry.providerId+" — "+entry.title){
    hold("SUPPLIER_TEMPLATE_MISMATCH");return null;
  }
  const q=quoteFor(entry.blueprintId,entry.title);
  if(!q||q.title!==entry.title||!valid(q.retailCents,599)||
     q.retailCents%100!==99){hold("FIXED_QUOTE_UNAVAILABLE");return null;}
  const allVariants=Array.isArray(variants)?variants:variants.variants??[];
  const shipping=new Map<string,number>();
  for(const [method,rows] of [["economy",eco],["standard",std]] as const){
    for(const row of rows?.data??[]){
      const a=row.attributes,p=a?.shippingCost?.firstItem;
      if(a?.shippingType!==method||a.country?.code!=="US"||
         p?.currency!=="USD"||!valid(a.variantId,1)||!valid(p.amount))continue;
      const key=method+":"+a.variantId;
      shipping.set(key,Math.max(shipping.get(key)??0,p.amount));
    }
  }
  // Some private cost records were created printing ONLY a neck label (or
  // inside label). A shirt can't be sold that way, so switch those print
  // groups to the FRONT (same DO NOT PRINT placeholder art), then re-read the
  // record so every cost reflects front printing. Never published/ordered.
  {
    const label=(pos?:string)=>!!pos&&/^(?:neck|inside_label|neck_label|label)/.test(pos);
    const offersFront=new Set(allVariants.filter(v=>(v.placeholders??[]).some(p=>
      p.position==="front"&&valid(p.width,100)&&valid(p.height,100))).map(v=>v.id));
    const groups=record.print_areas??[];
    const fix=groups.map(g=>(g.placeholders??[]).length>0&&
      (g.placeholders??[]).every(p=>label(p.position))&&
      (g.variant_ids??[]).length>0&&(g.variant_ids??[]).every(id=>offersFront.has(id)));
    if(fix.some(Boolean)){
      const {token}=getPrintifyConfig();
      const put=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products/"+entry.id+".json",{
        method:"PUT",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
        body:JSON.stringify({
          variants:(record.variants??[]).map(v=>({id:v.id,
            price:valid(v.price,1)?v.price:19999,is_enabled:v.is_enabled===true})),
          print_areas:groups.map((g,i)=>{
            const images=(g.placeholders??[]).flatMap(p=>p.images??[]).slice(0,1)
              .map(im=>({id:im.id,x:0.5,y:0.5,scale:1,angle:0}));
            return {variant_ids:g.variant_ids,
              ...(typeof g.background==="string"?{background:g.background}:{}),
              placeholders:fix[i]&&images.length?[{position:"front",images}]:
                (g.placeholders??[]).map(p=>({position:p.position,
                  ...(p.decoration_method?{decoration_method:p.decoration_method}:{}),
                  images:(p.images??[]).map(im=>({id:im.id,x:im.x,y:im.y,scale:im.scale,angle:im.angle}))}))};
          })
        }),
        signal:AbortSignal.timeout(25000)
      });
      if(!put.ok)throw Error("Switching private record to front print HTTP "+put.status+": "+
        (await put.text().catch(()=>"")).replace(/\s+/g," ").slice(0,110));
      record=await get<Product>("/v1/shops/"+shopId+"/products/"+entry.id+".json");
      if(record.visible!==false)throw Error("Private record visibility changed; stopped.");
    }
  }
  // Templates first made with a few sample options may not list the other
  // sizes/colors at all. Ask Printify to add every available, U.S.-shippable
  // option to this hidden DO NOT PRINT record (same placeholder art, within
  // Printify's 100-enabled limit), then read it again so each one gets its
  // real cost. Never published, ordered or charged.
  {
    const listed=new Set((record.variants??[]).map(v=>v.id));
    const enabledNow=(record.variants??[]).filter(v=>v.is_enabled===true).length;
    const groups:TemplateArea[]=(record.print_areas??[]).map(a=>({...a,
      variant_ids:[...(a.variant_ids??[])]}));
    const addIds:number[]=[];
    for(const v of allVariants){
      if(addIds.length>=MAX_ENABLED_VARIANTS-enabledNow)break;
      if(listed.has(v.id)||v.is_available===false)continue;
      if(!shipping.has("economy:"+v.id)&&!shipping.has("standard:"+v.id))continue;
      const positions=new Set((v.placeholders??[]).filter(p=>
        typeof p.position==="string"&&/^[a-z_]{1,40}$/.test(p.position)&&
        valid(p.width,100)&&valid(p.height,100)).map(p=>p.position as string));
      const index=groups.findIndex(a=>(a.placeholders??[]).length>0&&
        (a.placeholders??[]).every(p=>typeof p.position==="string"&&positions.has(p.position)&&
          Array.isArray(p.images)&&p.images.length>0&&
          p.images.every(im=>typeof im.id==="string"&&im.id.length>0)));
      if(index<0)continue;
      groups[index].variant_ids!.push(v.id);addIds.push(v.id);
    }
    if(addIds.length){
      const {token}=getPrintifyConfig();
      const put=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products/"+entry.id+".json",{
        method:"PUT",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
        body:JSON.stringify({
          variants:[...(record.variants??[]).map(v=>({id:v.id,
            price:valid(v.price,1)?v.price:19999,is_enabled:v.is_enabled===true})),
            ...addIds.map(id=>({id,price:19999,is_enabled:true}))],
          print_areas:groups.map(area=>({variant_ids:area.variant_ids,
            ...(typeof area.background==="string"?{background:area.background}:{}),
            placeholders:(area.placeholders??[]).map(p=>({position:p.position,
              ...(p.decoration_method?{decoration_method:p.decoration_method}:{}),
              images:(p.images??[]).map(im=>({id:im.id,x:im.x,y:im.y,scale:im.scale,angle:im.angle}))}))}))
        }),
        signal:AbortSignal.timeout(25000)
      });
      if(!put.ok)throw Error("Adding sizes/colors to private record HTTP "+put.status+": "+
        (await put.text().catch(()=>"")).replace(/\s+/g," ").slice(0,110));
      record=await get<Product>("/v1/shops/"+shopId+"/products/"+entry.id+".json");
      if(record.visible!==false)throw Error("Private record visibility changed; stopped.");
      if(diag)diag.listedAdded=addIds.length;
    }
  }
  // Older private cost templates listed only the first options in their
  // print areas, so every other size/color was rejected as "no print area"
  // even though Printify reports its real cost. Attach each available,
  // costed variant to an existing template print-area group whose every
  // panel also exists on that variant's catalog placeholders. The same
  // DO NOT PRINT placeholder art is reused; nothing is published or ordered.
  const areas:TemplateArea[]=(record.print_areas??[]).map(a=>({...a,
    variant_ids:[...(a.variant_ids??[])]}));
  const covered=new Set(areas.flatMap(a=>a.variant_ids??[]));
  if(diag){diag.templateVariants=(record.variants??[]).length;
    diag.enabledBefore=(record.variants??[]).filter(v=>v.is_enabled===true).length;
    diag.printAreaBefore=covered.size;}
  const added=new Map<number,number>();
  for(const v of record.variants??[]){
    if(covered.has(v.id)||v.is_available===false||!valid(v.cost,1))continue;
    const match=allVariants.filter(x=>x.id===v.id&&x.is_available!==false);
    if(match.length!==1)continue;
    const positions=new Set((match[0].placeholders??[]).filter(p=>
      typeof p.position==="string"&&/^[a-z_]{1,40}$/.test(p.position)&&
      valid(p.width,100)&&valid(p.height,100)).map(p=>p.position as string));
    const index=areas.findIndex(a=>(a.placeholders??[]).length>0&&
      (a.placeholders??[]).every(p=>typeof p.position==="string"&&positions.has(p.position)&&
        Array.isArray(p.images)&&p.images.length>0&&
        p.images.every(im=>typeof im.id==="string"&&im.id.length>0)));
    if(index<0)continue;
    areas[index].variant_ids!.push(v.id);
    added.set(v.id,index);
  }
  const templateAreas=areas;
  const samples:Sample[]=[];
  const reasons={unavailable:0,printArea:0,shipping:0,contribution:0};
  for(const v of record.variants??[]){
    if(v.is_available===false||!valid(v.cost,1)){
      reasons.unavailable++;continue;
    }
    const match=allVariants.filter(x=>x.id===v.id&&x.is_available!==false);
    if(match.length!==1){reasons.unavailable++;continue;}
    const validAreas=(match[0].placeholders??[]).filter(a=>
      typeof a.position==="string"&&/^[a-z_]{1,40}$/.test(a.position)&&
      valid(a.width,100)&&valid(a.height,100));
    // Optional back/neck panels are NOT required. Release only a single
    // verified print placement already used by the unpublished cost record.
    const templatePositions=new Set(templateAreas
      .filter(area=>area.variant_ids?.includes(v.id))
      .flatMap(area=>area.placeholders??[])
      .map(p=>p.position).filter((p):p is string=>typeof p==="string"));
    const isGarment=/\b(?:tee|t-shirt|shirt|hoodie|polo|jersey|sweatshirt|sweater|tank|bodysuit|onesie|raglan|pullover|jacket|coat|vest|shorts|pants|joggers?|leggings|sweatpants|crewneck|zip|fleece|dress|skirt|romper|pajamas?|windbreaker|poncho|cardigan|top|bib)\b/i
      .test(entry.title);
    // Multi-page products (calendars, books) need different artwork per
    // page; one customer design can't fill them, so they stay on hold.
    const multiPage=/\b(?:calendar|book)\b/i.test(entry.title);
    const usable=validAreas.filter(a=>templatePositions.has(a.position!)&&
      !/^(?:neck|inside_label|neck_label|label)/.test(a.position!));
    const areaOf=(x:{width?:number;height?:number})=>(x.width??0)*(x.height??0);
    // Primary panel: "front" when it exists, otherwise the largest front-ish
    // panel, otherwise the largest panel the cost record already prints.
    const primary=usable.find(x=>x.position==="front")??
      [...usable].filter(x=>/front/.test(x.position!)).sort((x,y)=>areaOf(y)-areaOf(x))[0]??
      // No front: a chest spot (left first), never the back or a sleeve
      // when the front of the item can be printed (owner, 12/18).
      usable.find(x=>/left_?chest|chest_?left/.test(x.position!))??
      usable.find(x=>/chest/.test(x.position!))??
      [...usable].filter(x=>!/back|sleeve/.test(x.position!)).sort((x,y)=>areaOf(y)-areaOf(x))[0]??
      [...usable].sort((x,y)=>areaOf(y)-areaOf(x))[0];
    let printable:typeof usable=[];
    if(primary&&!multiPage){
      // Same-size panels (e.g. both sides of an ornament or tote) repeat the
      // same design; otherwise print the customer's design on the primary
      // panel only. Fewer printed panels never cost more than the private
      // cost record, so the $5 floor still holds.
      const same=!isGarment&&usable.length<=8&&usable.every(x=>x.width===primary.width&&
        x.height===primary.height&&x.decoration_method===primary.decoration_method);
      printable=same?[primary,...usable.filter(x=>x!==primary)]:[primary];
    }
    const a=printable[0];
    if(!a){
      if(diag&&!diag.printAreaDetail)diag.printAreaDetail=
        "record prints ["+[...templatePositions].join(",")+"]; catalog offers ["+
        (match[0].placeholders??[]).map(p=>p.position+" "+p.width+"x"+p.height).join(", ")+"]"+
        (multiPage?"; multi-page product":"");
      reasons.printArea++;continue;
    }
    const economy=shipping.get("economy:"+v.id);
    const standard=shipping.get("standard:"+v.id);
    // Use the least expensive *verified* basic U.S. shipping method.
    // Some Printify providers publish standard cheaper than economy.
    // Never change the fixed customer price to compensate; the owner’s
    // minimum $5 contribution must still pass at the selected rate.
    const method=economy!==undefined&&
      (standard===undefined||economy<=standard)?"economy":
      standard!==undefined?"standard":null;
    const ship=method==="economy"?economy:method==="standard"?standard:undefined;
    if(!method||ship===undefined){reasons.shipping++;continue;}
    // An older product's option that was already for sale keeps the exact
    // price customers were charged (never raised or lowered here).
    const kept=legacyStyle(entry.blueprintId)?.providerId===entry.providerId?
      NOV_LEGACY_PRICES[v.id]:undefined;
    const keptRetail=kept?.display??(kept?.item!==undefined?roundMerchTotalTo99(kept.item,ship):undefined);
    const keeping=keptRetail!==undefined&&keptRetail>=599&&keptRetail%100===99;
    const retail=keeping?keptRetail!:fiveDollarRetail(q.retailCents,v.cost,ship);
    const fee=Math.ceil(retail*0.029)+30;
    const contribution=retail-v.cost-ship-fee-100;
    // Owner decision (12/16): an older product moves at the price customers
    // already pay, even under the $5 target, but never at a loss.
    // New options still need the full $5.
    const floor=keeping?0:500;
    if(!Number.isFinite(contribution)||contribution<floor){reasons.contribution++;continue;}
    samples.push({variantId:v.id,option:match[0].title??"Printable option",
      manufacturingCostCents:v.cost,basicUSShippingCents:ship,
      proposedRetailCents:retail,modeledContributionCents:contribution,
      basicShippingMethod:method,printPosition:a.position!,
      printWidth:a.width!,printHeight:a.height!,
      decorationMethod:a.decoration_method??null});
  }
  if(!samples.length){
    hold(reasons.contribution?"BELOW_FIXED_PRICE_CONTRIBUTION":
      reasons.shipping?"US_SHIPPING_UNAVAILABLE":
      reasons.printArea?"PRINT_AREA_UNSUPPORTED":
      "SUPPLIER_VARIANTS_UNAVAILABLE");
    return null;
  }
  // Enable only variants with verified cost, shipping and print areas, within
  // Printify's 100-enabled-variant limit (already-enabled variants first).
  // This updates the private cost template only; never publishes or orders it.
  const alreadyEnabled=new Set((record.variants??[]).filter(v=>v.is_enabled===true).map(v=>v.id));
  let room=MAX_ENABLED_VARIANTS-alreadyEnabled.size;
  const eligible=new Set<number>();
  for(const s of samples){
    if(alreadyEnabled.has(s.variantId)){eligible.add(s.variantId);continue;}
    if(room>0){eligible.add(s.variantId);room--;}
  }
  for(let i=samples.length-1;i>=0;i--)
    if(!eligible.has(samples[i].variantId))samples.splice(i,1);
  if(!samples.length){hold("SUPPLIER_VARIANT_LIMIT");return null;}
  const disabled=(record.variants??[]).filter(v=>eligible.has(v.id)&&v.is_enabled!==true);
  const newAreaIds=[...added.keys()].filter(id=>eligible.has(id));
  if(diag){diag.added=newAreaIds.length;diag.priced=samples.length;}
  if(disabled.length||newAreaIds.length){
    const {token}=getPrintifyConfig();
    const keep=new Set(newAreaIds);
    const printAreas=newAreaIds.length?(record.print_areas??[]).map((area,i)=>({
      variant_ids:[...(area.variant_ids??[]),
        ...[...added.entries()].filter(([id,idx])=>idx===i&&keep.has(id)).map(([id])=>id)],
      ...(typeof area.background==="string"?{background:area.background}:{}),
      placeholders:(area.placeholders??[]).map(p=>({position:p.position,
        ...(p.decoration_method?{decoration_method:p.decoration_method}:{}),
        images:(p.images??[]).map(im=>({id:im.id,x:im.x,y:im.y,scale:im.scale,angle:im.angle}))}))
    })):undefined;
    const updated=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products/"+entry.id+".json",{
      method:"PUT",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({
        // Keep each template's internal placeholder price (never a customer price).
        variants:(record.variants??[]).map(v=>({id:v.id,
          price:valid(v.price,1)?v.price:19999,
          is_enabled:v.is_enabled===true||eligible.has(v.id)})),
        ...(printAreas?{print_areas:printAreas}:{})
      }),
      signal:AbortSignal.timeout(20000)
    });
    if(!updated.ok)throw Error("Private template variant update HTTP "+updated.status+": "+
      (await updated.text().catch(()=>"")).replace(/\s+/g," ").slice(0,110));
    const verified=await get<Product>("/v1/shops/"+shopId+"/products/"+entry.id+".json");
    const verifiedAreaIds=new Set((verified.print_areas??[]).flatMap(a=>a.variant_ids??[]));
    if(verified.visible!==false||
       disabled.some(v=>!verified.variants?.some(x=>x.id===v.id&&x.is_enabled===true))||
       newAreaIds.some(id=>!verifiedAreaIds.has(id)))
      throw Error("Private template variant enablement not verified.");
  }
  const p=publicByBlueprint.get(entry.blueprintId);
  const legacy=p?undefined:legacyStyle(entry.blueprintId);
  let legacyImage=legacy?.image??"";
  if(legacy&&!legacyImage){
    // Older products may have no saved supplier photo: use Printify's own.
    const bp=await get<{images?:unknown}>("/v1/catalog/blueprints/"+entry.blueprintId+".json").catch(()=>null);
    const first=Array.isArray(bp?.images)?bp!.images.find(x=>typeof x==="string"&&/^https:\/\/images\.printify\.com\//.test(x)):undefined;
    legacyImage=typeof first==="string"?first:"";
  }
  const item:PublicItem=p?{...p}:{blueprintId:entry.blueprintId,title:entry.title,
    category:"Accessories",brand:"",image:legacyImage};
  return{item,review:{
    blueprintId:entry.blueprintId,title:entry.title,
    providerId:entry.providerId,providerName:"Verified U.S. Printify provider",
    hiddenCostRecordId:entry.id,status:"PRICE_PROPOSAL_READY",samples
  }};
}
async function register(admin:SupabaseClient,
  rows:Array<{item:PublicItem;review:Review}>){
  if(!rows.length)return{registered:0,held:0};
  const {data:mouse,error:mouseErr}=await admin.from("products")
    .select("seller_id").eq("id","7967c4b3-75ce-47a5-b21d-263c6298d794").single();
  const sellerId=(mouse as {seller_id?:unknown}|null)?.seller_id;
  if(mouseErr||typeof sellerId!=="string"||!sellerId)
    throw Error("Store seller registration is unavailable.");
  const {data:existing,error}=await admin.from("products")
    .select("id,title,price,status").eq("seller_id",sellerId);
  if(error||!existing)throw Error("Existing merchandise listings could not be read.");
  const existingRows=existing as unknown as Array<{
    id:string;title:string;price:number;status:string
  }>;
  const titles=new Map<string,typeof existingRows>();
  for(const v of existingRows)titles.set(v.title,[...(titles.get(v.title)??[]),v]);
  let registered=0,held=0;
  for(const {item,review} of rows){
    const base=Math.min(...review.samples.map(s=>
      s.proposedRetailCents-s.basicUSShippingCents));
    const matches=titles.get(item.title)??[];
    if(!valid(base,100)||matches.length>1){held++;continue;}
    if(matches.length===1){
      const e=matches[0];
      if(e.status==="active"&&Number.isFinite(Number(e.price))&&Number(e.price)>=1){registered++;continue;}
      if(Math.round(Number(e.price)*100)!==base){held++;continue;}
      if(e.status!=="draft"){held++;continue;}
      const {data,error:upErr}=await admin.from("products")
        .update({status:"active"}).eq("id",e.id).eq("status","draft").select("id");
      if(upErr||data?.length!==1){held++;continue;}
      registered++;continue;
    }
    const {data,error:inErr}=await admin.from("products").insert({
      seller_id:sellerId,title:item.title,category:item.category,
      price:base/100,status:"active"
    }).select("id");
    if(inErr||data?.length!==1){held++;continue;}
    registered++;
    titles.set(item.title,[{id:(data[0] as {id:string}).id,
      title:item.title,price:base/100,status:"active"}]);
  }
  return {registered,held};
}
export async function POST(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!url||!anon||!owner||!token)return response({error:"Not authorized"},401);
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);
  if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
    return response({error:"Not authorized"},401);
  return recover(request);
}
export async function GET(request:Request){
  if(!authorized(request))return response({error:"Not authorized"},401);
  return recover(request);
}
async function recover(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)return response({error:"Private shop storage unavailable"},503);
  const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  try{
    await ensurePrivatePricingBucket(admin);
    if(new URL(request.url).searchParams.get("registerSaved")==="yes"){
      const recovered=await readStorage<Recover>(admin,OUTPUT);
      const owner=await readStorage<Recover>(admin,"internal/owner-pricing/expansion-288.json");
      const rows=new Map<number,{item:PublicItem;review:Review}>();
      for(const snapshot of [recovered,owner]){
        if(!snapshot||!Array.isArray(snapshot.items)||!snapshot.priceReviews)continue;
        for(const item of snapshot.items){
          const review=snapshot.priceReviews[String(item.blueprintId)];
          if(review?.status!=="PRICE_PROPOSAL_READY"||review.title!==item.title||
            review.blueprintId!==item.blueprintId||!valid(review.providerId,1)||
            !/^[a-zA-Z0-9]{12,64}$/.test(review.hiddenCostRecordId)||
            !Array.isArray(review.samples)||!review.samples.length||
            !review.samples.every(v=>valid(v.proposedRetailCents,599)&&v.proposedRetailCents%100===99&&
              valid(v.manufacturingCostCents,1)&&valid(v.basicUSShippingCents)&&
              valid(v.printWidth,100)&&valid(v.printHeight,100)&&
              /^(economy|standard)$/.test(v.basicShippingMethod)))continue;
          rows.set(item.blueprintId,{item,review});
        }
      }
      const result=await register(admin,[...rows.values()]);
      return response({success:true,savedStyles:rows.size,...result,complete:true,
        ordersCreated:0,customerCharges:0,customerPricesChanged:0});
    }
    let idx=await readStorage<{records:Entry[]}>(admin,INDEX);
    if(!idx||!Array.isArray(idx.records)){
      idx={records:await inventory()};
      await save(admin,INDEX,idx);
    }
    const previous=await readStorage<Recover>(admin,OUTPUT);
    const saved:Recover=previous?.kind==="NOVEA_AUTO_RECOVERED_EXACT_COST"?
      previous:{kind:"NOVEA_AUTO_RECOVERED_EXACT_COST",checkoutApproved:false,
        items:[],priceReviews:{},cursor:0,totalRecords:idx.records.length,
        updatedAt:new Date().toISOString(),registered:0,held:0};
    // Authenticated restart retries supplier reads without deleting any
    // recovered prices or pre-existing active catalog listings.
    const params=new URL(request.url).searchParams;
    // v3: re-read every private template once to attach every available
    // size/color to its print area and price each new option at $5+.
    if(saved.fullVariantRecoveryVersion!=="all-variants-v5-primary-panel"){
      saved.cursor=0;
      saved.fullVariantRecoveryVersion="all-variants-v5-primary-panel";
    }
    const seek=Number(params.get("seek"));
    const cursor=params.has("seek")&&Number.isSafeInteger(seek)&&seek>=0&&
      seek<=idx.records.length?seek:params.get("restart")==="yes"?0:saved.cursor;
    const limit=Math.min(100,Math.max(1,Number(params.get("limit"))||100));
    // Previous batches hit Printify HTTP 429. Treat any unmatched supplier
    // template as needing one more paced check; never silently call the
    // whole catalog complete while eligible prices are still unresolved.
    const retry=new Set<number>(Array.isArray(saved.retryIds)?saved.retryIds:
      idx.records.filter(e=>!saved.priceReviews[String(e.blueprintId)])
        .map(e=>e.blueprintId));
    const retryUnqualified=params.get("retryUnqualified")==="yes"&&
      params.get("layoutRecheck")==="shared-multi-v2";
    const layoutRecheck=params.get("layoutRecheck")==="shared-multi-v2";
    if(retryUnqualified&&cursor>=idx.records.length&&
       (saved.heldRecheckStarted!==true||
        layoutRecheck&&saved.layoutRecheckVersion!=="shared-multi-v2")){
      // Revisit previously held supplier candidates ONCE after the layout
      // correction, without touching existing fixed retail or purchases.
      for(const entry of idx.records)
        if(!saved.priceReviews[String(entry.blueprintId)])
          retry.add(entry.blueprintId);
      saved.heldRecheckStarted=true;
      if(layoutRecheck)saved.layoutRecheckVersion="shared-multi-v2";
    }
    const mergeReady=(list:Array<{item:PublicItem;review:Review}>)=>{
      for(const {item,review} of list){
        saved.items=saved.items.filter(p=>p.blueprintId!==item.blueprintId);
        saved.items.push(item);
        const prior=saved.priceReviews[String(item.blueprintId)];
        if(prior&&prior.providerId===review.providerId&&prior.hiddenCostRecordId===review.hiddenCostRecordId){
          const merged=new Map(prior.samples.map(v=>[v.variantId,v]));
          for(const v of review.samples)if(!merged.has(v.variantId)){
            const minimum=Math.ceil((v.manufacturingCostCents+v.basicUSShippingCents+630)/0.971);
            // Never change an older product's already-approved price.
            const retail=NOV_LEGACY_PRICES[v.variantId]&&legacyStyle(item.blueprintId)?v.proposedRetailCents:
              Math.max(v.proposedRetailCents,Math.ceil((minimum+1)/100)*100-1);
            merged.set(v.variantId,{...v,proposedRetailCents:retail,modeledContributionCents:retail-v.manufacturingCostCents-v.basicUSShippingCents-Math.ceil(retail*.029)-130});
          }
          review.samples=[...merged.values()];
        }
        saved.priceReviews[String(item.blueprintId)]=review;
      }
    };
    const registerAll=()=>register(admin,saved.items.flatMap(item=>{
      const review=saved.priceReviews[String(item.blueprintId)];
      return review?.status==="PRICE_PROPOSAL_READY"&&review.title===item.title&&
        review.blueprintId===item.blueprintId&&Array.isArray(review.samples)&&review.samples.length
        ?[{item,review}]:[];
    }));
    // Owner "Fix this product": re-read ONE product's private cost record(s)
    // now, add every available size/color, and report exactly what happened.
    if(params.has("blueprintId")){
      const only=Number(params.get("blueprintId"));
      if(!Number.isSafeInteger(only)||only<=0)return response({error:"Invalid product"},400);
      // Always re-read the shop for a single fix, so a deleted record is
      // dropped (and rebuilt by the owner tool) and a new one is found.
      // Owner 12/28: Printify keeps answering HTTP 500 on its full product
      // list. If the full read fails, use the last saved list for this one
      // product instead of stopping.
      try{idx={records:await inventory()};await save(admin,INDEX,idx);}
      catch(error){
        if(!idx?.records?.some(e=>e.blueprintId===only))throw error;
      }
      const entries=idx.records.filter(e=>e.blueprintId===only);
      if(!entries.length)return response({success:true,single:true,found:false,reports:[],
        ordersCreated:0});
      const reports:Array<Diag&{held:string[];ok:boolean;error?:string}>=[];
      for(const entry of entries){
        const diag:Diag={templateVariants:0,enabledBefore:0,printAreaBefore:0,added:0,priced:0};
        const held:string[]=[];
        try{
          const result=await recoverOne(entry,reason=>held.push(reason),diag);
          if(result){mergeReady([result]);retry.delete(entry.blueprintId);}
          reports.push({...diag,held,ok:!!result});
        }catch(err){
          reports.push({...diag,held,ok:false,
            error:err instanceof Error?err.message.slice(0,200):"Supplier check failed"});
        }
      }
      const released=await registerAll();
      const review=saved.priceReviews[String(only)];
      saved.retryIds=[...retry];saved.updatedAt=new Date().toISOString();
      await save(admin,OUTPUT,saved);
      return response({success:true,single:true,found:true,reports,
        optionsOnSale:review?.status==="PRICE_PROPOSAL_READY"?review.samples.length:0,
        registered:released.registered,held:released.held,
        ordersCreated:0,customerCharges:0,customerPricesChanged:0});
    }
    const retryMode=cursor>=idx.records.length&&retry.size>0;
    const subset=retryMode?idx.records.filter(e=>retry.has(e.blueprintId))
      .slice(0,Math.min(limit,12)):idx.records.slice(cursor,cursor+limit);
    let offset=0,ready:Array<{item:PublicItem;review:Review}>=[];
    let notQualified=0,readErrors=0;
    const heldReasons:Record<string,number>={};
    const errorSamples:Array<{blueprintId:number;reason:string}>=[];
    const workers=Array.from({length:Math.min(retryMode?1:2,subset.length)},async()=>{
      while(offset<subset.length){
        const entry=subset[offset++];
        try{
          const result=await recoverOne(entry,reason=>{
            heldReasons[reason]=(heldReasons[reason]??0)+1;
          });
          if(result)ready.push(result);
          else notQualified++;
          retry.delete(entry.blueprintId);
        }catch(err){
          readErrors++;
          retry.delete(entry.blueprintId);
          // A deleted private cost record (HTTP 404) will never come back:
          // stop retrying it instead of looping on it forever.
          if(!(err instanceof Error&&/HTTP 404(?:\D|$)/.test(err.message)))
            retry.add(entry.blueprintId);
          if(errorSamples.length<12)errorSamples.push({blueprintId:entry.blueprintId,
            reason:err instanceof Error?err.message.slice(0,130):"Supplier lookup failed"});
          console.warn("NOVÉA recovered supplier cost held",entry.blueprintId,
            err instanceof Error?err.message:"Supplier check failed");
        }
        if(offset<subset.length)await new Promise(resolve=>
          setTimeout(resolve,retryMode?1800:750));
      }
    });
    await Promise.all(workers);
    mergeReady(ready);
    // Reconcile previously recovered exact-price records as well as new batches.
    const registrationRows=saved.items.flatMap(item=>{
      const review=saved.priceReviews[String(item.blueprintId)];
      return review?.status==="PRICE_PROPOSAL_READY"&&review.title===item.title&&
        review.blueprintId===item.blueprintId&&Array.isArray(review.samples)&&review.samples.length
        ?[{item,review}]:[];
    });
    const released=await register(admin,registrationRows);
    saved.cursor=retryMode?Math.max(saved.cursor,idx.records.length):
      params.has("seek")?Math.max(saved.cursor,cursor+subset.length):cursor+subset.length;
    saved.retryIds=[...retry];
    saved.totalRecords=idx.records.length;
    saved.updatedAt=new Date().toISOString();
    saved.registered+=released.registered;
    saved.held+=released.held;
    await save(admin,OUTPUT,saved);
    return response({success:true,processed:subset.length,ready:ready.length,
      registered:released.registered,held:released.held,
      notQualified,readErrors,errorSamples,heldReasons,
      recoveredTotal:saved.items.length,position:saved.cursor,
      total:saved.totalRecords,pendingRetry:saved.retryIds.length,
      complete:saved.cursor>=saved.totalRecords&&saved.retryIds.length===0,
      ordersCreated:0,customerCharges:0,customerPricesChanged:0,
      customerListingsRemoved:0});
  }catch(err){
    console.warn("NOVÉA recovery error",err instanceof Error?err.message:"Unknown");
    // This endpoint accepts only a private recovery credential or the
    // Vercel cron signature, never a shopper request.
    return response({error:"Supplier recovery could not complete this batch.",
      detail:err instanceof Error?err.message.slice(0,180):"Unknown supplier failure"},503);
  }
}

