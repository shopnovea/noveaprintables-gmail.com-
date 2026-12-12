/** Fixed-supplier, owner-quoted accessories already covered by NOVÉA's
 * live /api/merch-availability and merchandise checkout safeguards.
 * Single print layout is for editing; multi-position items still need
 * their approved duplicate placement as configured by the supplier.
 * This file is NOT a new retail price or payment allowlist.
 */
import {NEW_EIGHT_CANDIDATES} from "./new-eight-candidates";
import {EXTRA_OWNER_PREVIEWS} from "./extra-owner-product-previews";

const accessoryTitles=new Set([
  "Sublimation Socks","Classic Dad Cap","Accessory Pouch w T-bottom",
  "Custom Pin Buttons","Cushioned Crew Socks","Poker Playing Cards",
  "Tablet Folio Case"
]);
export const QUOTED_ACCESSORY_EDITOR_OPTIONS=NEW_EIGHT_CANDIDATES
  .filter(row=>accessoryTitles.has(row.title))
  .map(row=>({
    id:String(row.variantId),name:row.title,option:row.option,
    width:row.printWidth,height:row.printHeight,
    position:row.printPositions[0],
    referenceImage:EXTRA_OWNER_PREVIEWS.find(x=>x.title===row.title)?.images[0]??""
  }));
