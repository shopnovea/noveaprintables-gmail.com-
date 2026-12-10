import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig} from "../../../../lib/printify";
import {PENDING_MERCH_PRICE_REVIEW} from "../../../../lib/pending-merch-price-review";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;

type Blueprint={id?:number;title?:string;brand?:string;model?:string};
type Provider={id?:number;title?:string;country?:string;location?:{country?:string}};
type Placeholder={position?:string;decoration_method?:string;width?:number;height?:number};
type Variant={id?:number;title?:string;is_available?:boolean;placeholders?:Placeholder[]};
type Variants=Variant[]|{variants?:Variant[]};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{
 shippingType?:string;variantId?:number;country?:{code?:string};
 shippingCost?:{firstItem?:{amount?:number;currency?:string}};
}}>} ;
const heldIndexes=new Set([0,2,3,4]);
// Public Printify STARTING prices (Dec 2026) are for ranking only, NEVER
// exact supplier manufacturing quotes, retail, or checkout approvals.
// Gildan/Port & Company everyday tees are inexpensive but are NOT
// moisture-wicking DryBlend equivalents; show that difference plainly.
const budgetBlueprints:Record<number,number[]> = {
 0:[1702,1141],               // Actual youth long sleeves only
 2:[1947],                    // Original youth polo, alternate fixed US provider
 3:[157,81,3125,1142],        // Cheaper everyday tees + true performance tee
 4:[1916,5949,147],          // Genuine 3/4-sleeve raglans, NOT short sleeves
};
const startingCents:Record<number,number> = {
 157:713,81:947,3125:1063,1142:1634,
 1947:1158,1916:1718,5949:1786,147:2267,1141:1766,
};
const budgetCaveat:Record<number,string> = {
 157:"LOWER-COST EVERYDAY COTTON, NOT MOISTURE-WICKING DRYBLEND",
 81:"SOFTER EVERYDAY COTTON, NOT MOISTURE-WICKING DRYBLEND",
 3125:"EVERYDAY COTTON, NOT MOISTURE-WICKING DRYBLEND",
 1142:"GENUINE MOISTURE-WICKING SPORT-TEK ALTERNATIVE",
 1947:"ORIGINAL GILDAN POLO; ONLY A DIFFERENT SAFE US PROVIDER QUALIFIES",
 1916:"ORIGINAL TULTEX 3/4 RAGLAN; NECK-CAPABLE PRINTING IS BLOCKED",
 5949:"TRUE AMERICAN APPAREL 3/4 RAGLAN",
 147:"TRUE NEXT LEVEL 3/4 RAGLAN",
 1141:"TRUE SPORT-TEK YOUTH LONG SLEEVE",
 1702:"ORIGINAL BELLA+CANVAS LONG SLEEVE; ONLY A DIFFERENT SAFE US PROVIDER QUALIFIES"
};
const headers={"Cache-Control":"private, no-store"};

