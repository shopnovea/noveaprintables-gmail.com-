import "server-only";
import type {ApprovedMerchSku} from "./keepsake-approved-merch";
import {SIMPLE_PROFIT_MAKERS} from "./simple-profit-makers";

/** Owner-approved regular no-Premium candle prices, based on verified supplier records dated 2026-12-10.
 * Prices are total delivered to a US address with basic shipping included.
 * Keep only the three EXACT shop variants with private cost records. All other SIMPLE_PROFIT_MAKERS remain browse/design-only. This allowlist
 * does not create a customer order or publish a product.
 *
 * Modeling: 2.9% + 30¢ estimated processing, 40¢ Dec-2026 seasonal reserve.
 * Refunds, sales tax, ads, other expenses not included.
 */
const OWNER_APPROVED_CANDLES=[
  {
    "title": "Scented Soy Candle",
    "variantId": 80301,
    "blueprintId": 1048,
    "providerId": 219,
    "priceCents": 3199,
    "productionCostCents": 1355,
    "shippingCents": 829,
    "shippingMethod": "standard"
  },
  {
    "title": "Amber Jar Candle",
    "variantId": 105841,
    "blueprintId": 1468,
    "providerId": 219,
    "priceCents": 2599,
    "productionCostCents": 985,
    "shippingCents": 619,
    "shippingMethod": "standard"
  },
  {
    "title": "Black Lid Soy Candle",
    "variantId": 120593,
    "blueprintId": 1943,
    "providerId": 91,
    "priceCents": 2699,
    "productionCostCents": 1028,
    "shippingCents": 679,
    "shippingMethod": "standard"
  },
  {
    "title": "Coconut Apricot Candle",
    "variantId": 107587,
    "blueprintId": 1488,
    "providerId": 70,
    "priceCents": 2499,
    "productionCostCents": 936,
    "shippingCents": 619,
    "shippingMethod": "standard"
  },
  {
    "title": "White Lid Soy Candle",
    "variantId": 74407,
    "blueprintId": 755,
    "providerId": 91,
    "priceCents": 2999,
    "productionCostCents": 1190,
    "shippingCents": 829,
    "shippingMethod": "standard"
  },
  {
    "title": "Frosted Glass Candle",
    "variantId": 114648,
    "blueprintId": 1657,
    "providerId": 70,
    "priceCents": 4099,
    "productionCostCents": 2115,
    "shippingCents": 939,
    "shippingMethod": "standard"
  },
  {
    "title": "Large Soy Candle",
    "variantId": 76262,
    "blueprintId": 805,
    "providerId": 91,
    "priceCents": 3899,
    "productionCostCents": 1806,
    "shippingCents": 1039,
    "shippingMethod": "standard"
  },
  {
    "title": "Tin Candle",
    "variantId": 103124,
    "blueprintId": 1379,
    "providerId": 70,
    "priceCents": 2399,
    "productionCostCents": 897,
    "shippingCents": 549,
    "shippingMethod": "standard"
  },
  {
    "title": "Glass Jar Candle",
    "variantId": 119914,
    "blueprintId": 1695,
    "providerId": 219,
    "priceCents": 3599,
    "productionCostCents": 1560,
    "shippingCents": 989,
    "shippingMethod": "standard"
  },
  {
    "title": "Soy Wax Jar Candle",
    "variantId": 147774,
    "blueprintId": 2665,
    "providerId": 80,
    "priceCents": 2799,
    "productionCostCents": 958,
    "shippingCents": 829,
    "shippingMethod": "standard"
  },
  {
    "title": "Full-Glass Scented Candle",
    "variantId": 73689,
    "blueprintId": 727,
    "providerId": 75,
    "priceCents": 4699,
    "productionCostCents": 2791,
    "shippingCents": 869,
    "shippingMethod": "economy"
  }
] as const;

export const CANDLES_SALE_TITLES=OWNER_APPROVED_CANDLES.map(x=>x.title);
export const CANDLES_VARIANTS=OWNER_APPROVED_CANDLES.map(x=>x.variantId);
export const candleSeasonalAllowanceCents=(date=Date.now())=>
 date>=Date.UTC(2026,9,15)&&date<Date.UTC(2027,0,18)?40:0;
export function candleContributionCents(retailCents:number,costCents:number,
 shippingCents:number,date=Date.now()){
 return retailCents-costCents-shippingCents-
   (Math.ceil(retailCents*.029)+30)-candleSeasonalAllowanceCents(date);
}
export function candleSaleSkus():ApprovedMerchSku[]{
 return OWNER_APPROVED_CANDLES.flatMap(row=>{
  const items=SIMPLE_PROFIT_MAKERS.filter(p=>p.category==="Candles"&&p.title===row.title&&
    p.variantId===row.variantId&&p.blueprintId===row.blueprintId&&
    p.providerId===row.providerId&&p.shippingMethod===row.shippingMethod&&
    p.basicUSShippingCents===row.shippingCents);
  if(items.length!==1)return [];
  const p=items[0];
  const margin=candleContributionCents(row.priceCents,row.productionCostCents,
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
    // approved exact basic US shipping included in the public $xx.99 total.
    itemPriceCents:row.priceCents-row.shippingCents,
    productionCostCents:row.productionCostCents,
    shippingMethod:row.shippingMethod,
    estimatedShippingCents:row.shippingCents,
    modeledContributionCents:margin
  }];
 });
}
export function candleSaleSku(variantId:number):ApprovedMerchSku|null{
 const found=candleSaleSkus().filter(x=>x.variantId===variantId);
 return found.length===1?found[0]:null;
}
