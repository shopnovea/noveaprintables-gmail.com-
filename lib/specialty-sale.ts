import "server-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {SPECIALTY_SUPPLIER_CANDIDATES} from "./specialty-supplier-candidates";

/** Exact supplier cost, print and US delivery audit from the verified owner
 * report. These are not active database records; a style becomes purchasable
 * only after owner-only registration and a fresh supplier/template check. */
import {SPECIALTY_SALE_OPTIONS} from "./specialty-sale-data";
export {SPECIALTY_SALE_OPTIONS};
const supplierByTitle=new Map(SPECIALTY_SUPPLIER_CANDIDATES.map(c=>[c.title,c]));
export function specialtySaleSkus():ApprovedMerchSku[] {
  return SPECIALTY_SALE_OPTIONS.flatMap(row=>{
    const supplier=supplierByTitle.get(row.title);
    if(!supplier||!supplier.blueprintId||!supplier.providerId)return [];
    const itemPriceCents=row.retailCents-row.estimatedShippingCents;
    const fee=Math.ceil(row.retailCents*0.029)+30;
    const margin=row.retailCents-row.productionCostCents-row.estimatedShippingCents-fee;
    if(margin<500||row.retailCents%100!==99||itemPriceCents<100)return [];
    return [{
      title:row.title,variantId:row.variantId,option:row.option,
      blueprintId:supplier.blueprintId,providerId:supplier.providerId,
      providerName:"Verified Printify supplier",
      printPosition:row.printPositions[0],printPositions:[...row.printPositions],
      printWidth:row.printWidth,printHeight:row.printHeight,
      itemPriceCents,productionCostCents:row.productionCostCents,
      shippingMethod:row.shippingMethod,estimatedShippingCents:row.estimatedShippingCents,
      modeledContributionCents:margin
    }];
  });
}
export function specialtySaleSku(variantId:number){
  const found=specialtySaleSkus().filter(v=>v.variantId===variantId);
  return found.length===1?found[0]:null;
}
export function isSpecialtyVariant(variantId:number) {
  return SPECIALTY_SALE_OPTIONS.some(v=>v.variantId===variantId);
}
