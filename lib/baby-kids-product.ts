import "server-only";
import {parseMerchType} from "./merch-product-type";
import {getKeepsakeProduct} from "./keepsake-config";
import type {KeepsakeProduct} from "./keepsake-config";
import {resolveBabyKidsVariant} from "./baby-kids-variant-resolver";
import {verifyBabyKidsSupplierSku} from "./baby-kids-supplier-verification";
import {longSleeveReplacementSku,verifyLongSleeveReplacementSupplier} from "./long-sleeve-replacement-sale";
import {youthCompetitorSku,verifyYouthCompetitorSupplier} from "./youth-competitor-sale";
import {budgetGarmentSku,verifyBudgetGarment} from "./budget-garment-sale";
import {resolveExpansionSku} from "./novea-expansion-sale";
/**
 * Existing merchandise stays on its stable approved allowlist.
 * Only the explicitly released Baby & Kids sample SKU needs a live
 * supplier lookup for print pixel dimensions before artwork upload,
 * payment, webhook recording and manual Printify fulfillment.
 */
export async function resolveKeepsakeProduct(productType:string):Promise<KeepsakeProduct>{
 const parsed=parseMerchType(productType);
 const spot=parsed?.spot??null;
 // A customer-chosen print spot exists only for the released expansion
 // catalog; every fixed product keeps its own approved print spot.
 const id=parsed?parsed.variantId:null;
 if(spot&&id!==null){
  // Fixed products (replacement, youth, budget, Baby & Kids, registered
  // merchandise) never take a chosen spot.
  let fixedProduct=!!(longSleeveReplacementSku(id)||youthCompetitorSku(id)||budgetGarmentSku(id));
  if(!fixedProduct){try{getKeepsakeProduct("merch-"+id);fixedProduct=true;}catch{/* not a fixed product */}}
  if(!fixedProduct&&await resolveBabyKidsVariant(id))fixedProduct=true;
  if(fixedProduct)throw new Error("This product prints in one fixed spot.");
  const expansion=await resolveExpansionSku(id,spot);
  if(!expansion)throw new Error("Chosen print spot is not available for this product.");
  return expansionKeepsake(expansion);
 }
 const replacement=id!==null?longSleeveReplacementSku(id):null;
 if(replacement){
  const sku=await verifyLongSleeveReplacementSupplier(replacement);
  const maximum=sku.itemPriceCents+sku.estimatedShippingCents-
   (Math.ceil((sku.itemPriceCents+sku.estimatedShippingCents)*.029)+30)-500;
  if(maximum<sku.productionCostCents+sku.estimatedShippingCents)
   throw new Error("Replacement supplier price no longer approved.");
  return {
   name:"NOVÉA Personalized "+sku.title+" — "+sku.option,
   productId:"",blueprintId:sku.blueprintId,providerId:sku.providerId,
   variantId:sku.variantId,priceCents:sku.itemPriceCents,
   shippingCents:sku.estimatedShippingCents,currency:"usd",
   printWidth:sku.printWidth,printHeight:sku.printHeight,
   quantity:1,approvalVersion:"1",maxFulfillmentCostCents:maximum,
   shippingPreference:"cheapest",printPosition:sku.printPosition,
   decorationMethod:sku.decorationMethod,basicShippingMethod:sku.shippingMethod,
   enabled:true
  };
 }
 // These previously owner-released fixed garments are separate from the
 // eleven Baby & Kids dynamic-supplier options. Maintain their exact
 // existing price, supplier, single printed front and release gates.
 const youth=id!==null?youthCompetitorSku(id):null;
 const budget=id!==null?budgetGarmentSku(id):null;
 const fixed=youth??budget;
 if(fixed){
  if(youth)await verifyYouthCompetitorSupplier(youth);
  else if(budget)await verifyBudgetGarment(budget);
  const sku=fixed;
  const maximum=sku.itemPriceCents+sku.estimatedShippingCents-
   (Math.ceil((sku.itemPriceCents+sku.estimatedShippingCents)*.029)+30)-500;
  if(maximum<sku.productionCostCents+sku.estimatedShippingCents)
   throw new Error("Fixed garment supplier price no longer approved.");
  return {
   name:"NOVÉA Personalized "+sku.title+" — "+sku.option,
   productId:"",blueprintId:sku.blueprintId,providerId:sku.providerId,
   variantId:sku.variantId,priceCents:sku.itemPriceCents,
   shippingCents:sku.estimatedShippingCents,currency:"usd",
   printWidth:sku.printWidth,printHeight:sku.printHeight,
   quantity:1,approvalVersion:"1",maxFulfillmentCostCents:maximum,
   shippingPreference:"cheapest",printPosition:sku.printPosition,
   printPositions:sku.printPositions,decorationMethod:sku.decorationMethod,
   basicShippingMethod:sku.shippingMethod,enabled:true
  };
 }
 const option=id!==null?await resolveBabyKidsVariant(id):null;
 if(!option){
  // Existing registered merchandise always takes precedence over the new
  // expansion. Never let a matching numerical Printify variant ID silently
  // remap an already-selling product's provider, print area or price.
  try{return getKeepsakeProduct(productType);}
  catch(error){
   if(!(error instanceof Error&&error.message==="Unsupported keepsake product."))
    throw error;
  }
  const expansion=id!==null?await resolveExpansionSku(id):null;
  if(expansion)return expansionKeepsake(expansion);
  throw new Error("Unsupported keepsake product.");
 }
 const sku=await verifyBabyKidsSupplierSku(id!);
 const maximum=sku.itemPriceCents+sku.estimatedShippingCents-
  (Math.ceil((sku.itemPriceCents+sku.estimatedShippingCents)*.029)+30)-500;
 if(maximum<sku.productionCostCents+sku.estimatedShippingCents)
  throw new Error("Baby & Kids supplier price is no longer approved.");
 return {
  name:"NOVÉA Personalized "+sku.title+" — "+sku.option,
  productId:"",
  blueprintId:sku.blueprintId,providerId:sku.providerId,variantId:sku.variantId,
  priceCents:sku.itemPriceCents,shippingCents:sku.estimatedShippingCents,
  currency:"usd",printWidth:sku.printWidth,printHeight:sku.printHeight,
  quantity:1,approvalVersion:"1",maxFulfillmentCostCents:maximum,
  shippingPreference:"cheapest",printPosition:sku.printPosition,
  decorationMethod:sku.decorationMethod,basicShippingMethod:sku.shippingMethod,
  enabled:true
 };
}

