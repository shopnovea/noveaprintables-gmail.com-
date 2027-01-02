import "server-only";
import {customerSpotRule,duplexRule,DUPLEX_SPOT} from "./merch-product-type";
import {getPrintifyConfig} from "./printify";
import {requireUSPrintifyProvider} from "./us-supplier-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {readPriceOverrides,overrideCents} from "./price-overrides";

type Sample={
  variantId:number;option:string;manufacturingCostCents:number;
  basicUSShippingCents:number;proposedRetailCents:number;
  modeledContributionCents:number;
  basicShippingMethod?:"economy"|"standard"|null;
  printPosition?:string|null;printWidth?:number|null;printHeight?:number|null;
  decorationMethod?:string|null;
  /** Owner 12/23: rugs — price shown WITHOUT shipping; shopper pays shipping at checkout. */
  shopperPaysShipping?:boolean;
};
/** Owner 12/23: all rug sizes show the price before shipping, rounded DOWN to .99,
 * and the real U.S. shipping is added at checkout. */
export function isNoFreeShippingTitle(title:string){return /\brugs?\b/i.test(title);}
function down99(c:number){return Math.floor((c+1)/100)*100-1;}
type Review={blueprintId:number;title:string;providerId:number;providerName:string;
 status:string;hiddenCostRecordId?:string|null;samples:Sample[];
 registeredBasePriceCents?:number};
type Style={blueprintId:number;title:string;category:string;brand:string;image:string};
type Snapshot={kind:string;checkoutApproved:false;
 items:Style[];priceReviews:Record<string,Review>;hiddenItems?:Style[]};
