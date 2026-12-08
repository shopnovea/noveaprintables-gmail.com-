/** Client-safe exact Printify editor options. Checkout is controlled
 * by the server, not by visibility in this menu.
 */
import {FINAL_SIX_OPTIONS} from "./final-six-options";
import {EXTRA_OWNER_PREVIEWS} from "./extra-owner-product-previews";
export const FINAL_SIX_EDITOR_OPTIONS=FINAL_SIX_OPTIONS.map(v=>({
  id:String(v.variantId),name:v.title,option:v.option,
  width:v.printWidth,height:v.printHeight,position:v.printPosition,
  referenceImage:EXTRA_OWNER_PREVIEWS.find(p=>p.title===v.title)?.images[0]??""
}));
