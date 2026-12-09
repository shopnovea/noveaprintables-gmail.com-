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
/** Printify confirms a DTG/DTF-printable Gildan 18500B hoodie blueprint.\n * This is a NEW replacement research candidate, not a verified fixed U.S.\n * provider, SKU, shop cost, or checkout-approved alternative.\n */\nconst printedYouthHoodieCandidate:Pending={\n title:"Youth Heavy Blend Hooded Sweatshirt",category:"Baby & Kids",\n brand:"Gildan 18500B",blueprintId:314\n};\nexport const PENDING_MERCH_PRICE_REVIEW:ReadonlyArray<Pending>=\n [...heldApparel,...photoSelections,...heldExpansion,printedYouthHoodieCandidate].filter((row,index,all)=>
   all.findIndex(other=>other.title===row.title&&other.blueprintId===row.blueprintId)===index);