const PRICE_PATH="internal/owner-pricing/expansion-288.json";
const COST_PREFIX="NOVÉA INTERNAL 288 COST DO NOT PRINT — ";
let cached:{until:number;result:Snapshot|null}|null=null;
let lastComplete:Snapshot|null=null;
const RECOVERED_PATH="internal/owner-pricing/auto-recovered-288.json";
function readyReview(q:Review|undefined):q is Review{
  return !!q&&q.status==="PRICE_PROPOSAL_READY"&&
    Number.isSafeInteger(q.providerId)&&q.providerId>0&&
    typeof q.hiddenCostRecordId==="string"&&
    /^\w{12,64}$/.test(q.hiddenCostRecordId)&&
    Array.isArray(q.samples)&&q.samples.length>0;
}
function validOwner(src:Snapshot|null):src is Snapshot{
  return !!src&&src.kind==="NOVEA_OWNER_PRICING_PRELIMINARY_ONLY"&&
    src.checkoutApproved===false&&Array.isArray(src.items)&&
    src.items.length===288&&!!src.priceReviews;
}
function validRecovered(src:Snapshot|null):src is Snapshot{
  return !!src&&src.kind==="NOVEA_AUTO_RECOVERED_EXACT_COST"&&
    src.checkoutApproved===false&&Array.isArray(src.items)&&
    src.items.length>0&&!!src.priceReviews;
}
async function snapshot():Promise<Snapshot|null>{
  if(cached&&Date.now()<cached.until)return cached.result;
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!service)return null;
  // Owner 1/2: a failed read isn't the same as "no such file". Try again, and remember it failed.
  let failed=false;
  async function read(path:string,attempt=0):Promise<Snapshot|null>{
    // Private cost files are overwritten as held products become eligible.
    // Supabase Storage download() may return its previous CDN object
    // despite a new verified upload. A unique authenticated URL bypasses
    // that cache; customer prices still never change automatically.
    const objectKey=path.split("/").map(encodeURIComponent).join("/");
    const endpoint=url.replace(/\/$/,"")+
      "/storage/v1/object/authenticated/novea-private-pricing/"+
      objectKey+"?fixed_price_revision="+Date.now()+"-"+Math.random().toString(36).slice(2);
    try{
      const response=await fetch(endpoint,{method:"GET",headers:{
        apikey:service,Authorization:"Bearer "+service,
        "Cache-Control":"no-cache",Pragma:"no-cache"
      },cache:"no-store",signal:AbortSignal.timeout(14000)});
      if(response.ok)return await response.json() as Snapshot;
      if(response.status===404||(response.status===400&&/not.?found/i.test(await response.text())))return null;
    }catch{/* try again below */}
    if(attempt<2){await new Promise(r=>setTimeout(r,300*(attempt+1)));return read(path,attempt+1);}
    failed=true;return null;
  }
  const [rawOwner,rawRecovered,extra,ownerAdded,switches]=await Promise.all([read(PRICE_PATH),read(RECOVERED_PATH),read("internal/owner-pricing/expansion-106.json"),read("internal/owner-pricing/owner-added.json"),read("internal/owner-pricing/provider-switches.json")]);
  const owner=validOwner(rawOwner)?rawOwner:null;
  const recovered=validRecovered(rawRecovered)?rawRecovered:null;
  let result:Snapshot|null=owner??recovered;
  if(owner&&recovered){
    // Never lose 214 already verified supplier styles when a later owner
    // browser sync uploads only the original 288, or vice versa. Never merge
    // two conflicting print providers or overwrite any approved customer price.
    const items=[...owner.items];
    const byBlueprint=new Map(owner.items.map(item=>[item.blueprintId,item]));
    const reviews={...owner.priceReviews};
    const originalTitles=new Map<string,number[]>();
    for(const item of items)originalTitles.set(item.title,
      [...(originalTitles.get(item.title)??[]),item.blueprintId]);
    for(const item of recovered.items){
      const q=recovered.priceReviews[String(item.blueprintId)];
      if(!readyReview(q)||q.blueprintId!==item.blueprintId||
         q.title!==item.title)continue;
      const original=byBlueprint.get(item.blueprintId);
      if(original){
        // Keep the owner-approved customer prices. A previously registered
        // internal item-base can differ because the recovered supplier
        // snapshot used a different included U.S. shipping allocation.
        // Accept that original registration ONLY when the exact provider,
        // hidden cost template, overlapping variant, and customer retail
        // agree. This changes NO customer price or product record.
        const id=String(item.blueprintId);
        const approved=reviews[id];
        if(original.title===item.title&&!readyReview(approved)){
          reviews[id]=q;
        }else if(original.title===item.title&&readyReview(approved)&&
          approved.providerId===q.providerId&&
          approved.hiddenCostRecordId===q.hiddenCostRecordId){
          const shared=q.samples.filter(recoveredVariant=>
            approved.samples.some(ownerVariant=>
              ownerVariant.variantId===recoveredVariant.variantId));
          const identicalRetail=shared.length>0&&shared.every(recoveredVariant=>
            approved.samples.find(v=>v.variantId===recoveredVariant.variantId)
              ?.proposedRetailCents===recoveredVariant.proposedRetailCents);
          const bases=q.samples.map(v=>
            v.proposedRetailCents-v.basicUSShippingCents)
            .filter(v=>Number.isSafeInteger(v)&&v>=100);
          // Same exact supplier and private cost template: keep every
          // owner-approved variant price unchanged and ADD the recovered
          // sizes/colors the owner snapshot never priced (each recovered
          // option already passed cost, U.S. shipping, print area and $5).
          // Checkout for released styles only needs an active listing.
          if(bases.length){
            reviews[id]={...approved,
              samples:[...approved.samples,...q.samples.filter(v=>!approved.samples.some(a=>a.variantId===v.variantId))],
              ...(identicalRetail?{registeredBasePriceCents:Math.min(...bases)}:{})};
          }
        }
        continue;
      }
      // Duplicate product titles are ambiguous in NOVÉA's one-product-per-
      // style database registration. Keep those listings visible but do not
      // introduce an ambiguous variant into the checkout resolver.
      if(originalTitles.has(item.title))continue;
      items.push(item);
      reviews[String(item.blueprintId)]=q;
      originalTitles.set(item.title,[item.blueprintId]);
    }
    result={kind:"NOVEA_OWNER_AND_RECOVERED_EXACT",checkoutApproved:false,
      items,priceReviews:reviews};
  }
  if(result&&extra?.kind==="NOVEA_OWNER_PRICING_PRELIMINARY_ONLY"&&extra.checkoutApproved===false&&extra.items?.length===106&&extra.priceReviews){
    const items=[...result.items],priceReviews={...result.priceReviews};
    const ids=new Set(items.map(p=>p.blueprintId)),titles=new Set(items.map(p=>p.title.toLowerCase()));
    const variants=new Set(Object.values(priceReviews).flatMap(q=>q.samples?.map(v=>v.variantId)??[]));
    for(const p of extra.items){
      const q=extra.priceReviews[String(p.blueprintId)];
      if(ids.has(p.blueprintId)||titles.has(p.title.toLowerCase())||!readyReview(q)||q.title!==p.title||q.blueprintId!==p.blueprintId||q.samples.some(v=>variants.has(v.variantId)))continue;
      items.push(p);priceReviews[String(p.blueprintId)]=q;ids.add(p.blueprintId);titles.add(p.title.toLowerCase());q.samples.forEach(v=>variants.add(v.variantId));
    }
    result={...result,items,priceReviews};
  }
  // Owner 12/24: products added in Management → Add new products.
  if(result&&ownerAdded?.kind==="NOVEA_OWNER_ADDED"&&ownerAdded.checkoutApproved===false&&Array.isArray(ownerAdded.items)&&ownerAdded.priceReviews){
    const items=[...result.items],priceReviews={...result.priceReviews};
    const ids=new Set(items.map(p=>p.blueprintId)),titles=new Set(items.map(p=>p.title.toLowerCase()));
    const variants=new Set(Object.values(priceReviews).flatMap(q=>q.samples?.map(v=>v.variantId)??[]));
    for(const p of ownerAdded.items){
      const q=ownerAdded.priceReviews[String(p.blueprintId)];
      if(ids.has(p.blueprintId)||titles.has(p.title.toLowerCase())||!readyReview(q)||q.title!==p.title||q.blueprintId!==p.blueprintId||q.samples.some(v=>variants.has(v.variantId)))continue;
      items.push(p);priceReviews[String(p.blueprintId)]=q;ids.add(p.blueprintId);titles.add(p.title.toLowerCase());q.samples.forEach(v=>variants.add(v.variantId));
    }
    result={...result,items,priceReviews};
  }
  // Owner 12/31: products she moved to a U.S. print shop (same product, same name).
  if(result&&switches?.kind==="NOVEA_PROVIDER_SWITCHES"&&switches.priceReviews){
    const priceReviews={...result.priceReviews};
    for(const [id,q] of Object.entries(switches.priceReviews)){
      const item=result.items.find(p=>String(p.blueprintId)===id);
      if(item&&readyReview(q)&&q.title===item.title&&String(q.blueprintId)===id)priceReviews[id]=q;
    }
    result={...result,priceReviews};
  }
  // Owner price changes (Change prices tool) on single options. The style's
  // earlier minimum base stays valid as its registration marker, so the
  // existing product record keeps matching (no database change).
  if(result){
    const overrides=await readPriceOverrides().catch(()=>{failed=true;return {variants:{}};});
    if(Object.keys(overrides.variants).length){
      const priceReviews:Record<string,Review>={};
      for(const [id,q] of Object.entries(result.priceReviews)){
        if(!Array.isArray(q?.samples)||!q.samples.some(s=>overrideCents(overrides,s.variantId)!==null)){priceReviews[id]=q;continue;}
        const bases=q.samples.map(s=>s.proposedRetailCents-s.basicUSShippingCents).filter(b=>Number.isSafeInteger(b)&&b>=100);
        const originalMin=bases.length?Math.min(...bases):undefined;
        priceReviews[id]={...q,
          samples:q.samples.map(s=>{const o=overrideCents(overrides,s.variantId);return o===null?s:{...s,proposedRetailCents:o};}),
          ...(q.registeredBasePriceCents===undefined&&originalMin!==undefined?{registeredBasePriceCents:originalMin}:{})};
      }
      result={...result,priceReviews};
    }
  }
  // Rugs: take the built-in shipping out of the shown price (owner 12/23).
  // A price the owner set in Change prices is already the shown price: keep it.
  if(result){
    const owned=await readPriceOverrides().catch(()=>{failed=true;return {variants:{}};});
    const priceReviews:Record<string,Review>={};
    for(const [id,q] of Object.entries(result.priceReviews)){
      if(!q||!Array.isArray(q.samples)||!isNoFreeShippingTitle(q.title??"")){priceReviews[id]=q;continue;}
      const bases=q.samples.map(s=>s.proposedRetailCents-s.basicUSShippingCents).filter(b=>Number.isSafeInteger(b)&&b>=100);
      priceReviews[id]={...q,
        samples:q.samples.map(s=>{
          if(overrideCents(owned,s.variantId)!==null)return {...s,shopperPaysShipping:true};
          const lower=down99(s.proposedRetailCents-s.basicUSShippingCents);
          return Number.isSafeInteger(lower)&&lower>=99?{...s,proposedRetailCents:lower,shopperPaysShipping:true}:s;
        }),
        ...(q.registeredBasePriceCents===undefined&&bases.length?{registeredBasePriceCents:Math.min(...bases)}:{})};
    }
    result={...result,priceReviews};
  }
  // Products Printify stopped offering are hidden automatically.
  if(result){
    const hidden=await hiddenProductIds().catch(()=>new Set<number>());
    // hiddenItems: only for the owner's price tools; the shop and checkout read items.
    const off=(i:{blueprintId:number;title:string})=>hidden.has(i.blueprintId)||isHiddenTitle(i.title);
    result={...result,items:result.items.filter(i=>!off(i)),hiddenItems:result.items.filter(off)};
  }
  // Something couldn't be read: keep the last complete prices instead of falling back to older ones.
  if(failed&&lastComplete){cached={until:Date.now()+5000,result:lastComplete};return lastComplete;}
  if(result&&!failed)lastComplete=result;
  cached={until:Date.now()+(failed?3000:result?25000:12000),result};
  return result;
}
function cents(v:unknown,min=0):v is number{
  return typeof v==="number"&&Number.isSafeInteger(v)&&v>=min&&v<=5000000;
}
function matching(s:Snapshot,variantId:number){
  const hits=s.items.flatMap(item=>{
    const q=s.priceReviews[String(item.blueprintId)];
    if(!q||q.status!=="PRICE_PROPOSAL_READY"||q.blueprintId!==item.blueprintId||
       !Number.isSafeInteger(q.providerId)||q.providerId<1||
       !q.hiddenCostRecordId||!/^\w{12,64}$/.test(q.hiddenCostRecordId)||
       !Array.isArray(q.samples))return [];
    return q.samples.filter(v=>v.variantId===variantId).map(sample=>({item,q,sample}));
  });
  // Do not map the same Printify variant into two style/provider records.
  return hits.length===1?hits[0]:null;
}
async function supplier<T>(path:string):Promise<T>{
  const {token}=getPrintifyConfig();
  const response=await fetch("https://api.printify.com"+path,{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    cache:"no-store",signal:AbortSignal.timeout(15000)
  });
  if(!response.ok)throw Error("Live Printify supplier status unavailable.");
  return await response.json() as T;
}
type ShopProduct={id?:string;title?:string;visible?:boolean;
 images?:Array<{src?:string;variant_ids?:number[];is_default?:boolean;position?:string}>;
 blueprint_id?:number;print_provider_id?:number;
 variants?:Array<{id:number;cost?:number;is_enabled?:boolean;is_available?:boolean}>;
 print_areas?:Array<{variant_ids?:number[];placeholders?:Array<{position?:string}>}>};
