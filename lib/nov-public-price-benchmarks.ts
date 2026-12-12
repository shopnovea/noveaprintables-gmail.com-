/** Public Printify.com regular-plan starting-price benchmarks, checked on
 * December 12, 2026. NOT NOVÉA exact shop manufacturing costs and NOT
 * approved, fixed-provider retail prices.
 *
 * Prices and U.S. shipping shown are regular-plan public "From" offers;
 * many use Printify Choice, which may vary the provider, option and price.
 * Other sizes/colors and print areas can cost more. Benchmarks are for
 * owner planning ONLY.
 * Use the authenticated Printify shop variant.cost and exact fixed U.S.
 * provider shipping before activating any customer checkout.
 *
 * https://printify.com/app/products/356/generic-brand/accessory-pouch
 * https://printify.com/app/products/695/generic-brand/bento-lunch-box
 * https://printify.com/app/products/1179/generic-brand/accessory-zipper-pouch
 * https://printify.com/app/products/975/generic-brand/desk-mats
 * https://printify.com/app/products/352/generic-brand/beach-towel
 * https://printify.com/app/products/562/evergreen/pet-bandana
 * Six more Printify Choice U.S. starting offers, 2026-12-12:
 * https://printify.com/app/products/1734/yupoong/5-panel-trucker-cap/
 * https://printify.com/app/products/7391/q-tees/bib-apron
 * https://printify.com/app/products/582/generic-brand/mouse-pad
 * https://printify.com/app/products/75/generic-brand/journal---ruled-line
 * https://printify.com/app/products/419/generic-brand/pet-bed/
 * https://printify.com/app/products/570/generic-brand/pet-bowl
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
  },
  {blueprintId:1734,title:"5 Panel Trucker Cap",startingProductionCents:1729,startingUSShippingCents:469,supplierPage:"https://printify.com/app/products/1734/yupoong/5-panel-trucker-cap/"},
  {blueprintId:7391,title:"Bib Apron",startingProductionCents:1377,startingUSShippingCents:589,supplierPage:"https://printify.com/app/products/7391/q-tees/bib-apron"},
  {blueprintId:582,title:"Mouse Pad",startingProductionCents:1261,startingUSShippingCents:629,supplierPage:"https://printify.com/app/products/582/generic-brand/mouse-pad"},
  {blueprintId:75,title:"Journal - Ruled Line",startingProductionCents:1476,startingUSShippingCents:549,supplierPage:"https://printify.com/app/products/75/generic-brand/journal---ruled-line"},
  {blueprintId:419,title:"Pet Bed",startingProductionCents:2983,startingUSShippingCents:2729,supplierPage:"https://printify.com/app/products/419/generic-brand/pet-bed/"},
  {blueprintId:570,title:"Pet Bowl",startingProductionCents:2521,startingUSShippingCents:1489,supplierPage:"https://printify.com/app/products/570/generic-brand/pet-bowl"},
  {blueprintId:568,title:"Baby Short Sleeve Onesie®",startingProductionCents:1440,startingUSShippingCents:399,supplierPage:"https://printify.com/app/products/568/gerber-childrenswear/baby-short-sleeve-onesie"},
  {blueprintId:438,title:"Area Rugs",startingProductionCents:2450,startingUSShippingCents:1179,supplierPage:"https://printify.com/app/products/438/generic-brand/area-rugs"},
  {blueprintId:1236,title:"Framed Paper Posters",startingProductionCents:3546,startingUSShippingCents:969,supplierPage:"https://printify.com/app/products/1236/generic-brand/framed-paper-posters/"},
  {blueprintId:585,title:"Baby Swaddle Blanket",startingProductionCents:2731,startingUSShippingCents:639,supplierPage:"https://printify.com/app/products/585/generic-brand/baby-swaddle-blanket"}
];
