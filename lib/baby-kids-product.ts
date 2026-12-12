import "server-only";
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
 const matched=/^merch-([1-9][0-9]{1,8})$/.exec(productType);
 const id=matched?Number(matched[1]):null;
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
  if(expansion){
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
    decorationMethod:expansion.decorationMethod,
    basicShippingMethod:expansion.shippingMethod,enabled:true
   };
  }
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
