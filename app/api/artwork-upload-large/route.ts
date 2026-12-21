import {resolveKeepsakeProduct} from "../../../lib/baby-kids-product";
import { parseMerchType } from "../../../lib/merch-product-type";
import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getKeepsakeMode, getKeepsakeProduct, fulfillmentEnabled} from "../../../lib/keepsake-config";
import { INLINE_ARTWORK_LIMIT, LARGE_ARTWORK_LIMIT } from "../../../lib/artwork-limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(data:object,status=200) {
  return NextResponse.json(data,{status,headers:{"Cache-Control":"no-store"}});
}

/**
 * Signed, single-use storage upload for print-sized PNGs.
 * No image bytes pass through the Vercel 4.5 MB request-body limit.
 * Every finalized file is retrieved by the server and validated before checkout.
 */
export async function POST(request:Request) {
  try {
    const orderMode = getKeepsakeMode();
    const requestedTest = request.headers.get("x-novea-test-checkout") === "true";
    if (orderMode === "disabled" && !requestedTest) return json({error:"Merchandise ordering is unavailable."},503);
    const testMode = requestedTest || orderMode === "test";
    const owner = process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
    if (requestedTest && (!process.env.STRIPE_TEST_SECRET_KEY?.startsWith("sk_test_") ||
      !process.env.KEEPSAKE_TEST_WEBHOOK_SECRET?.startsWith("whsec_")))
      return json({error:"Test uploads are unavailable."},503);
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
    if(!url||!anon||!service)return json({error:"Private artwork storage is not configured."},503);
    const authorization=request.headers.get("authorization")||"";
    if(!authorization.startsWith("Bearer "))return json({error:"Sign in to continue."},401);
    const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:{user},error:authError}=await auth.auth.getUser(authorization.slice(7).trim());
    if(authError||!user?.email_confirmed_at||!user.email)return json({error:"Please sign in with a verified email."},403);
    if(testMode&&(!owner||user.email.trim().toLowerCase()!==owner))return json({error:"Owner-only test upload."},403);

    const body=await request.json().catch(()=>null);
    if(!body||typeof body!=="object"||Array.isArray(body))return json({error:"Invalid artwork request."},400);
    const stage=body.stage;
    const productType=body.productType;
    if(!["init","finalize"].includes(stage)||typeof productType!=="string"||
      (productType !== "mouse-pad" && !parseMerchType(productType)))
      return json({error:"Invalid artwork request."},400);
    if(requestedTest&&!productType.startsWith("merch-"))return json({error:"Merchandise test only."},400);
    if(!testMode&&productType.startsWith("merch-")&&
      (orderMode!=="live"||process.env.MERCH_CHECKOUT_ENABLED!=="true"||!fulfillmentEnabled()))
      return json({error:"Merchandise checkout is currently unavailable."},503);

    let config:Awaited<ReturnType<typeof resolveKeepsakeProduct>>;
    try {config=await resolveKeepsakeProduct(productType);}catch{return json({error:"This product is not approved."},409);}
    if(String(body.variantId??config.variantId)!==String(config.variantId))
      return json({error:"The selected product option does not match."},409);
    if(!Number.isSafeInteger(body.size)||body.size<=INLINE_ARTWORK_LIMIT||body.size>LARGE_ARTWORK_LIMIT)
      return json({error:"This image exceeds the maximum accepted full-resolution PNG size (35 MB)."},413);

    const storageMode=testMode?"test":"live";
    const store=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}})
      .storage.from("customer-artwork");
    if(stage==="init"){
      const artworkId=randomUUID();
      const path=`${storageMode}/${productType}/${user.id}/${artworkId}.png`;
      const {data,error}=await store.createSignedUploadUrl(path);
      if(error||!data?.token)return json({error:"Unable to prepare secure artwork upload."},503);
      return json({success:true,artworkId,path:data.path||path,token:data.token,productType,variantId:String(config.variantId),testMode});
    }
    if(typeof body.artworkId!=="string"||!uuid.test(body.artworkId))return json({error:"Invalid artwork ID."},400);
    const path=`${storageMode}/${productType}/${user.id}/${body.artworkId}.png`;
    const {data:file,error:downloadError}=await store.download(path);
    if(downloadError||!file)return json({error:"The artwork upload did not complete. Please try again."},409);
    if(file.size!==body.size||file.size>LARGE_ARTWORK_LIMIT)return json({error:"Uploaded artwork size did not match."},409);
    const bytes=Buffer.from(await file.arrayBuffer());
    if(bytes.length<33||bytes.length!==body.size||
      !bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||
      bytes.toString("ascii",12,16)!=="IHDR"||
      bytes.readUInt32BE(16)!==config.printWidth||bytes.readUInt32BE(20)!==config.printHeight)
      return json({error:"The image dimensions or PNG format do not match the selected product."},409);
    const artworkHash=createHash("sha256").update(bytes).digest("hex");
    return json({success:true,testMode,orderMode:testMode?"test":orderMode,productType,
      artworkId:body.artworkId,artworkHash,filePath:path,width:config.printWidth,height:config.printHeight});
  }catch(err) {
    console.error("Large artwork upload validation failed:",err);
    return json({error:"Unable to process the large artwork file."},500);
  }
}
