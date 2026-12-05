import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getKeepsakeMode,getFulfillmentMode,getKeepsakeProduct } from "../../../lib/keepsake-config";
import { getApprovedMerchCatalog,getApprovedMerchSku } from "../../../lib/keepsake-approved-merch";
import { getPrintifyConfig,printifyRequest } from "../../../lib/printify";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
type V={id:number;cost?:number;is_available?:boolean;is_enabled?:boolean};
type ShopProduct={id?:string;title?:string;visible?:boolean;blueprint_id?:number;print_provider_id?:number;variants?:V[]};
type ProductPage={data?:ShopProduct[];last_page?:number};
type Shipping={data?:Array<{attributes?:{shippingType?:string;country?:{code?:string};variantId?:number;
 shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>};
async function lookupProductionCost(title:string,variantId:number,blueprintId:number,providerId:number){
 const {shopId}=getPrintifyConfig();
 const expected="NOVÉA INTERNAL UNPRICED DO NOT PRINT — "+title;
 const matches:ShopProduct[]=[];
 for(let page=1;page<=10;page++){
  const response=await printifyRequest<ProductPage>("/shops/"+shopId+"/products.json?page="+page+"&limit=50");
  if(!Array.isArray(response.data)||!Number.isSafeInteger(response.last_page))
   throw new Error("Supplier cost inventory unavailable.");
  matches.push(...response.data.filter(p=>p.title===expected));
  if(page>=response.last_page)break;
  if(page===10)throw new Error("Supplier inventory exceeds scan limit.");
 }
 if(matches.length!==1)throw new Error("Supplier cost template mismatch.");
 const p=matches[0];
 if(!p.id||p.visible!==false||p.blueprint_id!==blueprintId||p.print_provider_id!==providerId)
  throw new Error("Supplier cost template requires review.");
 const variant=p.variants?.find(v=>v.id===variantId);
 if(!variant||variant.is_available===false||variant.is_enabled!==true||
   !Number.isSafeInteger(variant.cost)||!(variant.cost!>0))
  throw new Error("Supplier production cost cannot be verified.");
 return variant.cost as number;
}
async function getCurrentShipping(method:"economy"|"standard",blueprintId:number,providerId:number,variantId:number){
 const {token}=getPrintifyConfig();
 const endpoint="https://api.printify.com/v2/catalog/blueprints/"+blueprintId+"/print_providers/"+providerId+"/shipping/"+method+".json";
 const response=await fetch(endpoint,{headers:{Authorization:"Bearer "+token,Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(16000)});
 if(!response.ok)throw new Error("Supplier shipping could not be verified.");
 const list=await response.json() as Shipping;
 if(!Array.isArray(list.data))throw new Error("Supplier rate list is invalid.");
 const amounts=list.data.flatMap(row=>{
  const a=row.attributes,money=a?.shippingCost?.firstItem;
  return a?.shippingType===method&&a.variantId===variantId&&
    a.country?.code==="US"&&money?.currency==="USD"&&
    Number.isSafeInteger(money.amount)&&money.amount!>=0 ? [money.amount as number]:[];
 });
 if(!amounts.length)throw new Error("US shipping is not offered for this option.");
 return Math.max(...amounts);
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function POST(request:Request){
 try{
  if(getKeepsakeMode()!=="live"||getFulfillmentMode()!=="manual"||
    process.env.MERCH_LIVE_CHECKOUT_ENABLED!=="true")
   return NextResponse.json({error:"Merchandise checkout is not activated."},{status:503,headers});
  const secret=process.env.STRIPE_SECRET_KEY?.trim();
  if(!secret?.startsWith("sk_live_")||!process.env.KEEPSAKE_WEBHOOK_SECRET?.startsWith("whsec_"))
   return NextResponse.json({error:"Live merchandise payment configuration is incomplete."},{status:503,headers});
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const authToken=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!url||!anon||!service||!authToken)
   return NextResponse.json({error:"Sign in to order merchandise."},{status:401,headers});
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(authToken);
  if(error||!user?.id||!user.email||!user.email_confirmed_at)
   return NextResponse.json({error:"Please sign in with a confirmed email."},{status:403,headers});
  const body=await request.json().catch(()=>null);
  const type=body?.productType;
  const id=typeof type==="string" ? /^merch-([1-9][0-9]{1,8})$/.exec(type) : null;
  if(!id||body.variantId!==Number(id[1])&&String(body.variantId)!==id[1]||
    body.quantity!==1||body.designApproved!==true||body.approvalVersion!=="1"||
    body.shippingMethod!==undefined && body.shippingMethod!=="economy"&&body.shippingMethod!=="standard"||
    !uuid.test(body.artworkId??"")||typeof body.artworkHash!=="string"||
    !/^[0-9a-f]{64}$/.test(body.artworkHash))
   return NextResponse.json({error:"Confirm your exact design and product before checkout."},{status:400,headers});
  const variantId=Number(id[1]),matches=getApprovedMerchCatalog().filter(s=>s.variantId===variantId);
  const sku=matches.length===1?getApprovedMerchSku(matches[0].title,variantId):null;
  if(!sku)return NextResponse.json({error:"Merchandise option is not approved for sale."},{status:409,headers});
  const config=getKeepsakeProduct(type);
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:mouse,error:mouseError}=await db.from("products").select("seller_id").eq("id","7967c4b3-75ce-47a5-b21d-263c6298d794").single();
  if(mouseError||!mouse?.seller_id)throw new Error("Store ownership unavailable.");
  const {data:listed,error:dbError}=await db.from("products")
   .select("id,seller_id,title,status,price").eq("seller_id",mouse.seller_id).eq("title",sku.title).limit(2);
  if(dbError||listed?.length!==1||listed[0].status!=="active"||
    Math.round(Number(listed[0].price)*100)!==
      Math.min(...getApprovedMerchCatalog().filter(x=>x.title===sku.title).map(x=>x.itemPriceCents)))
   return NextResponse.json({error:"This merchandise style is not published for sale."},{status:409,headers});
  const {data:profile,error:profileError}=await db.from("profiles").select("id").eq("id",user.id).single();
  if(profileError||!profile)return NextResponse.json({error:"Your customer profile must be completed."},{status:400,headers});
  const path="live/"+type+"/"+user.id+"/"+body.artworkId+".png";
  const {data:art,error:artError}=await db.storage.from("customer-artwork").download(path);
  if(artError||!art)return NextResponse.json({error:"Please upload your approved artwork first."},{status:400,headers});
  const bytes=Buffer.from(await art.arrayBuffer());
  const png=Buffer.from([137,80,78,71,13,10,26,10]);
  if(bytes.length<33||bytes.length>4*1024*1024||!bytes.subarray(0,8).equals(png)||
    bytes.toString("ascii",12,16)!=="IHDR"||
    bytes.readUInt32BE(16)!==config.printWidth||bytes.readUInt32BE(20)!==config.printHeight||
    createHash("sha256").update(bytes).digest("hex")!==body.artworkHash)
   return NextResponse.json({error:"Artwork changed or is not print ready. Review it again."},{status:409,headers});
  const [production,shipping]=await Promise.all([
   lookupProductionCost(sku.title,variantId,sku.blueprintId,sku.providerId),
   getCurrentShipping(sku.shippingMethod,sku.blueprintId,sku.providerId,variantId)
  ]);
  // Only price a US first item. Do not silently swallow supplier price changes.
  if(shipping>10000||production>100000||production<=0)throw new Error("Supplier costs require manual review.");
  const total=sku.itemPriceCents+shipping;
  const stripeFee=Math.ceil(total*0.029)+30;
  if(sku.itemPriceCents-production-stripeFee<500)
   return NextResponse.json({error:"This product is temporarily unavailable while we review supplier pricing."},{status:409,headers});
  const metadata={
   buyer_id:user.id,seller_id:mouse.seller_id,product_id:listed[0].id,
   product:type,blueprint_id:String(config.blueprintId),provider_id:String(config.providerId),
   variant_id:String(config.variantId),artwork_id:body.artworkId,
   artwork_bucket:"customer-artwork",artwork_path:path,design_approved:"true",
   design_approved_at:new Date().toISOString(),approved_artwork_hash:body.artworkHash,
   approval_version:"1",test_order:"false",fulfillment:"disabled",order_mode:"live",
   price_cents:String(sku.itemPriceCents),shipping_cents:String(shipping),
   shipping_method:sku.shippingMethod,quantity:"1",currency:"usd",
   supplier_cost_cents:String(production),merch_title:sku.title
  };
  const stripe=new Stripe(secret);
  const session=await stripe.checkout.sessions.create({
   mode:"payment",payment_method_types:["card"],customer_email:user.email,
   client_reference_id:user.id,
   line_items:[{price_data:{currency:"usd",product_data:{
    name:config.name,description:"One personalized NOVÉA keepsake with your approved artwork."
   },unit_amount:sku.itemPriceCents},quantity:1}],
   phone_number_collection:{enabled:true},
   shipping_address_collection:{allowed_countries:["US"]},
   shipping_options:[{shipping_rate_data:{type:"fixed_amount",display_name:sku.shippingMethod==="economy"?"Economy US Shipping":"Standard US Shipping",
    fixed_amount:{amount:shipping,currency:"usd"}}}],
   metadata,payment_intent_data:{metadata},
   success_url:"https://noveaodelis.com/creative-studio/products/editor?variant="+variantId+"&checkout=success&session_id={CHECKOUT_SESSION_ID}",
   cancel_url:"https://noveaodelis.com/creative-studio/products/editor?variant="+variantId+"&checkout=cancelled",
  });
  if(!session.url)throw new Error("Stripe did not return a checkout link.");
  return NextResponse.json({success:true,testMode:false,url:session.url,artworkId:body.artworkId,artworkHash:body.artworkHash},{headers});
 }catch(error){
  console.error("Merchandise checkout blocked:",error instanceof Error?error.message:"Unknown");
  return NextResponse.json({error:"Merchandise checkout could not be opened. No payment was taken."},{status:503,headers});
 }
}
