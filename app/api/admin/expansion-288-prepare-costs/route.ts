import "server-only";
import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig} from "../../../../lib/printify";
import {TEMPLATE_IMAGE_NAME,internalTemplateImageBase64} from "../../../../lib/printify-template-artwork";
import {NOV_LEGACY_PRICES} from "../../../../lib/nov-legacy-styles";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=120;
const HEADERS={"Cache-Control":"private, no-store"};
const PREFIX="NOVÉA INTERNAL 288 COST DO NOT PRINT — ";
const HIDDEN_PLACEHOLDER_RETAIL=19999;
const MARGIN_CENTS=500;
const SEASONAL_RESERVE_CENTS=100;
const json=(data:object,status=200)=>NextResponse.json(data,{status,headers:HEADERS});

type Entry={blueprintId:number;providerId:number;title:string};
type Provider={id?:number;title?:string;location?:{country?:string};country?:string};
type Area={position?:string;width?:number;height?:number;decoration_method?:string};
type Variant={id?:number;title?:string;is_available?:boolean;placeholders?:Area[]};
type ShopVariant={id:number;cost?:number;is_enabled?:boolean;is_available?:boolean};
type ShopProduct={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
  print_provider_id?:number;variants?:ShopVariant[]};
type ShopPage={data?:ShopProduct[];last_page?:number};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
  country?:{code?:string};shippingCost?:{firstItem?:{currency?:string;amount?:number}}}}>} ;
type Media={id?:string;file_name?:string;mime_type?:string;width?:number;height?:number};
type MediaPage={data?:Media[];last_page?:number};
type Ship={method:"economy"|"standard";cost:number};
type Selection={id:number;title:string;area:{position:string;width:number;height:number;
  decoration_method?:string};ship:Ship};

const nonnegative=(v:unknown):v is number=>typeof v==="number"&&
  Number.isSafeInteger(v)&&v>=0;
async function owner(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!url||!anon||!email||!token)return false;
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);
  return !error&&!!user?.email_confirmed_at&&
    user.email?.trim().toLowerCase()===email;
}
async function read<T>(path:string):Promise<T>{
  if(!/^\/v1\/(?:catalog\/print_providers\/[0-9]+\.json|catalog\/blueprints\/[0-9]+\/print_providers\/[0-9]+\/variants\.json|shops\/[0-9]+\/products\.json\?page=[0-9]+&limit=50|shops\/[0-9]+\/products\/[a-zA-Z0-9]{12,64}\.json|uploads\.json\?page=[0-9]+&limit=50)$/.test(path)&&
     !/^\/v2\/catalog\/blueprints\/[0-9]+\/print_providers\/[0-9]+\/shipping(?:\/(?:economy|standard))?\.json$/.test(path))
    throw Error("Unsupported Printify cost-review read request.");
  const {token}=getPrintifyConfig();
  let lastError="Printify supplier read timed out.";
  for(let attempt=0;attempt<2;attempt++){
    try{
      const r=await fetch("https://api.printify.com"+path,{
        method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},
        cache:"no-store",signal:AbortSignal.timeout(18000)});
      if(r.ok)return r.json() as Promise<T>;
      lastError="Supplier read returned HTTP "+r.status;
      if(![429,500,502,503,504].includes(r.status))break;
    }catch(error){
      lastError=error instanceof Error?error.message:"Printify request timed out.";
    }
    if(attempt===0)await new Promise(resolve=>setTimeout(resolve,900));
  }
  throw Error(lastError);
}
/** Read the current inventory for EACH write (no stale cross-request cache).
 * Fetch later pages four at a time instead of 20 serial network calls.
 * Abort if pagination moves during the scan: duplicate avoidance is more
 * important than speed, and no product is created on an incomplete scan.
 */
