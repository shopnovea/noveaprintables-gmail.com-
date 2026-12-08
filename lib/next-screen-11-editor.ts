/** Exact supplied product display, not authorization for payment. */
import { NEXT_SCREEN_11_CANDIDATES } from "./next-screen-11-candidates";
import { EXTRA_OWNER_PREVIEWS } from "./extra-owner-product-previews";
export const NEXT_SCREEN_11_EDITOR_OPTIONS = NEXT_SCREEN_11_CANDIDATES.map(x=>({
 id:String(x.variantId),name:x.title,option:x.option,
 width:x.printWidth,height:x.printHeight,position:x.printPositions[0],
 referenceImage:EXTRA_OWNER_PREVIEWS.find(p=>p.title===x.title)?.images[0]??""
}));
