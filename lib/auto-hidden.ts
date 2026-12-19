import "server-only";
import {HIDDEN_PRODUCT_IDS} from "./hidden-products";
import {readHiddenPhotos} from "./hidden-photos";
/** Products hidden AUTOMATICALLY because Printify stopped offering them
 * (saved privately; the owner is emailed each time). Combined with the
 * owner's own hidden list. */
export const AUTO_HIDDEN_PATH="internal/owner-pricing/auto-hidden.json";
export type AutoHidden={ids:Record<string,{title:string;reason:string;at:string}>};
let cache:{until:number;ids:Set<number>}|null=null;
export async function readAutoHidden():Promise<AutoHidden>{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!service)return {ids:{}};
  try{
    const r=await fetch(url.replace(/\/$/,"")+"/storage/v1/object/authenticated/novea-private-pricing/"+
      AUTO_HIDDEN_PATH+"?v="+Date.now(),{headers:{apikey:service,Authorization:"Bearer "+service},
      cache:"no-store",signal:AbortSignal.timeout(8000)});
    if(!r.ok)return {ids:{}};
    const j=await r.json() as AutoHidden;
    return j&&typeof j.ids==="object"?j:{ids:{}};
  }catch{return {ids:{}};}
}
/** Every hidden product ID (owner list + automatic), cached one minute. */
export async function hiddenProductIds():Promise<Set<number>>{
  if(cache&&Date.now()<cache.until)return cache.ids;
  const [auto,owner]=await Promise.all([readAutoHidden(),readHiddenPhotos().catch(()=>({photos:{}} as {photos:Record<string,never>;products?:Record<string,unknown>}))]);
  const ids=new Set<number>([...HIDDEN_PRODUCT_IDS,...Object.keys(auto.ids).map(Number),
    ...Object.keys(owner.products??{}).map(Number).filter(Number.isSafeInteger)]);
  cache={until:Date.now()+60000,ids};
  return ids;
}
export function clearHiddenProductCache(){cache=null;}