type CatalogVariant={id:number;title?:string;is_available?:boolean;
 placeholders?:Array<{position?:string;width?:number;height?:number;decoration_method?:string}>};
type Rate={attributes?:{variantId?:number;country?:{code?:string};
 shippingCost?:{firstItem?:{amount?:number;currency?:string}}}};
async function currentVendorPrice(
  bp:number,provider:number,variantId:number,method:"economy"|"standard",savedCents?:number)
  :Promise<{cents:number;method:"economy"|"standard"}>{
  const exact=(list:Rate[]|undefined)=>(list??[]).filter(r=>
    r.attributes?.variantId===variantId&&
    r.attributes?.country?.code==="US"&&
    r.attributes?.shippingCost?.firstItem?.currency==="USD"&&
    cents(r.attributes?.shippingCost?.firstItem?.amount));
  const result=await supplier<{data?:Rate[]}>(`/v2/catalog/blueprints/${bp}/print_providers/${provider}/shipping/${method}.json`);
  const rates=exact(result.data);
  if(!rates.length&&method==="economy"){
    // Owner 12/23 (rugs): some sizes can't ship Economy at all ("Economy for
    // 24x36 only"). Then use this size's real Standard rate, so the order is
    // sent with a shipping speed Printify actually offers for it.
    try{
      const std=exact((await supplier<{data?:Rate[]}>(`/v2/catalog/blueprints/${bp}/print_providers/${provider}/shipping/standard.json`)).data);
      if(std.length)return {cents:Math.max(...std.map(r=>r.attributes!.shippingCost!.firstItem!.amount!)),method:"standard"};
    }catch{/* fall through */}
  }
  if(!rates.length){
    // Printify sometimes omits one exact size from its shipping list. Use the
    // HIGHER of the saved rate and its highest current U.S. rate (never a
    // lower guess); the $5 profit check still applies afterwards.
    const all=(result.data??[]).filter(r=>r.attributes?.country?.code==="US"&&
      r.attributes?.shippingCost?.firstItem?.currency==="USD"&&
      cents(r.attributes?.shippingCost?.firstItem?.amount))
      .map(r=>r.attributes!.shippingCost!.firstItem!.amount!);
    if(!all.length||!cents(savedCents))throw Error("No exact U.S. shipping price for this variant.");
    // Never guess an Economy price for a size Printify doesn't list for Economy.
    if(method==="economy")throw Error("This size has no Economy shipping.");
    return {cents:Math.max(savedCents,...all),method};
  }
  return {cents:Math.max(...rates.map(r=>r.attributes!.shippingCost!.firstItem!.amount!)),method};
}
import {isHiddenProduct,isHiddenTitle} from "./hidden-products";
import {hiddenProductIds} from "./auto-hidden";
/** Main print panel when no position was saved: "front", else a panel named
 * front-something (front_dtf…), else the largest non-label panel. */
