import "server-only";
import {getApprovedMerchCatalog} from "./keepsake-approved-merch";
import {additionalApprovedVariants} from "./additional-approved-merch";
import {specialtySaleSkus} from "./specialty-sale";
import {expansionSaleSkus} from "./expansion-sale";
import {nextScreen11Skus} from "./next-screen-11-sale";
import {finalSixSkus} from "./final-six-sale";
import {phoneCaseSkus} from "./phone-case-sale";
import {paperGoodsSaleSkus} from "./paper-goods-sale";
import {candleSaleSkus} from "./candle-sale";
import {longSleeveReplacementSkus} from "./long-sleeve-replacement-sale";
import {youthCompetitorSkus} from "./youth-competitor-sale";
import {budgetGarmentSkus} from "./budget-garment-sale";
import {BABY_KIDS_SALE_OPTIONS} from "./baby-kids-sale-options";
import {KEEPSAKE_PRODUCTS} from "./keepsake-config";

/** Single source for owner-reviewed sale SKUs and supplier-option browsing.
 * Being in this list permits an exact SKU to be audited, but checkout still
 * requires its independent live store, US shipping and manufacturing checks.
 * Catalog variants absent from this list are never marked sale-approved.
 */
export type OptionRow={title:string;blueprintId:number;providerId:number;
  variantId:number;option:string};
type SupplierVariant={id:number;title?:string;is_available?:boolean};
export type SupplierVariantResponse=SupplierVariant[]|{
  variants?:SupplierVariant[]
};
export function allOwnerApproved():OptionRow[]{
  const source:OptionRow[]=[
    ...getApprovedMerchCatalog(),
    ...additionalApprovedVariants(),
    ...specialtySaleSkus(),
    ...expansionSaleSkus(),
    ...nextScreen11Skus(),
    ...finalSixSkus(),
    ...phoneCaseSkus(),
    ...paperGoodsSaleSkus(),
    ...candleSaleSkus(),
    ...longSleeveReplacementSkus(),
    ...youthCompetitorSkus(),
    ...budgetGarmentSkus(),
    ...BABY_KIDS_SALE_OPTIONS.map(row=>({
      title:row.title,blueprintId:row.blueprintId,
      providerId:row.providerId,variantId:row.variantId,option:row.option
    })),
    {
      title:"Personalized Mouse Pad",
      blueprintId:KEEPSAKE_PRODUCTS["mouse-pad"].blueprintId,
      providerId:KEEPSAKE_PRODUCTS["mouse-pad"].providerId,
      variantId:KEEPSAKE_PRODUCTS["mouse-pad"].variantId,
      option:"9 × 8 inches / Rectangle"
    }
  ].filter(row=>Number.isSafeInteger(row.blueprintId)&&
    Number.isSafeInteger(row.providerId)&&
    Number.isSafeInteger(row.variantId)&&
    row.blueprintId>0&&row.providerId>0&&row.variantId>0);
  return source.filter((v,i,arr)=>arr.findIndex(w=>
    w.title===v.title&&w.blueprintId===v.blueprintId&&
    w.providerId===v.providerId&&w.variantId===v.variantId)===i);
}
export function groups(){
 const map=new Map<string,{
   title:string;blueprintId:number;providerId:number;approved:OptionRow[]
 }>();
 for(const row of allOwnerApproved()){
   const key=row.title+"|"+row.blueprintId+"|"+row.providerId;
   const previous=map.get(key);
   if(previous)previous.approved.push(row);
   else map.set(key,{title:row.title,blueprintId:row.blueprintId,
     providerId:row.providerId,approved:[row]});
 }
 return [...map.values()].sort((a,b)=>a.title.localeCompare(b.title)||
   a.providerId-b.providerId);
}
