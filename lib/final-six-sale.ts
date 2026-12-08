import "server-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {FINAL_SIX_OPTIONS} from "./final-six-options";
import {FINAL_SIX_COSTS} from "./final-six-costs";
/** Price + exact cost allowlist. Never enough by itself for checkout:
 * active seller listing and live source/cost/shipping/print-area verification
 * are required for every payment. US provider address != US factory proof.
 */
export function finalSixSkus():ApprovedMerchSku[]{
 return FINAL_SIX_OPTIONS.flatMap(v=>{
  const candidates=FINAL_SIX_COSTS.filter(c=>c.variantId===v.variantId);
  if(candidates.length!==1)return [];
  const c=candidates[0],price=v.retailCents;
  const fee=Math.ceil(price*.029)+30;
  const profit=price-c.productionCostCents-c.shippingCents-fee;
  const item=price-c.shippingCents;
  if(price%100!==99||item<100||profit<500||
    v.printWidth<100||v.printHeight<100||!v.decorationMethod)return [];
  return [{
    title:v.title,variantId:v.variantId,option:v.option,
    blueprintId:v.blueprintId,providerId:v.providerId,
    providerName:"Fixed U.S.-address Printify supplier (checked each time)",
    printPosition:v.printPosition,printPositions:[v.printPosition],
    decorationMethod:v.decorationMethod,
    printWidth:v.printWidth,printHeight:v.printHeight,
    itemPriceCents:item,productionCostCents:c.productionCostCents,
    estimatedShippingCents:c.shippingCents,shippingMethod:v.shippingMethod,
    modeledContributionCents:profit
  }];
 });
}
export function finalSixSku(variantId:number):ApprovedMerchSku|null{
 const found=finalSixSkus().filter(v=>v.variantId===variantId);
 return found.length===1?found[0]:null;
}
export const FINAL_SIX_TITLES=[...new Set(FINAL_SIX_OPTIONS.map(v=>v.title))];
