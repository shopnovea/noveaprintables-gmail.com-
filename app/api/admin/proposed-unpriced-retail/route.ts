import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { KEEPSAKE_PROPOSED_RETAIL } from "../../../../lib/keepsake-proposed-retail";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
export async function GET(request:Request){
 const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!owner||!url||!anon||!token)
  return NextResponse.json({error:"Owner price review not configured."},{status:401,headers});
 const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await client.auth.getUser(token);
 if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
  return NextResponse.json({error:"Owner authorization required."},{status:403,headers});
 const styles=KEEPSAKE_PROPOSED_RETAIL.map(p=>({
  title:p.title,status:p.status,
  variants:p.variants.map(v=>({
   variantId:v.variantId,option:v.option,productionCents:v.supplierCostCents,
   shippingMethod:v.usShippingMethod,shippingCents:v.estimatedUsShippingCents,
   proposedRetailCents:v.suggestedRetailCents,estimatedTotalCents:v.estimatedTotalCents,
   contributionCents:v.illustrativeContributionCents
  }))
 }));
 return NextResponse.json({
  readOnly:true,styles,reviewedStyles:styles.length,
  reviewedVariants:styles.reduce((n,p)=>n+p.variants.length,0),
  heldStyles:styles.filter(s=>s.status==="hold-for-cost-review").length,
  priceChangesMade:false,checkoutEnabled:false,manufacturingEnabled:false,
  assumptions:"One US item, customer-paid supplier catalog shipping, illustrative processing fee of 2.9% + 30 cents on total charged. Excludes taxes, refunds, surcharges, destination-specific shipping, overhead and additional-item shipping. Suggestions are not retail approvals.",
 },{headers});
}
