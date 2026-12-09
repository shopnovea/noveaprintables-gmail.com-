import "server-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {PHONE_CASE_OPTIONS} from "./phone-case-options";
/** Fixed cost, print dimensions and shipping allowance; live guard required. */
export function phoneCaseSkus():ApprovedMerchSku[]{
 return PHONE_CASE_OPTIONS.flatMap(v=>{
  const total=v.retailCents,cost=v.productionCostCents,shipping=v.shippingCents;
  const fee=Math.ceil(total*.029)+30;
  if(total%100!==99||total-cost-shipping-fee<500||
     v.printWidth<100||v.printHeight<100)return [];
  return [{
   title:v.title,variantId:v.variantId,option:v.option,
   blueprintId:v.blueprintId,providerId:v.providerId,
   providerName:"Fixed U.S.-address Printify provider; checked before payment",
   printPosition:v.printPosition,printPositions:[v.printPosition],
   decorationMethod:v.decorationMethod,
   printWidth:v.printWidth,printHeight:v.printHeight,
   itemPriceCents:total-shipping,productionCostCents:cost,
   estimatedShippingCents:shipping,shippingMethod:v.shippingMethod,
   modeledContributionCents:total-cost-shipping-fee
  }];
 });
}
export function phoneCaseSku(id:number):ApprovedMerchSku|null{
 const found=phoneCaseSkus().filter(s=>s.variantId===id);
 return found.length===1?found[0]:null;
}

export {PHONE_CASE_TITLES} from "./phone-case-options";
