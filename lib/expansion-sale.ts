import "server-only";
import type { ApprovedMerchSku } from "./keepsake-approved-merch";
import { EXPANSION_SELLABLE_OPTIONS } from "./expansion-sellable-options";
const COSTS:Record<number,{productionCostCents:number;shippingCents:number}>={
  "45740": {
    "productionCostCents": 153,
    "shippingCents": 449
  },
  "68984": {
    "productionCostCents": 2094,
    "shippingCents": 769
  },
  "71929": {
    "productionCostCents": 435,
    "shippingCents": 529
  },
  "72006": {
    "productionCostCents": 378,
    "shippingCents": 529
  },
  "72663": {
    "productionCostCents": 1396,
    "shippingCents": 599
  },
  "72664": {
    "productionCostCents": 1765,
    "shippingCents": 659
  },
  "76266": {
    "productionCostCents": 534,
    "shippingCents": 529
  },
  "88140": {
    "productionCostCents": 1256,
    "shippingCents": 599
  },
  "91357": {
    "productionCostCents": 1256,
    "shippingCents": 599
  },
  "95743": {
    "productionCostCents": 121,
    "shippingCents": 489
  },
  "95744": {
    "productionCostCents": 217,
    "shippingCents": 489
  },
  "96566": {
    "productionCostCents": 2627,
    "shippingCents": 589
  },
  "103599": {
    "productionCostCents": 1263,
    "shippingCents": 589
  },
  "103600": {
    "productionCostCents": 1544,
    "shippingCents": 589
  },
  "242386": {
    "productionCostCents": 1869,
    "shippingCents": 959
  }
};
export function expansionSaleSkus():ApprovedMerchSku[]{
 return EXPANSION_SELLABLE_OPTIONS.flatMap(row=>{
  const cost=COSTS[row.variantId];
  if(!cost)return [];
  const itemPriceCents=row.retailCents-cost.shippingCents;
  const fee=Math.ceil(row.retailCents*.029)+30;
  const margin=row.retailCents-cost.productionCostCents-cost.shippingCents-fee;
  if(row.retailCents%100!==99||margin<500||itemPriceCents<=0)return [];
  return [{
   title:row.title,variantId:row.variantId,option:row.option,
   blueprintId:row.blueprintId,providerId:row.providerId,
   providerName:"U.S.-provider candidate, checked again before checkout",
   printPosition:row.position,printWidth:row.width,printHeight:row.height,
   itemPriceCents,productionCostCents:cost.productionCostCents,
   shippingMethod:row.shippingMethod,estimatedShippingCents:cost.shippingCents,
   modeledContributionCents:margin
  }];
 });
}
export function expansionSaleSku(variantId:number):ApprovedMerchSku|null{
 const found=expansionSaleSkus().filter(v=>v.variantId===variantId);
 return found.length===1?found[0]:null;
}
export const EXPANSION_SALE_TITLES=[...new Set(EXPANSION_SELLABLE_OPTIONS.map(x=>x.title))];
