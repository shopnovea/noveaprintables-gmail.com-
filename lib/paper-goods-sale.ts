import "server-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {SIMPLE_PROFIT_MAKERS} from "./simple-profit-makers";

/** Owner-confirmed 2026-12-10 regular (non-Premium) Printify quotations.
 * Prices are total delivered to a US address with basic shipping included.
 * Keep only the three EXACT shop variants with private cost records. The
 * rest of SIMPLE_PROFIT_MAKERS remain browse/design-only. This allowlist
 * does not create a customer order or publish a product.
 *
 * Modeling: 2.9% + 30¢ estimated processing, 40¢ Dec-2026 seasonal reserve.
 * Refunds, sales tax, ads, other expenses not included.
 */
const OWNER_APPROVED_PAPER_GOODS=[
 {title:"Hardcover Journal",variantId:65223,blueprintId:485,providerId:28,
  priceCents:2599,productionCostCents:1059,shippingCents:549,shippingMethod:"economy"},
 {title:"Spiral Notebook",variantId:34240,blueprintId:74,providerId:1,
  priceCents:2399,productionCostCents:829,shippingCents:549,shippingMethod:"economy"},
 {title:"Gloss Poster",variantId:95727,blueprintId:1267,providerId:215,
  priceCents:2299,productionCostCents:780,shippingCents:549,shippingMethod:"standard"}
] as const;

export const PAPER_GOODS_SALE_TITLES=OWNER_APPROVED_PAPER_GOODS.map(x=>x.title);
export const PAPER_GOODS_VARIANTS=OWNER_APPROVED_PAPER_GOODS.map(x=>x.variantId);
export const paperGoodsSeasonalAllowanceCents=(date=Date.now())=>
 date>=Date.UTC(2026,9,15)&&date<Date.UTC(2027,0,18)?40:0;
export function paperGoodsContributionCents(retailCents:number,costCents:number,
 shippingCents:number,date=Date.now()){
 return retailCents-costCents-shippingCents-
   (Math.ceil(retailCents*.029)+30)-paperGoodsSeasonalAllowanceCents(date);
}
export function paperGoodsSaleSkus():ApprovedMerchSku[]{
 return OWNER_APPROVED_PAPER_GOODS.flatMap(row=>{
  const items=SIMPLE_PROFIT_MAKERS.filter(p=>p.title===row.title&&
    p.variantId===row.variantId&&p.blueprintId===row.blueprintId&&
    p.providerId===row.providerId&&p.shippingMethod===row.shippingMethod&&
    p.basicUSShippingCents===row.shippingCents);
  if(items.length!==1)return [];
  const p=items[0];
  const margin=paperGoodsContributionCents(row.priceCents,row.productionCostCents,
    row.shippingCents);
  if(row.priceCents%100!==99||margin<800||
    !Number.isSafeInteger(p.printWidth)||!Number.isSafeInteger(p.printHeight)||
    p.printWidth<=0||p.printHeight<=0)return [];
  return [{
    title:row.title,variantId:row.variantId,option:p.option,
    blueprintId:row.blueprintId,providerId:row.providerId,
    providerName:"Verified US Printify provider — refreshed at checkout",
    printPosition:p.printPosition,
    printWidth:p.printWidth,printHeight:p.printHeight,
    // Approved product record stores the item portion. Checkout includes
    // $5.49 verified US basic shipping in the public $xx.99 total.
    itemPriceCents:row.priceCents-row.shippingCents,
    productionCostCents:row.productionCostCents,
    shippingMethod:row.shippingMethod,
    estimatedShippingCents:row.shippingCents,
    modeledContributionCents:margin
  }];
 });
}
export function paperGoodsSaleSku(variantId:number):ApprovedMerchSku|null{
 const found=paperGoodsSaleSkus().filter(x=>x.variantId===variantId);
 return found.length===1?found[0]:null;
}
