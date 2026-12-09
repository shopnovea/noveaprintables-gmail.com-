import {NextResponse} from "next/server";
import {resolveBabyKidsVariant} from "../../../../lib/baby-kids-variant-resolver";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=40;
/** Resolve size/color deep links and Stripe checkout-cancel returns
 * without revealing private shop-cost records or authorizing payment.
 */
export async function GET(request:Request){
 const raw=new URL(request.url).searchParams.get("variantId");
 if(!raw||!/^[1-9][0-9]{1,8}$/.test(raw))
   return NextResponse.json({style:null},{status:400,headers:{"Cache-Control":"no-store"}});
 try{
  const match=await resolveBabyKidsVariant(Number(raw));
  return NextResponse.json(match?
    {style:match.style,title:match.title,variantId:match.variantId}:
    {style:null},{headers:{"Cache-Control":"public, max-age=0, s-maxage=120"}});
 }catch{return NextResponse.json({style:null},{status:503,headers:{"Cache-Control":"no-store"}});}
}
