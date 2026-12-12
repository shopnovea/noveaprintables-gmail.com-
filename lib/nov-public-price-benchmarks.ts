/** Public Printify.com regular-plan starting-price benchmarks, checked on
 * December 12, 2026. NOT NOVÉA exact shop manufacturing costs and NOT
 * approved, fixed-provider retail prices.
 *
 * Price and basic U.S. shipping shown are Printify Choice "From" offers;
 * Choice can vary the actual fulfiller, option and price. One option may be
 * dearer. These quotes are useful for owner planning ONLY.
 * Use the authenticated Printify shop variant.cost and exact fixed U.S.
 * provider shipping before activating any customer checkout.
 *
 * https://printify.com/app/products/356/generic-brand/accessory-pouch
 * https://printify.com/app/products/695/generic-brand/bento-lunch-box
 * https://printify.com/app/products/1179/generic-brand/accessory-zipper-pouch
 * https://printify.com/app/products/975/generic-brand/desk-mats
 * https://printify.com/app/products/352/generic-brand/beach-towel
 * https://printify.com/app/products/562/evergreen/pet-bandana
 */
export type NoveaPublicBenchmark={
  blueprintId:number;
  title:string;
  startingProductionCents:number;
  startingUSShippingCents:number;
  supplierPage:string;
};
export const NOV_PUBLIC_PRICE_BENCHMARKS:ReadonlyArray<NoveaPublicBenchmark>=[
  {
    blueprintId:356,title:"Accessory Pouch",
    startingProductionCents:815,startingUSShippingCents:495,
    supplierPage:"https://printify.com/app/products/356/generic-brand/accessory-pouch"
  },
  {
    blueprintId:695,title:"Bento Lunch Box",
    startingProductionCents:2764,startingUSShippingCents:619,
    supplierPage:"https://printify.com/app/products/695/generic-brand/bento-lunch-box"
  },
  {
    blueprintId:1179,title:"Accessory Zipper Pouch",
    startingProductionCents:692,startingUSShippingCents:495,
    supplierPage:"https://printify.com/app/products/1179/generic-brand/accessory-zipper-pouch"
  },
  {
    blueprintId:975,title:"Desk Mats",
    startingProductionCents:1049,startingUSShippingCents:739,
    supplierPage:"https://printify.com/app/products/975/generic-brand/desk-mats"
  },
  {
    blueprintId:352,title:"Beach Towel",
    startingProductionCents:2370,startingUSShippingCents:839,
    supplierPage:"https://printify.com/app/products/352/generic-brand/beach-towel"
  },
  {
    blueprintId:562,title:"Pet Bandana",
    startingProductionCents:1450,startingUSShippingCents:569,
    supplierPage:"https://printify.com/app/products/562/evergreen/pet-bandana"
  }
];