async function owner(request:Request){
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 if(!token||!url||!anon||!email)return false;
 const db=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await db.auth.getUser(token);
 return !error&&!!user?.email_confirmed_at&&
   user.email?.trim().toLowerCase()===email;
}
async function get<T>(url:string,token:string):Promise<T>{
 if(!/^https:\/\/api\.printify\.com\/v[12]\/catalog\//.test(url))
   throw Error("Not an approved read-only catalog endpoint.");
 const response=await fetch(url,{headers:{
   Authorization:"Bearer "+token,Accept:"application/json"
 },cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error("Printify supplier HTTP "+response.status);
 return await response.json() as T;
}
function similar(index:number,b:Blueprint){
 const title=b.title??"";
 const name=title+" "+(b.brand??"")+" "+(b.model??"");
 const youth=/(youth|kids|kid's|children|boys|girls|juvenile)/i.test(name);
 const clothing=/(tee|t-shirt|shirt|polo|raglan)/i.test(title);
 if(!clothing||/(hoodie|sweatshirt|bodysuit|tank top|dress|sweater)/i.test(title))
   return false;
 // Never recommend a completely different style as an equivalent:
 // a women's scoop neck, short-sleeve tee or windshirt is NOT a unisex
 // three-quarter-sleeve raglan, and a fine jersey tee is not DryBlend.
 if(index===0)return youth&&/long[\s-]*sleeve/i.test(title)&&
   !/polo|windshirt|wind shirt/i.test(title);
 if(index===2)return youth&&/(polo|collared|golf shirt)/i.test(title);
 if(index===3)return youth&&
   /(dryblend|performance|moisture|wicking|competitor|athletic|sport|active)/i.test(name)&&
   !/long[\s-]*sleeve|polo|collared/i.test(title);
 if(index===4)return !youth&&
   !/(women|ladies|female|girl|wind|jacket|short[\s-]*sleeve|scoop neck)/i.test(name)&&
   /(raglan)/i.test(title)&&
   /(three[\s-]*quarter|three[\s-]*fourth|3\s*\/\s*4|¾)/i.test(title);
 return false;
}
function score(index:number,b:Blueprint){
 const s=((b.title??"")+" "+(b.brand??"")+" "+(b.model??"")).toLowerCase();
 let n=0;
 if(/dryblend|moisture|wicking|performance/.test(s))n+=index===3?50:4;
 if(/polo/.test(s))n+=index===2?30:0;
 if(/raglan|3\/4|three.quarter/.test(s))n+=index===4?30:0;
 if(/jersey/.test(s))n+=10;
 if(/gildan|bella\+canvas|sport-tek|port & company/.test(s))n+=4;
 return n;
}
function safeFront(v:Variant,poloLeftChestOnly=false){
 const parts=v.placeholders??[];
 // Printify may OFFER a neck label as an optional print area, without
 // printing it. Polo research can proceed only for a real left-chest
 // artwork position; the later hidden product must contain exactly
 // ONE printed left chest image and ZERO artwork on any neck or back.
 if(!poloLeftChestOnly&&parts.some(p=>/neck|label/i.test(p.position??"")))
   return null;
 return parts.find(p=>
   (poloLeftChestOnly?
     /^(left_chest|front_left_chest)$/i.test(p.position??""):
     /^(front|front_dtg|front_dtf|front_side_dtf|dtf_f|left_chest)$/i.test(p.position??""))&&
   ["dtg","dtf"].includes(p.decoration_method??"")&&
   Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
   (p.width??0)>=100&&(p.height??0)>=100)??null;
}
async function inspect(b:Blueprint,token:string,poloLeftChestOnly=false){
 const providers=await get<Provider[]>(
   "https://api.printify.com/v1/catalog/blueprints/"+b.id+
   "/print_providers.json",token);
 if(!Array.isArray(providers)||!providers.length)return null;
 const candidates=providers.filter(p=>Number.isSafeInteger(p.id)&&p.id!>0&&p.id!==99)
   .sort((a,c)=>{
     const rank=(p:Provider)=>(p.location?.country??p.country)==="US"?0:1;
     return rank(a)-rank(c);
   }).slice(0,5);
 for(const providerRef of candidates){
   try{
     const provider=await get<Provider>(
       "https://api.printify.com/v1/catalog/print_providers/"+providerRef.id+".json",token);
     if(provider.id!==providerRef.id||
       (provider.location?.country??provider.country)!=="US")continue;
     const base="/catalog/blueprints/"+b.id+
       "/print_providers/"+provider.id;
     const [raw,methods]=await Promise.all([
       get<Variants>("https://api.printify.com/v1"+base+"/variants.json",token),
       get<Methods>("https://api.printify.com/v2"+base+"/shipping.json",token)
     ]);
     const variants=Array.isArray(raw)?raw:raw.variants??[];
     const usable=variants.filter(v=>Number.isSafeInteger(v.id)&&v.id!>0&&
       v.is_available!==false&&!!safeFront(v,poloLeftChestOnly));
     usable.sort((a,c)=>{
       const rank=(v:Variant)=>{
         const s=(v.title??"").toLowerCase();
         return (/white|black/.test(s)?10:0)+(/(?:^|\s|\/)s(?:$|\s|\/)/i.test(s)?4:0);
       };
       return rank(c)-rank(a);
     });
     if(!usable.length)continue;
     const names=new Set((methods.data??[]).map(m=>m.attributes?.name));
     for(const method of ["economy","standard"] as const){
       if(!names.has(method))continue;
       try{
         const rates=await get<Rates>("https://api.printify.com/v2"+
           base+"/shipping/"+method+".json",token);
         for(const v of usable.slice(0,8)){
           const amount=(rates.data??[]).flatMap(r=>{
             const a=r.attributes,s=a?.shippingCost?.firstItem;
             return a?.shippingType===method&&a?.variantId===v.id&&
               a?.country?.code==="US"&&s?.currency==="USD"&&
               Number.isSafeInteger(s.amount)&&(s.amount??-1)>=0?[s.amount!]:[];
           });
           if(!amount.length)continue;
           const front=safeFront(v,poloLeftChestOnly)!;
           return {
             originalTitle:"",replacementTitle:b.title??"Unnamed",
             brand:b.brand??"",model:b.model??"",
             blueprintId:b.id!,providerId:provider.id!,providerName:provider.title??"Supplier",
             country:"US",variantId:v.id!,option:v.title??"Option",
             frontPosition:front.position!,decorationMethod:front.decoration_method!,
             width:front.width!,height:front.height!,
             usShippingCents:Math.max(...amount),shippingMethod:method,
             costVerified:false,retailApproved:false,sellable:false,
             note:poloLeftChestOnly
               ?"U.S.-based youth polo, LEFT-CHEST PRINT ONLY (not a full-front artwork area). Supplier may offer optional neck/other slots, but the private cost record must print ONLY the left chest. Exact shop cost and absence of extra printed images still require verification."
               :"Comparable blueprint, confirmed U.S.-address provider, one catalog front position and U.S. shipping. Exact new hidden shop cost NOT verified."
           };
         }
       }catch{/* Continue to another real shipping method/provider. */}
     }
   }catch{/* Read-only lookup failed: never infer eligibility. */}
 }
 return null;
}
export async function GET(request:Request){
 if(!(await owner(request)))return NextResponse.json(
   {error:"Verified NOVÉA owner sign-in required."},{status:403,headers});
 const params=new URL(request.url).searchParams;
 const budgetMode=params.get("budget")==="1";
 const value=params.get("index")??"";
 if(!/^(0|2|3|4)$/.test(value))return NextResponse.json(
   {error:"Select one of the four held garments."},{status:400,headers});
 const index=Number(value),item=PENDING_MERCH_PRICE_REVIEW[index];
 if(!heldIndexes.has(index)||!item)return NextResponse.json(
   {error:"Garment no longer matches held review."},{status:409,headers});
 try{
   const {token}=getPrintifyConfig();
   const all=await get<Blueprint[]>("https://api.printify.com/v1/catalog/blueprints.json",token);
   if(!Array.isArray(all))throw Error("Full supplier blueprint catalog unavailable.");
   const budgetIds=budgetBlueprints[index]??[];
   const options=budgetMode
     ?all.filter(b=>Number.isSafeInteger(b.id)&&
       budgetIds.includes(b.id!))
      .sort((a,b)=>budgetIds.indexOf(a.id!)-budgetIds.indexOf(b.id!))
     :all.filter(b=>Number.isSafeInteger(b.id)&&b.id!>0&&
       b.id!==item.blueprintId&&similar(index,b))
      .sort((a,b)=>score(index,b)-score(index,a)||(a.id??0)-(b.id??0))
      .slice(0,8);
   const alternatives=[];
   // Sequential capped catalog checks avoid too many simultaneous Printify calls.
   for(const b of options){
     if(alternatives.length>=3)break;
     const found=await inspect(b,token,index===2);
     if(found)alternatives.push({...found,originalTitle:item.title,
       publicCatalogStartingCents:budgetMode?startingCents[b.id!]??null:null,
       publicCatalogCaveat:budgetMode?budgetCaveat[b.id!]??null:null});
   }
   return NextResponse.json({
     readOnly:true,index,title:item.title,originalBlueprintId:item.blueprintId,
     budgetResearch:budgetMode,
     status:alternatives.length?"REPLACEMENT_RESEARCH_FOUND_NOT_APPROVED":
       "HOLD_NO_VERIFIED_REPLACEMENT_FOUND",
     candidatesInspected:options.length,
     alternatives,
     note:budgetMode
       ?"Budget research checked exact U.S.-address providers, front-only catalog print positions and exact U.S. supplier shipping for candidate garments. PUBLIC STARTING PRICES ARE NOT MANUFACTURING QUOTES. Cheaper cotton tees are not moisture-wicking DryBlend equivalents. A fresh unpublished one-position Printify shop cost, seller price, owner approval, and end-to-end checkout checks are still required. Original product records unchanged."
       :"Style-matched preliminary candidates only. Fabric, fit and supplier must be independently reviewed. Missing true equivalents remain on HOLD. No new products, pricing, payment, orders or manufacturing. A fresh hidden Printify shop manufacturing cost, full retail review and owner approval are still required.",
     originalRecordsUnchanged:true,checkoutActivated:false
   },{headers});
 }catch(e){
   return NextResponse.json({
     title:item.title,status:"HOLD_REPLACEMENT_RESEARCH_ERROR",
     error:e instanceof Error?e.message:"Verified supplier research unavailable.",
     originalRecordsUnchanged:true,checkoutActivated:false
   },{status:409,headers});
 }
}
