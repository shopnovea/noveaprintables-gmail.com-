import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {specialtySaleSkus} from "../../../../lib/specialty-sale";
import {getApprovedMerchCatalog} from "../../../../lib/keepsake-approved-merch";
import {KEEPSAKE_PRODUCTS} from "../../../../lib/keepsake-config";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
const headers={"Cache-Control":"private, no-store"};
const respond=(body:object,status=200)=>NextResponse.json(body,{status,headers});
const TITLE="Two-Sided Ceramic Ornament";
const REQUIRED=[111546,111547,111548,111549] as const;

/** Owner-authorized listing activation only. Never calls Stripe or Printify.
 * Each checkout must independently verify exact manufacturing cost, shipping,
 * approved artwork and all front/back print areas before taking money. */
export async function POST(request:Request){
 const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const bearer=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!owner||!url||!anon||!service||!bearer)
   return respond({error:"Verified NOVÉA owner login required."},401);
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(bearer);
 if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
   return respond({error:"Only the verified NOVÉA owner can approve retail prices."},403);
 const input=await request.json().catch(()=>null);
 if(input?.confirmed!==true||input?.priceCents!==2199||
    input?.sameArtworkBothSides!==true||input?.noSupplierOrder!==true||
    !Array.isArray(input.variants)||input.variants.length!==4||
    input.variants.some((v:unknown,i:number)=>v!==REQUIRED[i]))
   return respond({error:"Confirm all four two-sided ceramic variants and $21.99 shipping-inclusive retail."},400);
 const product=specialtySaleSkus().filter(s=>s.title===TITLE);
 const legacy=new Set(getApprovedMerchCatalog().map(s=>s.variantId));
 const seen=new Set(product.map(s=>s.variantId));
 const shapes=["Circle","Heart","Oval","Star"] as const;
 if(product.length!==4||seen.size!==4||
    !REQUIRED.every(id=>seen.has(id)&&!legacy.has(id))||
    product.some(s=>s.blueprintId!==1599||s.providerId!==48||
      s.shippingMethod!=="standard"||s.estimatedShippingCents!==589||
      s.productionCostCents!==979||s.itemPriceCents!==1610||
      s.printPositions?.join(",")!=="back,front"||
      s.modeledContributionCents<500||
      !shapes.some(shape=>s.option.startsWith(shape+" / "))))
   return respond({error:"Ceramic production, printing or price review no longer matches approval."},409);
 const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:mouse,error:mouseError}=await db.from("products")
   .select("seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
 if(mouseError||!mouse?.seller_id)return respond({error:"Store seller registration is unavailable."},503);
 const {data:existing,error:lookupError}=await db.from("products")
   .select("id,title,price,status").eq("seller_id",mouse.seller_id).eq("title",TITLE).limit(2);
 if(lookupError||!existing)return respond({error:"Existing product registrations could not be checked."},503);
 if(existing.length>1||
    existing.length===1&&(existing[0].status!=="active"||
      Math.round(Number(existing[0].price)*100)!==1610))
   return respond({error:"Existing ceramic listing conflicts with the approved price. No changes made."},409);
 let created=0;
 if(existing.length===0){
   const {data, error:insertError}=await db.from("products").insert({
     seller_id:mouse.seller_id,title:TITLE,category:"Ornaments",price:16.10,status:"active"
   }).select("id,title");
   if(insertError||!data||data.length!==1)
     return respond({error:"Ceramic listing registration needs review.",code:insertError?.code??"incomplete"},503);
   created=1;
 }
 const {data:verified,error:verifyError}=await db.from("products")
   .select("title,status,price").eq("seller_id",mouse.seller_id).eq("title",TITLE).limit(2);
 if(verifyError||verified?.length!==1||verified[0].status!=="active"||
    Math.round(Number(verified[0].price)*100)!==1610)
   return respond({error:"Ceramic activation could not be verified."},503);
 return respond({success:true,activatedVariants:4,registeredStyles:1,newProducts:created,
   retailCents:2199,shippingIncluded:true,artworkBothSides:true,
   customerCharges:0,supplierOrders:0,productionAuthorized:false,
   fulfillment:"manual approval",
   note:"Availability and supplier cost are reverified before each checkout."});
}