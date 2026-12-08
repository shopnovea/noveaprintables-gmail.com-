/** Remaining owner screenshot selections that are not yet approved for sale.
 * Two were blocked in the first cost scan, six have only supplier photos,
 * and the separate eco tote never passed exact SKU verification.
 * UK-only wrapping sheets are deliberately excluded.
 * The existing approved live products are NOT duplicated.
 */
import {OWNER_SELECTED_SCREENSHOT_PRODUCTS} from "./owner-selected-screenshot-products";
export const OWNER_REMAINING_TITLES=[
  "Cotton Tote Bag",
  "Gift Wrapping Paper Rolls, 1pc",
  "Paper Gift Bag",
  "Ribbon",
  "PU Leather Wallet (MagSafe Compatible)",
  "Mobile Display Stand for Smartphones",
  "Phone Grip",
  "ClickIt Phone Stand",
  "Eco Tote Bag"
] as const;
export const OWNER_REMAINING_PRODUCTS=OWNER_REMAINING_TITLES.map(title=>{
 const matches=OWNER_SELECTED_SCREENSHOT_PRODUCTS.filter(p=>p.title===title);
 if(matches.length!==1||!matches[0].blueprintId||matches[0].status==="hold-uk-shipping")
  throw new Error("The remaining owner screenshot product must have exactly one non-UK blueprint: "+title);
 return {...matches[0],blueprintId:matches[0].blueprintId!};
});
