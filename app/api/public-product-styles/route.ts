import {NextResponse} from "next/server";
import {NOV_PUBLIC_288_STYLES} from "../../../lib/nov-public-288-styles";

/** Stable public supplier-photo/title metadata ONLY.
 * Keep all owner-selected styles in the catalog regardless of supplier API
 * downtime or pricing verification results. No private costs or tokens.
 */
export const runtime="nodejs";
export async function GET(){
  return NextResponse.json({
    items:NOV_PUBLIC_288_STYLES,count:NOV_PUBLIC_288_STYLES.length,
    browseOnly:true,customerCheckoutEnabled:false
  },{headers:{"Cache-Control":"public, max-age=300, s-maxage=3600"}});
}
