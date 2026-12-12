/**
 * NOVÉA bulk product discovery wave — December 2026.
 *
 * These are 19 DISTINCT Printify catalog blueprints publicly identified
 * for a SINGLE owner-side supplier/pricing review batch.
 *
 * NO listing is sellable just because it is present here. No estimated
 * Printify Premium prices or catalog "from" costs may be used as exact
 * manufacturing cost. Each style requires:
 * - fixed U.S.-address provider with valid print area and real photos;
 * - matching exact Printify shop production cost and U.S. base shipping;
 * - at least $8 modelled contribution after processing + seasonal reserve;
 * - complete NOVÉA editor + approved owner retail + active seller listing;
 * - passing exact-variant checkout, fulfillment and supplier checks.
 *
 * This metadata stays OUT of the public shop and SKU sale allowlists until
 * approved. Names are unique product blanks, NOT size/color variants.
 */
export type BatchExpansionCandidate={
  title:string;category:string;blueprintId:number;brand:string;
  catalogUrl:string;
};
export const NOV_EXPANSION_BATCH:ReadonlyArray<BatchExpansionCandidate>=[
  {"title":"Bath Mat","category":"Home Decor","blueprintId":254,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/254/generic-brand/bath-mat"},
  {"title":"Spun Polyester Square Pillowcase","category":"Home Decor","blueprintId":229,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/229/generic-brand/spun-polyester-square-pillowcase"},
  {"title":"Plush Fleece Blanket","category":"Home Decor","blueprintId":993,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/993/generic-brand/plush-fleece-blanket"},
  {"title":"Sherpa Fleece Blanket","category":"Home Decor","blueprintId":238,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/238/generic-brand/sherpa-fleece-blanket"},
  {"title":"Woven Blanket","category":"Home Decor","blueprintId":1626,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/1626/generic-brand/woven-blanket"},
  {"title":"Drawstring Bag","category":"Tote Bags","blueprintId":414,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/414/generic-brand/drawstring-bag"},
  {"title":"Hardcover Photo Book","category":"Journals & Notebooks","blueprintId":2737,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/2737/generic-brand/hardcover-photo-book"},
  {"title":"Indoor Wall Tapestry","category":"Wall Art & Posters","blueprintId":241,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/241/generic-brand/indoor-wall-tapestry"},
  {"title":"Clip-on Pet Bandana","category":"Pet Accessories","blueprintId":1672,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/1672/generic-brand/clip-on-pet-bandana"},
  {"title":"Pet Bandana Collar","category":"Pet Accessories","blueprintId":563,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/563/generic-brand/pet-bandana-collar"},
  {"title":"Clip-on Pet Collar","category":"Pet Accessories","blueprintId":1677,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/1677/generic-brand/clip-on-pet-collar"},
  {"title":"Retractable Pet Leash","category":"Pet Accessories","blueprintId":2791,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/2791/generic-brand/retractable-pet-leash"},
  {"title":"Microfiber Tea Towel","category":"Kitchen & Dining","blueprintId":1169,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/1169/generic-brand/microfiber-tea-towel"},
  {"title":"Tea Towel","category":"Kitchen & Dining","blueprintId":677,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/677/generic-brand/tea-towel"},
  {"title":"Laptop Sleeve","category":"Phone Cases & Accessories","blueprintId":429,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/429/generic-brand/laptop-sleeve"},
  {"title":"Water-Resistant Laptop Sleeve","category":"Phone Cases & Accessories","blueprintId":648,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/648/generic-brand/laptop-sleeve"},
  {"title":"AirPod Cases (AOP)","category":"Phone Cases & Accessories","blueprintId":1505,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/1505/generic-brand/airpod-cases-aop"},
  {"title":"AirPods and AirPods Pro Case Cover","category":"Phone Cases & Accessories","blueprintId":619,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/619/generic-brand/airpods-and-airpods-pro-case-cover"},
  {"title":"Shower Curtains","category":"Home Decor","blueprintId":235,"brand":"Generic brand","catalogUrl":"https://printify.com/app/products/235/generic-brand/shower-curtains"},
];
export const NOV_EXPANSION_BATCH_TITLES=NOV_EXPANSION_BATCH.map(x=>x.title);
if(new Set(NOV_EXPANSION_BATCH.map(x=>x.blueprintId)).size!==NOV_EXPANSION_BATCH.length||
   new Set(NOV_EXPANSION_BATCH_TITLES).size!==NOV_EXPANSION_BATCH.length)
  throw Error("NOVÉA research batch contains repeated product styles");
