import "server-only";
import {BABY_KIDS_SALE_OPTIONS} from "./baby-kids-sale-options";
import type {BabyKidsSaleOption} from "./baby-kids-sale-options";
import {getPrintifyConfig} from "./printify";

/** Additional garment variants may be offered ONLY for these 11 fixed,
 * U.S.-address print providers. An arbitrary variant ID never authorizes
 * checkout: the selected provider's current catalog, private print layout,
 * production costs and US shipping all have to pass independently.
 */
export type BabyKidsVariantSelection=Omit<BabyKidsSaleOption,"variantId"|"option">&{
  variantId:number;option:string;
};
type SupplierVariant={id?:number;title?:string;is_available?:boolean};
type VariantCatalog=SupplierVariant[]|{variants?:SupplierVariant[]};
const CACHE_TIME=90_000;
const cached=new Map<number,{until:number,promise:Promise<SupplierVariant[]>}>();
async function providerVariants(blueprintId:number,providerId:number){
 const key=blueprintId*10000+providerId;
 const current=cached.get(key);
 if(current&&current.until>Date.now())return current.promise;
 const pending=(async()=>{
   const {token}=getPrintifyConfig();
   const response=await fetch("https://api.printify.com/v1/catalog/blueprints/"+
     blueprintId+"/print_providers/"+providerId+"/variants.json",{
     headers:{Authorization:"Bearer "+token,Accept:"application/json"},
     next:{revalidate:90},signal:AbortSignal.timeout(12000)
   });
   if(!response.ok)throw new Error("Printify supplier variants unavailable.");
   const raw=await response.json() as VariantCatalog;
   const data=Array.isArray(raw)?raw:raw.variants;
   if(!Array.isArray(data))throw new Error("Printify variant list malformed.");
   return data;
 })();
 cached.set(key,{until:Date.now()+CACHE_TIME,promise:pending});
 try{return await pending;}catch(error){cached.delete(key);throw error;}
}

/** The shopper's size/color string is never trusted on its own. This
 * resolver only returns a variant if Printify currently maps its integer
 * ID to EXACTLY ONE of the eleven reviewed U.S.-source print providers.
 * Unreviewed neck/dtf and embroidery styles are not among candidates.
 */
export async function resolveBabyKidsVariant(
  variantId:number
):Promise<BabyKidsVariantSelection|null>{
 if(!Number.isSafeInteger(variantId)||variantId<1)return null;
 // Black / Small 87633 is separately priced at $29.99 and has its own
 // distinct owner-approved seller draft. Never resolve it as the older
 // Atomic Blue / Small listing at $30.99.
 if(variantId===87633)return null;
 const known=BABY_KIDS_SALE_OPTIONS.find(x=>x.variantId===variantId);
 if(known)return known;
 const matches=await Promise.all(BABY_KIDS_SALE_OPTIONS.map(async base=>{
   try{
     const variants=await providerVariants(base.blueprintId,base.providerId);
     const match=variants.filter(x=>x.id===variantId&&
       x.is_available!==false&&typeof x.title==="string"&&x.title.trim());
     return match.length===1?{...base,variantId,option:match[0].title!.trim()}:null;
   }catch{return null;}
 }));
 const valid:BabyKidsVariantSelection[]=[];
 for(const row of matches)if(row!==null)valid.push(row);
 return valid.length===1?valid[0]:null;
}