function primaryArea<T extends {position?:string;width?:number;height?:number}>(areas:T[]):T|undefined{
  const usable=areas.filter(a=>!/^(?:neck|inside_label|neck_label|label)/.test(a.position??""));
  const size=(a:T)=>(a.width??0)*(a.height??0);
  // Front first; with no front, a chest spot (left before right) — never
  // the back or a sleeve when the front of the item can be printed (owner, 12/18).
  return usable.find(a=>a.position==="front")??
    [...usable].filter(a=>/front/.test(a.position??"")).sort((x,y)=>size(y)-size(x))[0]??
    usable.find(a=>/left_?chest|chest_?left/.test(a.position??""))??
    usable.find(a=>/chest/.test(a.position??""))??
    [...usable].filter(a=>!/back|sleeve/.test(a.position??"")).sort((x,y)=>size(y)-size(x))[0]??
    [...usable].sort((x,y)=>size(y)-size(x))[0];
}
/** Why the last resolveExpansionSku call returned null (owner diagnostics). */
export let expansionReason="";
/** spot: a customer-chosen print spot (see lib/merch-product-type). It must be
 * one of this variant's approved areas AND allowed for this kind of product. */
export async function resolveExpansionSku(variantId:number,spot:string|null=null):Promise<(ApprovedMerchSku&{spotChoices?:Array<{position:string;width:number;height:number}>;duplex?:boolean;duplexSize?:{width:number;height:number}})|null>{
  expansionReason="";
  if(!Number.isSafeInteger(variantId)||variantId<=0){expansionReason="bad_id";return null;}
  const snap=await snapshot();if(!snap){expansionReason="no_snapshot";return null;}
  const row=matching(snap,variantId);
  if(!row){expansionReason="not_in_saved_prices";return null;}
  const {item,q,sample}=row;
  if(isHiddenProduct(item.blueprintId)){expansionReason="hidden";return null;}
  if(!cents(sample.manufacturingCostCents,1)||
     !cents(sample.basicUSShippingCents)||
     !cents(sample.proposedRetailCents,1)||
     sample.proposedRetailCents%100!==99){expansionReason="price_invalid";return null;}
  const method=sample.basicShippingMethod;
  if(method!=="economy"&&method!=="standard"){expansionReason="shipping_method";return null;}
  await requireUSPrintifyProvider(q.providerId);
  const {shopId}=getPrintifyConfig();
  const [record,variantList,shipRate]=await Promise.all([
    supplier<ShopProduct>(`/v1/shops/${shopId}/products/${q.hiddenCostRecordId}.json`),
    supplier<CatalogVariant[]|{variants?:CatalogVariant[]}>(`/v1/catalog/blueprints/${item.blueprintId}/print_providers/${q.providerId}/variants.json`),
    currentVendorPrice(item.blueprintId,q.providerId,variantId,method,sample.basicUSShippingCents)
  ]);
  const shipping=shipRate.cents;
  if(record.id!==q.hiddenCostRecordId||record.visible!==false||
     !record.title?.startsWith(COST_PREFIX+item.blueprintId+"-"+q.providerId+" — ")||
     record.blueprint_id!==item.blueprintId||record.print_provider_id!==q.providerId)
    {expansionReason="cost_record_mismatch";return null;}
  const fromShop=record.variants?.filter(v=>v.id===variantId&&
    v.is_enabled===true&&v.is_available!==false&&cents(v.cost,1))??[];
  if(fromShop.length!==1){
    // Say WHY in plain terms: out of stock at the supplier clears on its own;
    // turned off / missing needs a fix.
    const inRecord=record.variants?.find(v=>v.id===variantId);
    expansionReason=!inRecord?"option_missing_in_cost_record":
      inRecord.is_available===false?"supplier_out_of_stock":
      inRecord.is_enabled!==true?"option_off_in_cost_record":"option_cost_missing";
    return null;
  }
  const currentCost=fromShop[0].cost!;
  const list=Array.isArray(variantList)?variantList:variantList.variants??[];
  const candidates=list.filter(v=>v.id===variantId&&v.is_available!==false);
  if(candidates.length!==1){expansionReason="printify_unavailable";return null;}
  const placeholders=candidates[0].placeholders??[];
  const valid=placeholders.filter(a=>typeof a.position==="string"&&
    /^[a-z_]+$/.test(a.position)&&cents(a.width,100)&&cents(a.height,100));
  if(valid.length<1||valid.length>12){expansionReason="no_print_area";return null;}
  const isGarment=/\b(?:tee|shirt|hoodie|polo|jersey|sweatshirt|tank|bodysuit|onesie|raglan|pullover)\b/i
    .test(item.title);
  // Verify the actual print surface on the unpublished supplier template.
  // Optional back or neck placeholders must not force extra customer artwork.
  const supported=new Set((record.print_areas??[])
    .filter(a=>a.variant_ids?.includes(variantId))
    .flatMap(a=>a.placeholders??[])
    .map(a=>a.position).filter((p):p is string=>typeof p==="string"));
  // The template, not every OPTIONAL catalog placeholder, controls what
  // Printify must actually receive. Never send art to an unapproved surface.
  const approvedAreas=valid.filter(v=>supported.has(v.position!));
  if(approvedAreas.length<1||approvedAreas.length>8||
     false){expansionReason="print_area_mismatch";return null;}
  // Template panels the catalog no longer lists are simply not printed.
  const verifiedFront=isGarment&&supported.has("front")&&
    approvedAreas.some(a=>a.position==="front");
  // A saved print spot that Printify no longer offers falls back to the main panel.
  const savedSpot=sample.printPosition&&approvedAreas.some(a=>a.position===sample.printPosition)?sample.printPosition:null;
  // Customer choice (owner, 12/21): only spots this product allows, one at a time.
  const rule=customerSpotRule(item.title);
  // The private cost record was set up with the main panel only, so the
  // other allowed spot (back / left chest) comes from Printify's live catalog
  // for this exact option. Printify charges one printed side the same either
  // way, and fulfillment re-checks the real cost before production (an
  // unexpected cost holds the order for review, never prints at a loss).
  const spotPool=[...approvedAreas,...valid.filter(v=>!approvedAreas.some(a=>a.position===v.position))];
  const spotChoices=rule?spotPool.filter(a=>rule.test(a.position!))
    .map(a=>({position:a.position!,width:a.width!,height:a.height!})):[];
  // Owner 12/29: Front & back for cards ("back is free"). One print file holds
  // both sides stacked (front on top); fulfillment shows each half on its side.
  const duplexFront=spotPool.find(a=>a.position==="front"),duplexBack=spotPool.find(a=>a.position==="back");
  const duplexOk=duplexRule(item.title)&&!!duplexFront&&!!duplexBack&&
    duplexFront.width===duplexBack.width&&duplexFront.height===duplexBack.height&&
    (duplexFront.decoration_method??"")===(duplexBack.decoration_method??"");
  const duplex=duplexOk?{width:duplexFront!.width!,height:duplexFront!.height!}:undefined;
  if(spot===DUPLEX_SPOT&&!duplex){expansionReason="spot_not_allowed";return null;}
  if(spot&&spot!==DUPLEX_SPOT&&!spotChoices.some(c=>c.position===spot)){expansionReason="spot_not_allowed";return null;}
  const selectedPosition=spot===DUPLEX_SPOT?"front":spot??savedSpot??(verifiedFront?"front":null);
  const preferred=selectedPosition?
    (spot?spotPool:approvedAreas).filter(v=>v.position===selectedPosition):approvedAreas;
  if(selectedPosition&&preferred.length!==1){expansionReason="print_position";return null;}
  const first=selectedPosition?preferred[0]:primaryArea(approvedAreas);
  if(!first){expansionReason="print_position";return null;}
  // A single approved art repeats on every position ONLY when all have the
  // same print size. Otherwise it prints on the owner-saved primary panel
  // only (other panels stay unprinted, never mis-sized).
  const allSame=approvedAreas.every(v=>
    v.width===first.width&&v.height===first.height&&
    v.decoration_method===first.decoration_method);
  // The print size always comes from Printify's CURRENT catalog (the editor
  // uses the same numbers), so an older saved size never blocks an option.
  const selectedAreas=spot||(verifiedFront&&first.position==="front")
    ?[first]:allSame?approvedAreas:[first];
  if(!selectedAreas.length){expansionReason="print_size";return null;}
  // Fixed customer retail is independent of changes to the supplier's
  // U.S. delivery cost. Keep the exact approved total; allow a rate change
  // only when the CURRENT manufacturing and US shipping still preserve
  // the owner's $5 contribution AFTER fees and the $1 allowance.
  // The daily checker reports price/cost drift but never hides listings.
  // Owner 12/23: rugs show the price before shipping; the shopper pays the
  // real current U.S. shipping at checkout.
  const shopperPays=sample.shopperPaysShipping===true;
  const fee=Math.ceil(sample.proposedRetailCents*.029)+30;
  const contribution=shopperPays
    ?sample.proposedRetailCents-currentCost-(Math.ceil((sample.proposedRetailCents+shipping)*.029)+30)-100
    :sample.proposedRetailCents-currentCost-shipping-fee-100;
  // Fixed retail is owner-approved; daily review handles margin drift.
  // Retain supplier availability and artwork geometry verification.
  if(!Number.isFinite(contribution)){expansionReason="margin";return null;}
  // Owner 12/23: big rug sizes (no Economy at Printify) don't include
  // shipping. The rug keeps its shown price and the shopper pays the real
  // Standard rate at checkout. Small rug sizes stay free shipping.
  const itemPrice=shopperPays?sample.proposedRetailCents:sample.proposedRetailCents-shipping;
  if(itemPrice<100){expansionReason="price_low";return null;}
  const isDuplex=spot===DUPLEX_SPOT&&!!duplex;
  return{
    title:item.title,variantId,option:sample.option,
    blueprintId:item.blueprintId,providerId:q.providerId,
    providerName:q.providerName||"Verified U.S. supplier",
    printPosition:first.position!,printWidth:first.width!,printHeight:isDuplex?first.height!*2:first.height!,
    ...(isDuplex?{printPositions:["front","back"],duplex:true}:selectedAreas.length>1?{printPositions:selectedAreas.map(v=>v.position!)}:{}),
    ...(duplex?{duplexSize:duplex}:{}),
    ...(first.decoration_method?{decorationMethod:first.decoration_method}:{}),
    itemPriceCents:itemPrice,productionCostCents:currentCost,
    shippingMethod:shipRate.method,estimatedShippingCents:shopperPays?0:shipping,
    modeledContributionCents:contribution,
    ...(shopperPays?{paidShippingCents:shipping}:{}),
    ...(spotChoices.length>1?{spotChoices}:{})
  };
}
export async function expansionStyleMinimumBase(title:string):Promise<number|null>{
  const snap=await snapshot();if(!snap)return null;
  const items=snap.items.filter(x=>x.title===title);
  if(items.length!==1)return null;
  const q=snap.priceReviews[String(items[0].blueprintId)];
  if(q?.status!=="PRICE_PROPOSAL_READY"||!Array.isArray(q.samples)||
     !q.hiddenCostRecordId)return null;
  const values=q.samples.filter(x=>cents(x.proposedRetailCents,1)&&
    cents(x.basicUSShippingCents)).map(x=>x.proposedRetailCents-x.basicUSShippingCents);
  if(!values.length)return null;
  return Math.min(...values);
}
/** Valid internal registration markers for the SAME exact U.S. supplier
 * cost record and unchanged approved customer price. These markers are not
 * customer pricing and do not authorize a product with a different supplier.
 */
