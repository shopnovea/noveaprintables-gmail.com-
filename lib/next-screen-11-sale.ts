import "server-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {NEXT_SCREEN_11_BASE_CANDIDATES} from "./next-screen-11-candidates";
import {NEXT_SCREEN_11_COSTS} from "./next-screen-11-costs";
import {NEW_EIGHT_CANDIDATES} from "./new-eight-candidates";
import {NEW_EIGHT_COSTS} from "./new-eight-costs";
import {youthCompetitorSkus} from "./youth-competitor-sale";
import {longSleeveReplacementSkus} from "./long-sleeve-replacement-sale";
import {budgetGarmentSkus} from "./budget-garment-sale";
// Private quotes are blocked until a separate, explicit server-side retail-release flag.
const APPROVED_COST_ROWS=[...NEXT_SCREEN_11_COSTS,...NEW_EIGHT_COSTS] as const;
/** Owner retail proposals and exact hidden supplier costs. A sale also needs
 * current costs/rates/print areas and an ACTIVE, unique seller product record.
 * At most one fixed provider is approved per Printify variant.
 */
export function nextScreen11Skus():ApprovedMerchSku[]{
 // The 20 new cost quotes are not retail authorizations. They cannot
 // become orderable merely because a matching product row already exists.
 const quoteRows=NEW_EIGHT_CANDIDATES.filter(v=>v.title!=="Apron (AOP)");
 const uniqueQuoteIds=new Set(quoteRows.map(v=>v.variantId));
 const quoteRelease=process.env.NOVEA_PRIVATE_QUOTES_FOR_SALE==="true"&&
   quoteRows.length===20&&uniqueQuoteIds.size===20&&
   quoteRows.every(v=>privateQuoteNewEightSku(v.variantId)!==null);
 const rows=quoteRelease?[...NEXT_SCREEN_11_BASE_CANDIDATES,...quoteRows]:
   [...NEXT_SCREEN_11_BASE_CANDIDATES];
 const approved=rows.flatMap(row=>{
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
 // A separately owner-approved Sport-Tek youth replacement is included
 // only with its own explicit production release, never as the old Gildan.
 return [...approved,...youthCompetitorSkus(),...budgetGarmentSkus(),...longSleeveReplacementSkus()];
}
export function nextScreen11Sku(variantId:number):ApprovedMerchSku|null{
 const results=nextScreen11Skus().filter(x=>x.variantId===variantId);
 return results.length===1?results[0]:null;
}
export const NEXT_SCREEN_11_TITLES=[...new Set(NEXT_SCREEN_11_BASE_CANDIDATES.map(x=>x.title))];

/** Owner-only quote inspection. NOT added to nextScreen11Skus() or checkout.
 * Returning a quote here never authorizes a product listing or payment.
 */
export function privateQuoteNewEightSku(variantId:number):ApprovedMerchSku|null{
 const rows=NEW_EIGHT_CANDIDATES.filter(v=>v.variantId===variantId);
 if(rows.length!==1)return null;
 const row=rows[0];
 const costs=NEW_EIGHT_COSTS.filter(c=>c.variantId===row.variantId&&
   c.blueprintId===row.blueprintId&&c.providerId===row.providerId&&
   c.title===row.title&&c.retailCents===row.retailCents&&
   c.shippingMethod===row.shippingMethod);
 if(costs.length!==1)return null;
 const cost=costs[0];
 const fee=Math.ceil(row.retailCents*.029)+30;
 const contribution=row.retailCents-cost.productionCostCents-cost.shippingCents-fee;
 const itemPriceCents=row.retailCents-cost.shippingCents;
 if(row.retailCents%100!==99||contribution<540||itemPriceCents<100||
   !row.printPositions.length||row.printWidth<100||row.printHeight<100)
  return null;
 return {
  title:row.title,variantId:row.variantId,option:row.option,
  blueprintId:row.blueprintId,providerId:row.providerId,
  providerName:"Fixed US-address Printify provider (private quote)",
  printPosition:row.printPositions[0],printPositions:[...row.printPositions],
  decorationMethod:row.decorationMethod,
  printWidth:row.printWidth,printHeight:row.printHeight,
  itemPriceCents,productionCostCents:cost.productionCostCents,
  shippingMethod:row.shippingMethod,estimatedShippingCents:cost.shippingCents,
  modeledContributionCents:contribution
 };
}
