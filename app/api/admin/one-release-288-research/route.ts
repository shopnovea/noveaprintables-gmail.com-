import "server-only";
import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../../lib/printify";
import {
 NOVEA_KNOWN_STYLE_NAMES,NOVEA_KNOWN_BLUEPRINT_IDS,
 normalizeNoveaCatalogName,NOVEA_288_BULK_TARGET
} from "../../../../lib/novea-288-existing-snapshot";
import {NOV_EXPANSION_BATCH} from "../../../../lib/nov-expansion-batch";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const reply=(x:unknown,status=200)=>NextResponse.json(x,{status,headers});
type Blueprint={id?:number;title?:string;brand?:string;model?:string};
type Provider={id?:number;title?:string;country?:string;
  location?:{country?:string}};
const idSet=new Set(NOVEA_KNOWN_BLUEPRINT_IDS);
const knownNameSet=new Set(NOVEA_KNOWN_STYLE_NAMES.map(normalizeNoveaCatalogName));

function classify(name:string):string{
 const n=name.toLowerCase();
 if(/dog|cat |pet |bandana|pet collar|pet leash|pet bowl/.test(n))return "Pet Accessories";
 if(/apron|towel|napkin|placemat|tablecloth|cutting board|oven mitt|kitchen/.test(n))return "Kitchen & Dining";
 if(/blanket|pillow|rug|mat|curtain|clock|doormat|bedding|duvet/.test(n))return "Home Decor";
 if(/phone|laptop|ipad|tablet|airpod|charger|mouse pad|tech|wallet/.test(n))return "Tech Accessories";
 if(/journal|notebook|book|planner|card|paper|poster|canvas|tapestry/.test(n))return "Paper & Wall Art";
 if(/tee|t-shirt|hoodie|sweater|sweatshirt|socks|legging|jogger|polo|tank|dress|onesie|shirt|jacket/.test(n))return "Clothing";
 if(/tote|backpack|bag|pouch|luggage|duffel/.test(n))return "Bags";
 if(/cap|hat|beanie|visor|pin|keyring|keychain|magnet|sticker/.test(n))return "Accessories";
 return "Other Gift";
}
async function printifyGet<T>(path:string):Promise<T>{
 if(!/^\/(catalog\/blueprints(?:\.json|\/[0-9]+\/print_providers\.json)|catalog\/print_providers\/[0-9]+\.json)$/.test(path))
  throw Error("Invalid catalog lookup");
 const {token}=getPrintifyConfig();
 const response=await fetch("https://api.printify.com/v1"+path,{
   headers:{Authorization:"Bearer "+token,Accept:"application/json"},
   cache:"no-store",signal:AbortSignal.timeout(18000)
 });
 if(!response.ok)throw Error("Printify catalog HTTP "+response.status);
 return await response.json() as T;
}
function orderedUnique(rows:Blueprint[]):Array<{blueprintId:number;title:string;brand:string;category:string}>{
 const seenId=new Set<number>(),seenName=new Set<string>();
 return rows.flatMap(row=>{
  const id=row.id,title=row.title?.trim(),key=normalizeNoveaCatalogName(title??"");
  if(!Number.isSafeInteger(id)||!id||!title||!key||idSet.has(id)||
     knownNameSet.has(key)||seenId.has(id)||seenName.has(key))return [];
  seenId.add(id);seenName.add(key);
  return [{blueprintId:id,title,brand:row.brand?.trim()??"",
    category:classify(title)}];
 });
}
/** PREVIEW ONLY: read-only Printify public catalog research.
 * No supplier/manufacturing cost data, API credentials, customer information,
 * checkout, supplier orders, or production are returned or changed here.
 * The output is RESEARCH CANDIDATES, never sellable product listings.
 */
export async function GET(request:Request){
 if(process.env.VERCEL_ENV!=="preview")return reply({error:"Not found"},404);
 const params=new URL(request.url).searchParams;
 const mode=params.get("mode")??"list";
 try{
  if(mode==="list"){
   const catalog=await printifyGet<Blueprint[]>("/catalog/blueprints.json");
   if(!Array.isArray(catalog))return reply({error:"Invalid Printify catalog format"},502);
   const unique=orderedUnique(catalog);
   const page=Number(params.get("page")??"0");
   if(!Number.isSafeInteger(page)||page<0||page>30)return reply({error:"Invalid page"},400);
   const perPage=100;
   const selected=unique.slice(page*perPage,(page+1)*perPage);
   return reply({researchOnly:true,existingNameExclusions:knownNameSet.size,
     existingBlueprintExclusions:idSet.size,priorResearch: NOV_EXPANSION_BATCH.length,
     targetAdditional:NOVEA_288_BULK_TARGET,catalogTotal:catalog.length,
     distinctNewCandidates:unique.length,page,pageSize:perPage,
     pages:Math.ceil(unique.length/perPage),candidates:selected,
     noPriceApproval:true,noCheckoutApproval:true});
  }
  if(mode==="us"){
   const ids=(params.get("ids")??"").split(",").filter(Boolean);
   if(ids.length<1||ids.length>20||!ids.every(x=>/^[1-9][0-9]{0,5}$/.test(x)))
     return reply({error:"Supply 1-20 positive blueprint IDs"},400);
   const uniqueIds=[...new Set(ids.map(Number))];
   if(uniqueIds.length!==ids.length)return reply({error:"Duplicate blueprint IDs"},400);
   const providers=new Map<number,Promise<Provider>>();
   const checked=await Promise.allSettled(uniqueIds.map(async id=>{
     const rows=await printifyGet<Provider[]>("/catalog/blueprints/"+id+
       "/print_providers.json");
     if(!Array.isArray(rows))throw Error("Invalid provider list");
     const choices=rows.filter(x=>Number.isSafeInteger(x.id)&&!!x.id);
     const verified=await Promise.allSettled(choices.slice(0,12).map(async x=>{
       let pending=providers.get(x.id!);
       if(!pending){pending=printifyGet<Provider>("/catalog/print_providers/"+x.id+".json");
         providers.set(x.id!,pending);}
       const provider=await pending;
       return {id:x.id,title:provider.title??x.title??"",
         usAddress:(provider.location?.country??provider.country)==="US"};
     }));
     return {blueprintId:id,usProviders:verified.flatMap(v=>
       v.status==="fulfilled"&&v.value.usAddress?[v.value]:[]),
       allProvidersChecked:verified.length===choices.length,
       supplierOriginCheckOnly:true};
   }));
   return reply({researchOnly:true,checks:checked.map((x,i)=>
     x.status==="fulfilled"?x.value:{blueprintId:uniqueIds[i],
       usProviders:[],error:"Supplier lookup failed"}),
     exactCostVerified:false,shippingVerified:false,manufacturingApproved:false,
     checkoutApproved:false});
  }
  return reply({error:"Invalid review mode"},400);
 }catch(error){
  return reply({error:error instanceof Error?error.message:"Supplier catalog review failed"},503);
 }
}