async function inventory(shopId:string):Promise<ShopProduct[]>{
  const root="/v1/shops/"+shopId+"/products.json?page=";
  const first=await read<ShopPage>(root+"1&limit=50");
  if(!Array.isArray(first.data)||!nonnegative(first.last_page)||
     first.last_page<1||first.last_page>MAX_PRINTIFY_PAGES)
    throw Error("Shop inventory cannot be safely scanned; no record created.");
  const last=first.last_page,records=[...first.data];
  for(let start=2;start<=last;start+=4){
    const count=Math.min(4,last-start+1);
    const pages=await Promise.all(Array.from({length:count},(_,i)=>
      read<ShopPage>(root+(start+i)+"&limit=50")));
    for(const page of pages){
      if(!Array.isArray(page.data)||page.last_page!==last)
        throw Error("Printify inventory changed while scanning; retry without creating records.");
      records.push(...page.data);
    }
  }
  const ids=records.map(p=>p.id).filter((id):id is string=>
    typeof id==="string"&&id.length>0);
  if(new Set(ids).size!==ids.length)
    throw Error("Inventory pages overlap; cannot safely check private duplicates.");
  return records;
}
// Reuse only the known internal upload ID in warm invocations; never
// reuse the shop inventory because its contents change after a write.
let cachedInternalArtworkId:string|null=null;
async function artwork():Promise<string>{
  if(cachedInternalArtworkId)return cachedInternalArtworkId;
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
    const result=await read<MediaPage>("/v1/uploads.json?page="+page+"&limit=50");
    if(!Array.isArray(result.data)||!nonnegative(result.last_page)||
      result.last_page<1)throw Error("Cannot validate the private artwork library.");
    const found=result.data.find(x=>x.file_name===TEMPLATE_IMAGE_NAME&&
      x.mime_type==="image/png"&&x.width===1536&&x.height===1536&&
      typeof x.id==="string"&&x.id.length>8);
    if(found?.id){cachedInternalArtworkId=found.id;return found.id;}
    if(page>=result.last_page)break;
  }
  // A conspicuous internal marker, never a purchasable/customer design.
  const {token}=getPrintifyConfig();
  const r=await fetch("https://api.printify.com/v1/uploads/images.json",{
    method:"POST",headers:{Authorization:"Bearer "+token,
      "Content-Type":"application/json"},
    body:JSON.stringify({file_name:TEMPLATE_IMAGE_NAME,
      contents:internalTemplateImageBase64()}),
    cache:"no-store",signal:AbortSignal.timeout(28000)});
  if(!r.ok)throw Error("Printify refused the unpublished cost marker.");
  const img=await r.json() as Media;
  if(!img.id||img.file_name!==TEMPLATE_IMAGE_NAME||
    img.mime_type!=="image/png"||img.width!==1536||img.height!==1536)
    throw Error("Private artwork marker response requires manual review.");
  cachedInternalArtworkId=img.id;
  return img.id;
}
async function options(entry:Entry,international=false){
  const id=entry.blueprintId,providerId=entry.providerId;
  const prefix="/catalog/blueprints/"+id+"/print_providers/"+providerId;
  const [provider,raw,methods]=await Promise.all([
    read<Provider>("/v1/catalog/print_providers/"+providerId+".json"),
    read<Variant[]|{variants?:Variant[]}>("/v1"+prefix+"/variants.json"),
    read<Methods>("/v2"+prefix+"/shipping.json")
  ]);
  if(provider.id!==providerId||
     (!international&&(provider.location?.country??provider.country)!=="US"))
    throw Error("Fixed supplier's U.S. location was not reverified.");
  const all=Array.isArray(raw)?raw:Array.isArray(raw.variants)?raw.variants:[];
  const available=new Set((methods.data??[]).map(r=>r.attributes?.name));
  const shipping=new Map<number,Ship>();
  for(const method of (["economy","standard"] as const)){
    if(!available.has(method))continue;
    const response=await read<Rates>("/v2"+prefix+"/shipping/"+method+".json");
    for(const row of response.data??[]){
      const a=row.attributes,v=a?.variantId,price=a?.shippingCost?.firstItem;
      if(a?.shippingType!==method||a.country?.code!=="US"||
        !nonnegative(v)||!nonnegative(price?.amount)||
        price?.currency!=="USD"||price.amount>100000)continue;
      const previous=shipping.get(v);
      if(!previous||method==="economy"&&previous.method==="standard")
        shipping.set(v,{method,cost:price.amount});
      else if(previous.method===method)
        shipping.set(v,{method,cost:Math.max(previous.cost,price.amount)});
    }
  }
  const selected:Selection[]=[];
  for(const v of all){
    if(!nonnegative(v.id)||v.id<1||v.is_available===false)continue;
    const area=v.placeholders?.find(p=>typeof p.position==="string"&&
      /^[a-z_]+$/.test(p.position)&&nonnegative(p.width)&&p.width>=100&&
      nonnegative(p.height)&&p.height>=100);
    const ship=shipping.get(v.id);
    if(!area||!ship)continue;
    const clean={position:area.position!,width:area.width!,height:area.height!,
      ...(area.decoration_method?{decoration_method:area.decoration_method}:{})};
    selected.push({id:v.id,title:v.title??"Printify option",area:clean,ship});
  }
  if(!selected.length)throw Error("No currently available printable variant with basic U.S. shipping.");
  // Printify allows at most 100 options per product. Keep every option the
  // product already sells first (older products), then fill in order.
  const ordered=[...selected.filter(v=>NOV_LEGACY_PRICES[v.id]),...selected.filter(v=>!NOV_LEGACY_PRICES[v.id])];
  return {providerName:provider.title??"Verified U.S. supplier",selected:ordered.slice(0,100)};
}
function minRetail(cost:number,shipping:number):number|null{
  if(!nonnegative(cost)||cost<1||!nonnegative(shipping))return null;
  for(let amount=1;amount<=499;amount++){
    const retail=amount*100-1;
    const cardFee=Math.ceil(retail*0.029)+30;
    if(retail-cost-shipping-cardFee-SEASONAL_RESERVE_CENTS>=MARGIN_CENTS)
      return retail;
  }
  return null;
}
function result(entry:Entry,record:ShopProduct,selected:Selection[],created:boolean,
  providerName:string){
  const priced=selected.flatMap(option=>{
    const found=record.variants?.find(v=>v.id===option.id&&
      v.is_enabled===true&&v.is_available!==false);
    const cost=found?.cost;
    if(!nonnegative(cost)||cost<1)return [];
    const retail=minRetail(cost,option.ship.cost);
    if(retail===null)return [];
    const fee=Math.ceil(retail*0.029)+30;
    return [{variantId:option.id,option:option.title,
      manufacturingCostCents:cost,basicUSShippingCents:option.ship.cost,
      basicShippingMethod:option.ship.method,proposedRetailCents:retail,
      modeledContributionCents:retail-cost-option.ship.cost-fee-SEASONAL_RESERVE_CENTS}];
  });
  return {blueprintId:entry.blueprintId,title:entry.title,
    providerId:entry.providerId,providerName,
    status:priced.length?"PRICE_PROPOSAL_READY":"HOLD_PRIVATE_RECORD_COST_UNAVAILABLE",
    reason:priced.length?
      (created?"Private cost-only Printify record created":"Existing private cost record reused")+
      "; verified shop variant cost and U.S. shipping. Prices are proposals ONLY, not approved for customer checkout.":
      "Printify did not return an exact cost on the unpublished shop product. Requires supplier review.",
    pricedVariants:priced.length,quotableVariants:priced.length,samples:priced,
    hiddenCostRecordId:record.id??null,
    hiddenRecordCreated:created,storefrontPublished:false,retailApproved:false};
}
export async function POST(request:Request){
  if(!(await owner(request)))return json({error:"NOVÉA owner sign-in required."},403);
  const body=await request.json().catch(()=>null) as
    {confirmed?:unknown;items?:unknown;international?:boolean}|null;
  const items=body?.items;
  if(body?.confirmed!=="prepare_private_unpublished_shop_costs_only"||
     !Array.isArray(items)||items.length<1||items.length>2||
     items.some(x=>!x||typeof x!=="object"||
       !Number.isSafeInteger(x.blueprintId)||x.blueprintId<1||
       !Number.isSafeInteger(x.providerId)||x.providerId<1||
       typeof x.title!=="string"||x.title.length<4||x.title.length>130)||
     new Set(items.map(x=>x.blueprintId)).size!==items.length)
    return json({error:"Explicit private-cost-only authorization and one or two distinct supplier styles are required."},400);
  try{
    const {shopId,token}=getPrintifyConfig();
    const records=await inventory(shopId);
    // Inventory is read ONCE for two distinct blueprint IDs. Each record
    // still has its own verified provider, print layout and shipping.
    // Concurrent writes are safe here only because blueprint IDs are unique
    // and a single owner action submits a nonoverlapping pair.
    let artworkPromise:Promise<string>|null=null;
    const getArtwork=()=>artworkPromise??(artworkPromise=artwork());
    const output=await Promise.all((items as Entry[]).map(async(entry)=>{
      const prefix=PREFIX+entry.blueprintId+"-"+entry.providerId+" — ";
      const existing=records.filter(p=>p.title?.startsWith(prefix));
      if(existing.length>1){
        return {blueprintId:entry.blueprintId,title:entry.title,providerId:entry.providerId,
          status:"HOLD_DUPLICATE_PRIVATE_RECORD",reason:"Multiple existing internal records; manual review required.",
          pricedVariants:0,quotableVariants:0,samples:[]};
      }
      if(existing[0]&&(
        existing[0].visible!==false||existing[0].blueprint_id!==entry.blueprintId||
        existing[0].print_provider_id!==entry.providerId)){
        return {blueprintId:entry.blueprintId,title:entry.title,providerId:entry.providerId,
          status:"HOLD_UNSAFE_PRIVATE_RECORD",reason:"Existing supplier record did not pass private safety checks.",
          pricedVariants:0,quotableVariants:0,samples:[]};
      }
      try{
        const {providerName,selected}=await options(entry,body?.international===true);
        let product=existing[0],created=false;
        if(!product){
          const imgId=await getArtwork();
          const groups=new Map<string,Selection[]>();
          for(const v of selected){
            const key=JSON.stringify(v.area);
            groups.set(key,[...(groups.get(key)??[]),v]);
          }
          const printAreas=Array.from(groups.values()).map(group=>({
            variant_ids:group.map(v=>v.id),
            placeholders:[{position:group[0].area.position,
              ...(group[0].area.decoration_method?{decoration_method:group[0].area.decoration_method}:{}),
              images:[{id:imgId,x:0.5,y:0.5,scale:1,angle:0}]}]
          }));
          const payload={
            title:prefix+entry.title,visible:false,
            description:"NOVÉA PRIVATE MANUFACTURING COST REVIEW ONLY. DO NOT PUBLISH OR PRINT. NEVER CUSTOMER ARTWORK. PLACEHOLDER RETAIL IS NOT A CUSTOMER PRICE.",
            blueprint_id:entry.blueprintId,print_provider_id:entry.providerId,
            variants:selected.map(v=>({id:v.id,price:HIDDEN_PLACEHOLDER_RETAIL,is_enabled:true})),
            print_areas:printAreas
          };
          // Once a POST is submitted, a timeout leaves its outcome unknown.
          // Never automatically retry that write: the product may exist even
          // if Printify did not return a response before the connection ended.
          let r:Response;
          try{
            r=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products.json",{
              method:"POST",headers:{Authorization:"Bearer "+token,
                "Content-Type":"application/json"},
              cache:"no-store",body:JSON.stringify(payload),
              signal:AbortSignal.timeout(32000)});
          }catch{
            throw Error("UNKNOWN_CREATE_OUTCOME: Printify may have created the hidden record. Check the private shop inventory before any retry.");
          }
          if(!r.ok){
            const why=(await r.text().catch(()=>"")).replace(/\s+/g," ").slice(0,160);
            throw Error("Printify declined the hidden cost record (HTTP "+r.status+")"+(why?": "+why:"."));
          }
          product=await r.json() as ShopProduct;
          created=true;
          if(!product.id||product.visible!==false||
             product.blueprint_id!==entry.blueprintId||
             product.print_provider_id!==entry.providerId||
             !Array.isArray(product.variants)||
             selected.some(x=>!product?.variants?.some(v=>v.id===x.id&&v.is_enabled===true)))
            throw Error("Printify returned an unexpected hidden record. Stop and inspect before retry.");
          records.push(product);
        }
        // Printify sometimes omits read-only variant.cost on the creation
        // response. Re-read this private shop record before declaring cost absent.
        if(!product.variants?.some(v=>nonnegative(v.cost)&&v.cost>0)&&
           typeof product.id==="string"&&/^[a-zA-Z0-9]{12,64}$/.test(product.id)){
          try{
            const fresh=await read<ShopProduct>(
              "/v1/shops/"+shopId+"/products/"+product.id+".json");
            if(fresh.id===product.id&&fresh.visible===false&&
               fresh.blueprint_id===entry.blueprintId&&
               fresh.print_provider_id===entry.providerId&&
               Array.isArray(fresh.variants))product=fresh;
          }catch{/* Keep initial private record and mark cost unavailable. */}
        }
        return result(entry,product,selected,created,providerName);
      }catch(error){
        const reason=error instanceof Error?error.message.slice(0,240):
          "Supplier cost creation was not confirmed.";
        return {blueprintId:entry.blueprintId,title:entry.title,
          providerId:entry.providerId,
          status:reason.startsWith("UNKNOWN_CREATE_OUTCOME")?
            "HOLD_AMBIGUOUS_CREATE":"HOLD_PRIVATE_COST_PREPARATION",
          reason,pricedVariants:0,quotableVariants:0,samples:[],storefrontPublished:false};
      }
    }));
    return json({ownerAuthorized:true,privateCostRecordsOnly:true,
      results:output,processed:output.length,
      pricedStyles:output.filter(r=>r.status==="PRICE_PROPOSAL_READY").length,
      hiddenRecordsCreated:output.filter(r=>
        "hiddenRecordCreated" in r&&r.hiddenRecordCreated===true).length,
      storefrontPublished:false,ordersCreated:0,paymentsCreated:0,
      manufacturingRequested:false,checkoutApproved:false,
      note:"Only unpublished Printify shop cost records are prepared. No customer listing, approved retail, charges, or manufacturing."});
  }catch(error){
    return json({error:error instanceof Error?error.message:
      "Printify shop inventory could not be safely verified. No creation attempted."},503);
  }
}