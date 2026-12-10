import "server-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {NEXT_SCREEN_11_CANDIDATES,NEXT_SCREEN_11_BASE_CANDIDATES} from "./next-screen-11-candidates";
import {NEXT_SCREEN_11_COSTS} from "./next-screen-11-costs";
import {NEW_EIGHT_COSTS} from "./new-eight-costs";
const APPROVED_COST_ROWS=[...NEXT_SCREEN_11_COSTS,...NEW_EIGHT_COSTS] as const;
/** Owner retail proposals and exact hidden supplier costs. A sale also needs
 * current costs/rates/print areas and an ACTIVE, unique seller product record.
 * At most one fixed provider is approved per Printify variant.
 */
export function nextScreen11Skus():ApprovedMerchSku[]{
 return NEXT_SCREEN_11_CANDIDATES.flatMap(row=>{
  const cost=APPROVED_COST_ROWS.filter(c=>c.title===row.title&&
    c.variantId===row.variantId&&c.providerId===row.providerId&&
    c.blueprintId===row.blueprintId);
  if(cost.length!==1)return [];
  const rowCost=cost[0];
  const fee=Math.ceil(row.retailCents*.029)+30;
  const contribution=row.retailCents-rowCost.productionCostCents-
    rowCost.shippingCents-fee;
  const itemPriceCents=row.retailCents-rowCost.shippingCents;
  if(row.retailCents%100!==99||contribution<500||itemPriceCents<100||
    !row.printPositions.length||row.printWidth<100||row.printHeight<100)
   return [];
  return [{
   title:row.title,variantId:row.variantId,option:row.option,
   blueprintId:row.blueprintId,providerId:row.providerId,
   providerName:"Selected fixed U.S.-address Printify provider",
   printPosition:row.printPositions[0],
   printPositions:[...row.printPositions],decorationMethod:row.decorationMethod,
   printWidth:row.printWidth,printHeight:row.printHeight,
   itemPriceCents,productionCostCents:rowCost.productionCostCents,
   shippingMethod:row.shippingMethod,
   estimatedShippingCents:rowCost.shippingCents,
   modeledContributionCents:contribution
  }];
 });
}
export function nextScreen11Sku(variantId:number):ApprovedMerchSku|null{
 const results=nextScreen11Skus().filter(x=>x.variantId===variantId);
 return results.length===1?results[0]:null;
}
export const NEXT_SCREEN_11_TITLES=[...new Set(NEXT_SCREEN_11_BASE_CANDIDATES.map(x=>x.title))];
