/** Pending NOVÉA supplier/price approval queue. None of these is an
 * authorized checkout SKU. The blueprint is discovery information only.
 * Only a current fixed U.S.-address supplier, verified exact print variant,
 * matching one-position shop manufacturing cost and shipping can produce a
 * private retail proposal. Review does NOT create or publish merchandise.
 */
import {SELECTED_NEW_ARRIVALS} from "./selected-new-arrivals";
import {BABY_KIDS_SALE_TITLES} from "./baby-kids-sale-options";
import {OWNER_SELECTED_SCREENSHOT_PRODUCTS} from "./owner-selected-screenshot-products";
import {PRODUCT_EXPANSION_PREVIEWS} from "./product-expansion-previews";
import {EXTRA_OWNER_PREVIEWS} from "./extra-owner-product-previews";
import {NOV_EXPANSION_BATCH} from "./nov-expansion-batch";

type Pending = {
  title:string; category:string; blueprintId:number; brand:string;
  preferredProviderId?:number;preferredVariantId?:number;
};
const heldBabyOptions:Record<string,{providerId:number;variantId:number}>={
  "Youth Jersey Long Sleeve Tee":{providerId:39,variantId:116728},
  "Softstyle Youth Midweight Hooded Sweatshirt":{providerId:217,variantId:116116},
  "DryBlend Youth Jersey Polo":{providerId:39,variantId:120770},
  "Youth DryBlend T-Shirt":{providerId:39,variantId:114220},
};
const heldApparel:Pending[]=SELECTED_NEW_ARRIVALS
 .filter(p=>p.blueprintId!==null&&(
   p.category==="Clothing"||
   (p.category==="Baby & Kids"&&!BABY_KIDS_SALE_TITLES.some(t=>t===p.title))))
 .map(p=>({
   title:p.title,category:p.category,brand:p.brand,
   blueprintId:p.blueprintId!,
   preferredProviderId:heldBabyOptions[p.title]?.providerId,
   preferredVariantId:heldBabyOptions[p.title]?.variantId,
 }));
const photoSelections:Pending[]=OWNER_SELECTED_SCREENSHOT_PRODUCTS
 .filter(p=>p.blueprintId!==null&&p.existingCatalogTitle===null&&
   p.status!=="hold-uk-shipping")
 .map(p=>({
   title:p.title,category:p.category,brand:p.brand,
   blueprintId:p.blueprintId!,
 }));
const heldExpansion:Pending[]=PRODUCT_EXPANSION_PREVIEWS
 .filter(p=>["Sticker Sheets","Organic Cotton Eco Tote"].includes(p.title))
 .map(p=>({
   title:p.title,category:p.category,brand:p.brand,
   blueprintId:p.blueprintId,
 }));
/** Printify confirms a DTG/DTF-printable Gildan 18500B hoodie blueprint.
 * This is a NEW replacement research candidate, not a verified fixed U.S.
 * provider, SKU, shop cost, or checkout-approved alternative.
 */
const printedYouthHoodieCandidate:Pending={
 title:"Youth Heavy Blend Hooded Sweatshirt",category:"Baby & Kids",
 brand:"Gildan 18500B",blueprintId:314
};
/** Ten newly selected, not-yet-approved accessory, apron and tablet
 * products. They are deliberately price-review candidates, never sale SKUs. */
export const NEW_EIGHT_PRICE_REVIEW_TITLES = [
  "Sublimation Socks",
  "Classic Dad Cap",
  "Accessory Pouch w T-bottom",
  "Custom Pin Buttons",
  "Cushioned Crew Socks",
  "Poker Playing Cards",
  "Kitchen Apron",
  "Full-Length Apron",
  "Waist Apron with Pockets",
  "Tablet Folio Case"
] as const;
const newEightTitles = new Set<string>(NEW_EIGHT_PRICE_REVIEW_TITLES);
const fixedApronSuppliers:Record<string,{providerId:number;variantId:number}>={
 "Kitchen Apron":{providerId:80,variantId:397068},
 "Full-Length Apron":{providerId:217,variantId:250676},
 "Waist Apron with Pockets":{providerId:217,variantId:316169},
};
const newEight:Pending[]=EXTRA_OWNER_PREVIEWS.filter(p=>newEightTitles.has(p.title))
 .map(p=>({title:p.title,category:p.category,blueprintId:p.blueprintId,brand:p.brand,
   preferredProviderId:fixedApronSuppliers[p.title]?.providerId,
   preferredVariantId:fixedApronSuppliers[p.title]?.variantId}));
if(newEight.length!==NEW_EIGHT_PRICE_REVIEW_TITLES.length)
 throw new Error("Selected supplier review records are incomplete.");
export const PENDING_MERCH_PRICE_REVIEW:ReadonlyArray<Pending>=
 [...heldApparel,...photoSelections,...heldExpansion,printedYouthHoodieCandidate,
  ...newEight,...NOV_EXPANSION_BATCH].filter((row,index,all)=>
   all.findIndex(other=>other.title===row.title&&other.blueprintId===row.blueprintId)===index);
