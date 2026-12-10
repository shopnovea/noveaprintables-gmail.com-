import "server-only";
import type {SupabaseClient} from "@supabase/supabase-js";

/** A second paid checkout for the same item within a week must be deliberate.
 * Query existing PAID orders; draft/cancelled/test orders do not trigger the
 * warning. This guard never makes payments or supplier requests.
 */
export const RECENT_PURCHASE_WINDOW_DAYS = 7;

export async function checkRecentPaidPurchase(
  db:SupabaseClient, buyerId:string, productType:string, artworkHash:string
):Promise<{recent:boolean;sameDesign:boolean}> {
  const cutoff=new Date(Date.now()-RECENT_PURCHASE_WINDOW_DAYS*86400000).toISOString();
  const {data,error}=await db.from("orders")
    .select("approved_artwork_hash")
    .eq("buyer_id",buyerId)
    .eq("product_type",productType)
    .eq("status","paid")
    .eq("is_test",false)
    .gte("created_at",cutoff)
    .order("created_at",{ascending:false})
    .limit(20);
  if(error)throw Error("Recent purchase verification unavailable.");
  return {
    recent:(data??[]).length>0,
    sameDesign:(data??[]).some(row=>row.approved_artwork_hash===artworkHash)
  };
}
