/** Exact artwork dimensions and fixed supplier photos for the thirteen
 * quoted apron options. Editor visibility is not retail authorization.
 */
import {NEW_EIGHT_CANDIDATES} from "./new-eight-candidates";
import {EXTRA_OWNER_PREVIEWS} from "./extra-owner-product-previews";
const eligibleTitles=new Set(["Kitchen Apron","Full-Length Apron","Waist Apron with Pockets"]);
export const NEW_APRON_EDITOR_OPTIONS=NEW_EIGHT_CANDIDATES
 .filter(x=>eligibleTitles.has(x.title))
 .map(x=>({
  id:String(x.variantId),
  name:x.title,
  option:x.option,
  width:x.printWidth,
  height:x.printHeight,
  position:x.printPositions[0],
  referenceImage:EXTRA_OWNER_PREVIEWS.find(p=>p.title===x.title)?.images[0]??""
 }));
