import {SPECIALTY_CATALOG} from "./specialty-catalog";
import {SPECIALTY_SALE_OPTIONS} from "./specialty-sale-data";
export const SPECIALTY_EDITOR_OPTIONS = SPECIALTY_SALE_OPTIONS.map(v=>({
  id:String(v.variantId),name:v.title,option:v.option,
  width:v.printWidth,height:v.printHeight,position:v.printPositions.join("+"),
  referenceImage:SPECIALTY_CATALOG.find(p=>p.title===v.title)?.images?.[0]??""
}));
