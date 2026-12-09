"use client";

/** Cache a supplier-authenticated exact SKU photo lookup for the current
 * browser visit. This caches photo METADATA only; never redraws/recolors a
 * shirt or substitutes another SKU. A full match is still checked by the
 * PrintifyShirtPreview component.
 */
export type SupplierVariantPhoto={
  src?:string|null;
  exact?:boolean;
  variantId?:number;
};
const activeRequests=new Map<string,Promise<SupplierVariantPhoto|null>>();
const recently=new Map<string,{until:number;value:SupplierVariantPhoto|null}>();
const queue:Array<()=>void>=[];
let running=0;
const MAX_SIMULTANEOUS=3;
function next(){
  while(running<MAX_SIMULTANEOUS&&queue.length){
    running++;
    queue.shift()!();
  }
}
export function supplierVariantPhoto(
  variantId:number,babyKids:boolean
):Promise<SupplierVariantPhoto|null>{
  if(!Number.isSafeInteger(variantId)||variantId<=0)return Promise.resolve(null);
  const key=(babyKids?"baby:":"shirt:")+variantId;
  const cached=recently.get(key);
  if(cached&&cached.until>Date.now())return Promise.resolve(cached.value);
  if(cached)recently.delete(key);
  const pending=activeRequests.get(key);
  if(pending)return pending;
  const promise=new Promise<SupplierVariantPhoto|null>(resolve=>{
    queue.push(()=>{
      const path=babyKids?"/api/baby-kids/variant-photo?variantId=":
        "/api/shirt-variant-preview?variantId=";
      fetch(path+variantId+(babyKids?"":"&format=photo"),{
        cache:"default",signal:AbortSignal.timeout(25000)
      }).then(r=>r.ok?r.json():null).then((data:unknown)=>{
        const candidate=data&&typeof data==="object"?
          data as SupplierVariantPhoto:null;
        let verified=false;
        if(candidate?.exact===true&&candidate.variantId===variantId&&
           typeof candidate.src==="string"){
          try{
            const url=new URL(candidate.src);
            verified=url.protocol==="https:"&&
              url.hostname==="images.printify.com";
          }catch{/* Untrusted or malformed supplier URL. */}
        }
        const result=verified?candidate:null;
        recently.set(key,{value:result,
          until:Date.now()+(result?300000:30000)});
        if(recently.size>180){
          const oldest=recently.keys().next().value;
          if(oldest!==undefined)recently.delete(oldest);
        }
        resolve(result);
      }).catch(()=>resolve(null)).finally(()=>{
        activeRequests.delete(key);
        running--;
        next();
      });
    });
    next();
  });
  activeRequests.set(key,promise);
  return promise;
}