export async function expansionStyleRegisteredBases(title:string):Promise<number[]>{
  const current=await expansionStyleMinimumBase(title);
  const snap=await snapshot();
  const items=snap?.items.filter(x=>x.title===title)??[];
  if(items.length!==1)return current===null?[]:[current];
  const q=snap?.priceReviews[String(items[0].blueprintId)];
  const historic=q?.registeredBasePriceCents;
  const values=[current,historic].filter(
    (v):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=100);
  return [...new Set(values)];
}
/** Saved retail options for catalog display; live eligibility remains enforced in the editor and checkout. */
/** Shop card "From" price for a style, using the same saved prices checkout uses. */
export async function expansionShopPriceFrom(blueprintId:number):Promise<{from:number;varies:boolean}|null>{
  const snap=await snapshot();
  const q=snap?.priceReviews[String(blueprintId)];
  if(!q||!Array.isArray(q.samples))return null;
  const p=q.samples.map(s=>s.proposedRetailCents).filter(c=>cents(c,1));
  return p.length?{from:Math.min(...p),varies:new Set(p).size>1}:null;
}
export async function expansionCatalogOptions(blueprintId:number){
  if(isHiddenProduct(blueprintId))return [];
  const snap=await snapshot();
  const items=snap?.items.filter(x=>x.blueprintId===blueprintId)??[];
  if(items.length!==1||!snap)return [];
  const q=snap.priceReviews[String(blueprintId)];
  if(!readyReview(q)||q.title!==items[0].title)return [];
  return q.samples.filter(s=>Number.isSafeInteger(s.variantId)&&s.variantId>0&&typeof s.option==="string"&&s.option.trim()&&cents(s.proposedRetailCents,1)).map(s=>({variantId:s.variantId,option:s.option,priceCents:s.proposedRetailCents}));
}
/** Styles and exact priced options that need a customer photo per option.
 * Read-only projection of the saved snapshot; no supplier calls. */
