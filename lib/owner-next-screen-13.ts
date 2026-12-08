/** The next thirteen distinct December 2026 screenshot selections.
 * Excludes overlapping live items and the UK-only wrapping-sheet SKU.
 * This is an internal cost-research shortlist, NOT a sale allowlist.
 * The remaining six preview-only items stay on the subsequent checklist.
 */
import { OWNER_SELECTED_SCREENSHOT_PRODUCTS } from "./owner-selected-screenshot-products";
export const OWNER_NEXT_13_TITLES = [
 "Promotional Tote",
 "Large Eco Tote",
 "Clear Stadium Tote",
 "Cotton Tote Bag",
 "Adjustable Tote Bag (AOP)",
 "Canvas Lunch Bag With Strap",
 "Round Stickers, Indoor/Outdoor",
 "Square Stickers, Indoor/Outdoor",
 "Car Magnets",
 "Bottle Opener",
 "Gift Wrap Papers",
 "Gift Wrapping Paper Rolls, 1pc",
 "Wrapping Papers"
] as const;
export const OWNER_NEXT_13 = OWNER_NEXT_13_TITLES.map(title=>{
 const choices=OWNER_SELECTED_SCREENSHOT_PRODUCTS.filter(p=>p.title===title&&p.blueprintId!==null);
 if(choices.length!==1||choices[0].status==="hold-uk-shipping"||choices[0].existingCatalogTitle!==null)
  throw new Error("Owner screenshot product reconciliation mismatch: "+title);
 return choices[0] as typeof choices[number] & {blueprintId:number};
});
