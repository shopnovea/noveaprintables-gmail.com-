import "server-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {getPrintifyConfig} from "./printify";

/** US included shipping per copy of one approved design and SKU. */
export type MerchDeliveryTier={
  method:"economy"|"standard"|"priority";
  printifyMethod:1|2|4;
  supplierCents:number;
  extraCents:number;
};
export const printifyShippingCode=(method:MerchDeliveryTier["method"]):1|2|4=>
  method==="economy"?4:method==="priority"?2:1;

type MethodResponse={data?:{attributes?:{name?:string}}[]};
type RateResponse={data?:{attributes?:{
  shippingType?:string;variantId?:number;country?:{code?:string};
  shippingCost?:{firstItem?:{currency?:string;amount?:number};additionalItems?:{currency?:string;amount?:number}};
}}[]};

/**
 * Supplier-approved economy (or standard when economy is unavailable)
 * is INCLUDED in the merchandise price. Optional faster methods are sold
 * only when Printify publishes a definite US variant rate.
 * Never guess speed, methods, or shipping prices.
 */
export async function includedUSShippingTiers(sku:ApprovedMerchSku,quantity=1):Promise<MerchDeliveryTier[]>{
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>99)throw Error("Quantity requires review.");
  const base:MerchDeliveryTier={
    method:sku.shippingMethod,printifyMethod:printifyShippingCode(sku.shippingMethod),
    supplierCents:sku.estimatedShippingCents,extraCents:0
  };
  const choices:MerchDeliveryTier[]=[base];
  const {token}=getPrintifyConfig();
  const url="https://api.printify.com/v2/catalog/blueprints/"+sku.blueprintId+
    "/print_providers/"+sku.providerId+"/shipping";
  const get=async <T>(suffix:string):Promise<T>=>{
    const response=await fetch(url+suffix,{
      headers:{Authorization:"Bearer "+token,Accept:"application/json"},
      cache:"no-store",signal:AbortSignal.timeout(12000)
    });
    if(!response.ok)throw new Error("Supplier shipping services unavailable");
    return response.json() as Promise<T>;
  };
  if(quantity>1){
    // Printify publishes firstItem and additionalItems for US variants.
    // Refuse payment if either exceeds the per-copy included allowance.
    const baseline=await get<RateResponse>("/"+sku.shippingMethod+".json");
    const candidates=(baseline.data||[]).map(v=>v.attributes).filter(a=>
      a?.shippingType===sku.shippingMethod&&a.variantId===sku.variantId&&a.country?.code==="US");
    if(!candidates.length||!candidates.every(a=>
      a?.shippingCost?.firstItem?.currency==="USD"&&
      a.shippingCost.additionalItems?.currency==="USD"&&
      Number.isSafeInteger(a.shippingCost.firstItem.amount)&&
      Number.isSafeInteger(a.shippingCost.additionalItems.amount)&&
      (a.shippingCost.firstItem.amount??-1)>=0&&
      (a.shippingCost.additionalItems.amount??-1)>=0&&
      (a.shippingCost.firstItem.amount??Infinity)<=sku.estimatedShippingCents&&
      (a.shippingCost.additionalItems.amount??Infinity)<=sku.estimatedShippingCents))
      throw Error("Supplier multi-copy US shipping exceeds the included allowance.");
  }
  try{
    const methods=await get<MethodResponse>(".json");
    const names=new Set((methods.data||[]).map(r=>r.attributes?.name));
    // Express requires product/variant eligibility and address-specific checks.
    // It must not be advertised from catalog rate tables alone.
    const faster:("standard"|"priority")[]=
      sku.shippingMethod==="economy"?["standard","priority"]:["priority"];
    for(const method of faster){
      if(!names.has(method))continue;
      const values=await get<RateResponse>("/"+method+".json");
      const rates=(values.data||[]).map(r=>r.attributes).filter(a=>
        a?.shippingType===method&&a.variantId===sku.variantId&&
        a.country?.code==="US"&&a.shippingCost?.firstItem?.currency==="USD"&&
        (quantity===1||a.shippingCost?.additionalItems?.currency==="USD")
      ).map(a=>Math.max(a!.shippingCost!.firstItem!.amount!,
        quantity===1?0:a!.shippingCost!.additionalItems!.amount!))
        .filter((n):n is number=>Number.isSafeInteger(n)&&n>=0&&n<=10000);
      if(!rates.length)continue;
      const supplierCents=Math.max(...rates);
      const extraCents=supplierCents-base.supplierCents;
      if(extraCents<=0||extraCents>10000)continue;
      const paidTotal=sku.itemPriceCents+supplierCents;
      const fee=Math.ceil(paidTotal*0.029)+30;
      if(sku.itemPriceCents-sku.productionCostCents-fee<500)continue;
      choices.push({method,printifyMethod:printifyShippingCode(method),
        supplierCents,extraCents});
    }
  }catch{
    // The INCLUDED base shipping still works. Suppress unverified upgrades.
  }
  return choices;
}
