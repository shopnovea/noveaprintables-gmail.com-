"use client";

/**
 * Share one short-lived, read-only merchandise check across the catalog's
 * eligibility wrapper and selected-option cards. Before this, both components
 * independently fetched the same exact SKU, multiplying expensive supplier
 * inventory/shipping checks. This cache affects DISPLAY only; checkout
 * independently revalidates the exact SKU, provider, shipping and cost.
 */
export type DisplayAvailability={
  available?:boolean;
  variantId?:number;
  itemPriceCents?:number;
  includedBasicUSShipping?:boolean;
  shippingMethod?:string;
};
const inflight=new Map<number,Promise<DisplayAvailability|null>>();
const recent=new Map<number,{until:number;value:DisplayAvailability|null}>();
const MAX_CONCURRENT=6;
const MAX_RECENT=160;
let active=0;
const tasks:Array<()=>void>=[];

function pump(){
  while(active<MAX_CONCURRENT&&tasks.length){
    const run=tasks.shift()!;
    active++;
    run();
  }
}

/** The returned price is never sufficient permission to place an order. */
export function fetchProductAvailability(id:number):Promise<DisplayAvailability|null>{
  if(!Number.isSafeInteger(id)||id<=0)return Promise.resolve(null);
  const saved=recent.get(id);
  if(saved&&saved.until>Date.now())return Promise.resolve(saved.value);
  if(saved)recent.delete(id);
  const pending=inflight.get(id);
  if(pending)return pending;
  const request=new Promise<DisplayAvailability|null>(resolve=>{
    tasks.push(()=>{
      fetch("/api/merch-availability?variantId="+id,{
        cache:"no-store",signal:AbortSignal.timeout(20000)
      }).then(r=>r.ok?r.json():null)
        .then((response:unknown)=>{
          const data=response&&typeof response==="object"?
            response as DisplayAvailability:null;
          // Only trust the same variant and shipping-inclusive positive price.
          const valid=data?.available===true&&data.variantId===id&&
            data.includedBasicUSShipping===true&&
            Number.isSafeInteger(data.itemPriceCents)&&
            (data.itemPriceCents??0)>0;
          const result=valid?data:null;
          recent.set(id,{
            until:Date.now()+(result?30000:5000),value:result
          });
          if(recent.size>MAX_RECENT){
            const oldest=recent.keys().next().value;
            if(oldest!==undefined)recent.delete(oldest);
          }
          resolve(result);
        }).catch(()=>resolve(null))
        .finally(()=>{
          inflight.delete(id);
          active--;
          pump();
        });
    });
    pump();
  });
  inflight.set(id,request);
  return request;
}
