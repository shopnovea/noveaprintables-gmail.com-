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
  {blueprintId:585,title:"Baby Swaddle Blanket",startingProductionCents:2731,startingUSShippingCents:639,supplierPage:"https://printify.com/app/products/585/generic-brand/baby-swaddle-blanket"},
  {blueprintId:608,title:"Mouse Pad (Rectangle)",startingProductionCents:495,startingUSShippingCents:619,supplierPage:"https://printify.com/app/products/608/generic-brand/mouse-pad-rectangle"},
  {blueprintId:1404,title:"Softcover Journal (with Inside Prints)",startingProductionCents:826,startingUSShippingCents:549,supplierPage:"https://printify.com/app/products/1404/generic-brand/softcover-journal-with-inside-prints"},
  {blueprintId:643,title:"Cutting Board",startingProductionCents:2820,startingUSShippingCents:1519,supplierPage:"https://printify.com/app/products/643/generic-brand/cutting-board"},
  {blueprintId:507,title:"Canvas Tote Bag, 5-Color Straps",startingProductionCents:1874,startingUSShippingCents:609,supplierPage:"https://printify.com/app/products/507/generic-brand/canvas-tote-bag-5-color-straps"},
  {blueprintId:157,title:"Kids Heavy Cotton™ Tee",startingProductionCents:713,startingUSShippingCents:399,supplierPage:"https://printify.com/app/products/157/gildan/kids-heavy-cotton-tee"},
  {blueprintId:566,title:"Pet Tag",startingProductionCents:1146,startingUSShippingCents:569,supplierPage:"https://printify.com/app/products/566/generic-brand/pet-tag"},
  {blueprintId:479,title:"Black Mug (11oz, 15oz)",startingProductionCents:711,startingUSShippingCents:579,supplierPage:"https://printify.com/app/products/479/generic-brand/black-mug-11oz-15oz"},
  {blueprintId:486,title:"Spiral Bound Journal",startingProductionCents:1176,startingUSShippingCents:619,supplierPage:"https://printify.com/app/products/486/generic-brand/spiral-bound-journal"},
  {blueprintId:807,title:"Hardboard Back Coaster",startingProductionCents:614,startingUSShippingCents:569,supplierPage:"https://printify.com/app/products/807/generic-brand/hardboard-back-coaster"},
  {blueprintId:1152,title:"Black Mug, 15oz",startingProductionCents:877,startingUSShippingCents:869,supplierPage:"https://printify.com/app/products/1152/generic-brand/black-mug-15oz"},
  {blueprintId:1680,title:"Clear Glass Mug with Handle, 10oz",startingProductionCents:1962,startingUSShippingCents:659,supplierPage:"https://printify.com/app/products/1680/generic-brand/clear-glass-mug-with-handle-10oz"},
  {blueprintId:284,title:"Matte Horizontal Posters",startingProductionCents:496,startingUSShippingCents:519,supplierPage:"https://printify.com/app/products/284/generic-brand/tiktok"},
  {blueprintId:623,title:"Pet Feeding Mats",startingProductionCents:1685,startingUSShippingCents:559,supplierPage:"https://printify.com/app/products/623/generic-brand/pet-feeding-mats"},
  {blueprintId:10664,title:"Hardcover Journal Matte (Blank)",startingProductionCents:1058,startingUSShippingCents:619,supplierPage:"https://printify.com/app/products/10664/generic-brand/hardcover-journal-matte-blank"},
  {blueprintId:1632,title:"Ceramic Decoration Ornament, (1pc)",startingProductionCents:490,startingUSShippingCents:479,supplierPage:"https://printify.com/app/products/1632/generic-brand/ceramic-decoration-ornament-1pc"},
  {blueprintId:5117,title:"6-Can Cube Cooler",startingProductionCents:1893,startingUSShippingCents:959,supplierPage:"https://printify.com/app/products/5117/port-authority/6-can-cube-cooler"},
  {blueprintId:1532,title:"PU Leather Mouse Mat",startingProductionCents:1426,startingUSShippingCents:499,supplierPage:"https://printify.com/app/products/1532/generic-brand/pu-leather-mouse-mat"},
  {blueprintId:5336,title:"Leather Placemat",startingProductionCents:911,startingUSShippingCents:619,supplierPage:"https://printify.com/app/products/5336/generic-brand/leather-placemat"},
  {blueprintId:5392,title:"Access Cap",startingProductionCents:2295,startingUSShippingCents:469,supplierPage:"https://printify.com/app/products/5392/as-colour/access-cap"},
  {blueprintId:76,title:"Journal - Blank",startingProductionCents:1476,startingUSShippingCents:549,supplierPage:"https://printify.com/app/products/76/generic-brand/journal-blank"},
  {blueprintId:1502,title:"Framed Poster, Multi-Color",startingProductionCents:2788,startingUSShippingCents:999,supplierPage:"https://printify.com/app/products/1502/generic-brand/framed-poster-multi-color/"},
  {blueprintId:10601,title:"Faux Leather Journal (Engraving)",startingProductionCents:2571,startingUSShippingCents:619,supplierPage:"https://printify.com/app/products/10601/generic-brand/faux-leather-journal-engraving"},
  {blueprintId:10657,title:"AirTag Cover Keychain",startingProductionCents:1313,startingUSShippingCents:439,supplierPage:"https://printify.com/app/products/10657/generic-brand/airtag-cover-keychain"},
  {blueprintId:957,title:"Car Floor Mats, 1pc",startingProductionCents:1315,startingUSShippingCents:1579,supplierPage:"https://printify.com/app/products/957/generic-brand/car-floor-mats-1pc"},
  {blueprintId:11384,title:"Large Faux Leather Journal (Engraving) - synthetic, no animal-derived materials",startingProductionCents:3287,startingUSShippingCents:829,supplierPage:"https://printify.com/app/products/11384/generic-brand/large-faux-leather-journal-engraving-synthetic-no-animal-derived-materials"},
  {blueprintId:12677,title:"8oz Flask",startingProductionCents:2787,startingUSShippingCents:799,supplierPage:"https://printify.com/app/products/12677/generic-brand/8oz-flask"}
];