/** Keepsake config for a released expansion SKU (shared by the usual spot and
 * a customer-chosen spot). Same $5 contribution and allowance check. */
function expansionKeepsake(expansion:NonNullable<Awaited<ReturnType<typeof resolveExpansionSku>>>):KeepsakeProduct{
   const allIn=expansion.itemPriceCents+expansion.estimatedShippingCents;
   const fee=Math.ceil(allIn*.029)+30;
   const maximum=allIn-fee-500;
   if(maximum<expansion.productionCostCents+expansion.estimatedShippingCents+100)
    throw new Error("Owner expansion shipping-included price does not meet the $5 contribution and allowance.");
   return{
    name:"NOVÉA Personalized "+expansion.title+" — "+expansion.option,
    productId:"",blueprintId:expansion.blueprintId,providerId:expansion.providerId,
    variantId:expansion.variantId,priceCents:expansion.itemPriceCents,
    shippingCents:expansion.estimatedShippingCents,currency:"usd",
    printWidth:expansion.printWidth,printHeight:expansion.printHeight,
    quantity:1,approvalVersion:"1",maxFulfillmentCostCents:maximum,
    shippingPreference:"cheapest",printPosition:expansion.printPosition,
    printPositions:expansion.printPositions,
    ...(expansion.duplex?{duplex:true}:{}),
    decorationMethod:expansion.decorationMethod,
    basicShippingMethod:expansion.shippingMethod,enabled:true
   };
}

/** Print spots a customer may pick for this exact option (owner, 12/21),
 * or [] when the product prints in one fixed spot. Read-only. */
export async function customerSpotChoices(id:number):Promise<{defaultSpot:string;spots:Array<{position:string;width:number;height:number}>;duplex?:{width:number;height:number}}>{
 const none={defaultSpot:"",spots:[]};
 if(longSleeveReplacementSku(id)||youthCompetitorSku(id)||budgetGarmentSku(id))return none;
 try{getKeepsakeProduct("merch-"+id);return none;}catch{/* not fixed */}
 if(await resolveBabyKidsVariant(id))return none;
 const sku=await resolveExpansionSku(id).catch(()=>null);
 // Owner 12/29: cards with a same-size back can be designed Front & back.
 if(sku?.duplexSize)return {defaultSpot:sku.printPosition,spots:[],duplex:sku.duplexSize};
 if(!sku?.spotChoices||sku.spotChoices.length<2)return none;
 return {defaultSpot:sku.printPosition,spots:sku.spotChoices};
}