export async function optionPhotoTargets():Promise<Array<{
  blueprintId:number;providerId:number;title:string;variantIds:number[]
}>>{
  const snap=await snapshot();
  if(!snap)return [];
  return snap.items.flatMap(item=>{
    if(isHiddenProduct(item.blueprintId))return [];
    const q=snap.priceReviews[String(item.blueprintId)];
    if(!readyReview(q)||q.title!==item.title||q.blueprintId!==item.blueprintId)return [];
    const ids=[...new Set(q.samples.map(s=>s.variantId)
      .filter(id=>Number.isSafeInteger(id)&&id>0))];
    return ids.length?[{blueprintId:item.blueprintId,providerId:q.providerId,
      title:item.title,variantIds:ids}]:[];
  });
}
export type ExpansionEditorOption={
 variantId:number;option:string;priceCents:number;
 width:number;height:number;position:string;decorationMethod:string;
 title:string;image:string;variantPhoto?:string
};
/** Only current printable, fully priced, U.S.-based variants get editor links.
 * This is a public read projection, not the hidden manufacturing costs.
 */
export async function expansionEditorOptions(blueprintId:number):Promise<ExpansionEditorOption[]>{
  const snap=await snapshot();if(!snap)return [];
  const items=snap.items.filter(x=>x.blueprintId===blueprintId);
  if(items.length!==1)return [];
  const item=items[0],q=snap.priceReviews[String(blueprintId)];
  if(q?.status!=="PRICE_PROPOSAL_READY"||!q.hiddenCostRecordId||
     !Array.isArray(q.samples)||!q.samples.length)return [];
  await requireUSPrintifyProvider(q.providerId);
  const catalog=await supplier<CatalogVariant[]|{variants?:CatalogVariant[]}>(`/v1/catalog/blueprints/${blueprintId}/print_providers/${q.providerId}/variants.json`);
  const variants=Array.isArray(catalog)?catalog:catalog.variants??[];
  const isGarment=/\b(?:tee|shirt|hoodie|polo|jersey|sweatshirt|tank|bodysuit|onesie|raglan|pullover)\b/i
    .test(item.title);
  // Exact unpublished supplier template distinguishes required surfaces
  // from optional catalog placeholders. This is read-only.
  const {shopId}=getPrintifyConfig();
  const record=await supplier<ShopProduct>(
    `/v1/shops/${shopId}/products/${q.hiddenCostRecordId}.json`);
  if(record.id!==q.hiddenCostRecordId||record.visible!==false||
    !record.title?.startsWith(COST_PREFIX+blueprintId+"-"+q.providerId+" — ")||
    record.blueprint_id!==blueprintId||record.print_provider_id!==q.providerId)
    return [];
  return q.samples.flatMap(s=>{
    const v=variants.filter(x=>x.id===s.variantId&&x.is_available!==false);
    if(v.length!==1||!cents(s.proposedRetailCents,1))return [];
    const positions=v[0].placeholders?.filter(x=>x.position&&
      /^[a-z_]+$/.test(x.position)&&cents(x.width,100)&&cents(x.height,100))??[];
    const positionsOnTemplate=new Set((record?.print_areas??[])
      .filter(a=>a.variant_ids?.includes(s.variantId))
      .flatMap(a=>a.placeholders??[])
      .map(a=>a.position).filter((p):p is string=>typeof p==="string"));
    const approvedAreas=positions.filter(p=>positionsOnTemplate.has(p.position!));
    if(!approvedAreas.length||approvedAreas.length>8||
      false)return [];
    const verifiedFront=isGarment&&positionsOnTemplate.has("front")&&
      approvedAreas.some(p=>p.position==="front");
    const savedSpot=s.printPosition&&approvedAreas.some(a=>a.position===s.printPosition)?s.printPosition:null;
    const selectedPosition=savedSpot??(verifiedFront?"front":null);
    const preferred=selectedPosition?
      approvedAreas.filter(p=>p.position===selectedPosition):approvedAreas;
    const first=selectedPosition?preferred[0]:primaryArea(approvedAreas);
    if(!first||positions.length>12||
      (selectedPosition&&preferred.length!==1))return [];
    const allSame=approvedAreas.every(p=>p.width===first.width&&
      p.height===first.height&&p.decoration_method===first.decoration_method);
    void allSame; // the main panel is always printable on its own
    if(s.basicShippingMethod!=="standard"&&s.basicShippingMethod!=="economy")return [];
    return[{variantId:s.variantId,option:s.option,
      priceCents:s.proposedRetailCents,width:first.width!,
      height:first.height!,position:first.position!,
      decorationMethod:first.decoration_method??"",title:item.title,
      image:item.image.startsWith("https://images.printify.com/")?item.image:"",
      variantPhoto:record.images?.filter(im=>im.variant_ids?.includes(s.variantId)&&typeof im.src==="string"&&/^https:\/\/(?:images|printify)\.printify\.com\//.test(im.src)).sort((a,b)=>Number(b.is_default===true)-Number(a.is_default===true))[0]?.src}];
  });
}


/** Public-feed projection of saved owner-approved variant prices; no supplier secrets. */
export async function pinterestExpansionRows(){
 const snap=await snapshot();
 return (snap?.items??[]).flatMap(item=>{
  if(isHiddenProduct(item.blueprintId))return [];
  const q=snap?.priceReviews[String(item.blueprintId)];
  if(!readyReview(q)||q.title!==item.title)return [];
  return q.samples.filter(s=>Number.isSafeInteger(s.variantId)&&s.variantId>0&&Number.isSafeInteger(s.proposedRetailCents)&&s.proposedRetailCents>0).map(s=>({title:item.title,variantId:s.variantId,option:s.option,blueprintId:item.blueprintId,image:item.image,category:item.category,price:s.proposedRetailCents}));
 });
}

/** Change prices tool: forget the 25-second copy so a saved price shows now. */
export function clearExpansionPriceCache(){cached=null;}
/** Owner 12/31: current options and prices of one product (for moving it to a U.S. print shop). */
export async function expansionCurrentReview(blueprintId:number){
  const snap=await snapshot(); const item=snap?.items.find(x=>x.blueprintId===blueprintId);
  const q=snap?.priceReviews[String(blueprintId)];
  if(!item||!q||!Array.isArray(q.samples))return null;
  return {title:item.title,providerId:q.providerId,providerName:q.providerName,
    samples:q.samples.map(s=>({option:s.option,proposedRetailCents:s.proposedRetailCents})),minBase:await expansionStyleMinimumBase(item.title)};
}
/** Owner 12/31: which Printify print shop each shop product uses (for "Where is each product printed?"). */
export async function expansionPrintShops():Promise<Array<{blueprintId:number;title:string;category:string;providerId:number;providerName:string}>>{
  const s=await snapshot(); if(!s)return [];
  return s.items.map(i=>{const q=s.priceReviews[String(i.blueprintId)];
    return {blueprintId:i.blueprintId,title:i.title,category:i.category,providerId:q?.providerId??0,providerName:q?.providerName??""};})
    .filter(x=>Number.isSafeInteger(x.providerId)&&x.providerId>0);
}
/** Every shop product whose price the Change prices tool can read. */
export async function ownerPricedTitles():Promise<string[]>{
  const snap=await snapshot();
  if(!snap)return [];
  return snap.items.filter(x=>snap.priceReviews[String(x.blueprintId)]?.status==="PRICE_PROPOSAL_READY")
    .map(x=>x.title).sort((a,b)=>a.localeCompare(b));
}
/** Owner 1/2: products SHE hid (by number) that have prices, so she can fix a price before showing
 * one again. Products hidden by NOVÉA's own rules or by Printify are left out. */
export async function ownerHiddenPricedTitles(ownerHidden:ReadonlySet<number>,auto:ReadonlySet<number>):Promise<Array<{id:number;title:string}>>{
  const snap=await snapshot();
  const shown=new Set((snap?.items??[]).map(x=>x.title));
  return (snap?.hiddenItems??[]).filter(x=>ownerHidden.has(x.blueprintId)&&!auto.has(x.blueprintId)&&!isHiddenProduct(x.blueprintId)&&
    !isHiddenTitle(x.title)&&!shown.has(x.title)&&snap!.priceReviews[String(x.blueprintId)]?.status==="PRICE_PROPOSAL_READY")
    .map(x=>({id:x.blueprintId,title:x.title})).sort((a,b)=>a.title.localeCompare(b.title));
}
/** Change prices tool: one product's options with saved cost, shipping and
 * current price (owner overrides applied), plus its cost record. */
export async function ownerPriceView(title:string){
  const snap=await snapshot();
  let items=snap?.items.filter(x=>x.title===title)??[];
  if(!items.length)items=snap?.hiddenItems?.filter(x=>x.title===title)??[];
  if(!snap||items.length!==1)return null;
  const q=snap.priceReviews[String(items[0].blueprintId)];
  if(!q||q.status!=="PRICE_PROPOSAL_READY"||!Array.isArray(q.samples))return null;
  return {blueprintId:items[0].blueprintId,title:items[0].title,providerId:q.providerId,
    hiddenCostRecordId:q.hiddenCostRecordId??null,
    samples:q.samples.map(s=>({variantId:s.variantId,option:s.option,retailCents:s.proposedRetailCents,
      savedCostCents:s.manufacturingCostCents,shippingCents:s.basicUSShippingCents,
      printPosition:s.printPosition??null,
      shopperPaysShipping:s.shopperPaysShipping===true}))};
}

/** Owner 12/27: which newer product a supplier option belongs to, so an old
 * saved design or cart link without the product number still reopens. */
export async function expansionBlueprintForVariant(variantId:number):Promise<number|null>{
  const snap=await snapshot();if(!snap)return null;
  const hits=Object.entries(snap.priceReviews).filter(([,q])=>q?.status==="PRICE_PROPOSAL_READY"&&
    Array.isArray(q.samples)&&q.samples.some(s=>s.variantId===variantId)).map(([bp])=>Number(bp));
  return hits.length===1&&Number.isSafeInteger(hits[0])?hits[0]:null;
}
