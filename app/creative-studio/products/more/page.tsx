import {permanentRedirect} from "next/navigation";

/** The entire supplier expansion is part of the main NOVÉA shop now.
 * Preserve older shared links instead of maintaining a separate catalog.
 */
export default function FormerMoreProductsPage(){
  permanentRedirect("/creative-studio/products");
}
