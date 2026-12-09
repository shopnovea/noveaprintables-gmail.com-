import {PHONE_CASE_OPTIONS} from "./phone-case-options";
import {SELECTED_NEW_ARRIVALS} from "./selected-new-arrivals";
export const PHONE_CASE_EDITOR_OPTIONS=PHONE_CASE_OPTIONS.map(v=>({
 id:String(v.variantId),name:v.title,option:v.option,
 width:v.printWidth,height:v.printHeight,position:v.printPosition,
 referenceImage:SELECTED_NEW_ARRIVALS.find(p=>p.title===v.title)?.sourceImage??""
}));
