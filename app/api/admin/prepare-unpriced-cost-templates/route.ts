import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getFulfillmentMode } from "../../../../lib/keepsake-config";
import { getPrintifyConfig,printifyRequest } from "../../../../lib/printify";
import { UNPRICED_STYLES } from "../../../../lib/keepsake-unpriced-styles";
import { UNPRICED_SUPPLIER_CANDIDATES } from "../../../../lib/keepsake-unpriced-supplier-candidates";
import { internalTemplateImageBase64,TEMPLATE_IMAGE_NAME } from "../../../../lib/printify-template-artwork";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const PREFIX="NOVÉA INTERNAL UNPRICED DO NOT PRINT — ";
const INTERNAL_PRICE_CENTS=19999;
type ShopProduct={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;variants?:Array<{id:number;cost?:number;is_enabled?:boolean}>};
type Page={data?:ShopProduct[];last_page?:number};
type SupplierVariant={id:number;placeholders?:Array<{position:string;width?:number;height?:number}>};
type SupplierVariantResponse=SupplierVariant[]|{variants?:SupplierVariant[]};
type Upload={id?:string;file_name?:string;width?:number;height?:number;mime_type?:string};
type UploadPage={data?:Upload[];last_page?:number};
function unpack(v:SupplierVariantResponse){return Array.isArray(v)?v:Array.isArray(v.variants)?v.variants:[];}
async function auth(request:Request){
 const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!owner||!url||!anon||!token)return false;
 const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await client.auth.getUser(token);
 return !error&&!!user?.email_confirmed_at&&user.email?.trim().toLowerCase()===owner;
}
async function existingProducts(shopId:string){
 const output:ShopProduct[]=[];
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const result=await printifyRequest<Page>("/shops/"+shopId+"/products.json?page="+page+"&limit=50");
  if(!Array.isArray(result.data)||!Number.isSafeInteger(result.last_page))
   throw new Error("Could not verify existing Printify products.");
  output.push(...result.data);
  if(page>=result.last_page!)return output;
 }
 throw new Error("Printify inventory scan limit exceeded.");
}
async function placeholderId(){
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
  const result=await printifyRequest<UploadPage>("/uploads.json?page="+page+"&limit=50");
  if(!Array.isArray(result.data)||!Number.isSafeInteger(result.last_page))
   throw new Error("Printify uploads could not be verified.");
  for(const img of result.data){
   if(img.file_name===TEMPLATE_IMAGE_NAME&&img.mime_type==="image/png"&&
      img.width===1536&&img.height===1536&&typeof img.id==="string"&&img.id.length>8)
    return img.id;
  }
  if(page>=result.last_page!)break;
 }
 // Same overtly unusable placeholder used by the original unpublished templates.
 const {token}=getPrintifyConfig();
 const resp=await fetch("https://api.printify.com/v1/uploads/images.json",{
  method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
  body:JSON.stringify({file_name:TEMPLATE_IMAGE_NAME,contents:internalTemplateImageBase64()}),
  cache:"no-store",signal:AbortSignal.timeout(30000)
 });
 if(!resp.ok)throw new Error("Safe placeholder upload failed (HTTP "+resp.status+").");
 const image=await resp.json() as Upload;
 if(image.file_name!==TEMPLATE_IMAGE_NAME||image.mime_type!=="image/png"||
    image.width!==1536||image.height!==1536||!image.id)
   throw new Error("Placeholder upload requires manual review.");
 return image.id;
}
export async function POST(request:Request){
 if(!(await auth(request)))return NextResponse.json({error:"Owner authorization required."},{status:403,headers});
 if(getFulfillmentMode()!=="disabled")
  return NextResponse.json({error:"Turn off fulfillment before preparing unpublished pricing templates."},{status:409,headers});
 const body=await request.json().catch(()=>null);
 const offset=body?.offset;
 if(body?.confirmed!==true||!Number.isSafeInteger(offset)||offset<0||
    offset>=UNPRICED_SUPPLIER_CANDIDATES.length||offset%2!==0)
  return NextResponse.json({error:"Owner confirmation and valid review batch required."},{status:400,headers});
 try {
  const {shopId,token}=getPrintifyConfig();
  const styles=UNPRICED_SUPPLIER_CANDIDATES.slice(offset,offset+2);
  const existing=await existingProducts(String(shopId));
  const output:Array<{title:string;status:string;templateId?:string;costs?:Array<{variantId:number;costCents:number|null}>;error?:string}>=[];
  let imgId:string|null=null;
  for(const candidate of styles){
   const style=UNPRICED_STYLES.find(x=>x.title===candidate.title);
   if(!style){output.push({title:candidate.title,status:"blocked",error:"Editor catalog mismatch."});continue;}
   const name=PREFIX+style.title;
   const found=existing.filter(p=>p.title===name);
   if(found.length>1){
    output.push({title:style.title,status:"blocked",error:"Duplicate unpublished templates require review."});
    continue;
   }
   if(found.length===1){
    const p=found[0];
    if(!p.id||p.visible!==false||p.blueprint_id!==candidate.blueprintId||
       p.print_provider_id!==candidate.providerId||
       !Array.isArray(p.variants)||style.variants.some(w=>!p.variants?.some(v=>v.id===w.id&&v.is_enabled!==false))){
      output.push({title:style.title,status:"blocked",error:"Existing template mismatch; no write attempted."});
      continue;
    }
    output.push({title:style.title,status:"existing",templateId:p.id,
      costs:style.variants.map(v=>({variantId:v.id,
       costCents:p.variants?.find(x=>x.id===v.id)?.cost??null}))});
    continue;
   }
   try{
    const base="/catalog/blueprints/"+candidate.blueprintId+"/print_providers/"+candidate.providerId;
    const available=unpack(await printifyRequest<SupplierVariantResponse>(base+"/variants.json"));
    const variants=new Map(available.map(v=>[v.id,v]));
    const positions=new Set(style.variants.map(v=>v.position));
    if(positions.size!==1||style.variants.length===0||style.variants.length>100||
       style.variants.some(v=>{
        const match=variants.get(v.id);
        return !match?.placeholders?.some(p=>p.position===v.position&&
          p.width===v.width&&p.height===v.height);
       })) {
      output.push({title:style.title,status:"blocked",error:"Supplier variants or print positions changed."});
      continue;
    }
    if(!imgId)imgId=await placeholderId();
    const payload={
      title:name,
      description:"UNPRICED INTERNAL COST REVIEW. DO NOT PUBLISH. DO NOT PRINT. Replace placeholder with verified customer artwork. The internal 199.99 price is NOT an approved retail price.",
      visible:false,
      blueprint_id:candidate.blueprintId,print_provider_id:candidate.providerId,
      variants:style.variants.map(v=>({id:v.id,price:INTERNAL_PRICE_CENTS,is_enabled:true})),
      print_areas:[{variant_ids:style.variants.map(v=>v.id),
        placeholders:[{position:[...positions][0],images:[{id:imgId,x:0.5,y:0.5,scale:1,angle:0}]}]}]
    };
    const resp=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products.json",{
      method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json",
       "User-Agent":"NOVEA-UnpublishedCostReview/1.0"},
      body:JSON.stringify(payload),cache:"no-store",signal:AbortSignal.timeout(20000)
    });
    if(!resp.ok)throw new Error("Printify internal template creation rejected (HTTP "+resp.status+").");
    const created=await resp.json() as ShopProduct;
    if(!created.id||created.title!==name||created.visible!==false||
       created.blueprint_id!==candidate.blueprintId||
       created.print_provider_id!==candidate.providerId||
       !Array.isArray(created.variants)||
       style.variants.some(v=>!created.variants?.some(c=>c.id===v.id&&c.is_enabled!==false)))
      throw new Error("Printify response unclear. Review before retrying.");
    existing.push(created);
    output.push({title:style.title,status:"created",templateId:created.id,
     costs:style.variants.map(v=>({variantId:v.id,
      costCents:created.variants?.find(x=>x.id===v.id)?.cost??null}))});
   }catch(error){
    output.push({title:style.title,status:"blocked",
      error:error instanceof Error?error.message.slice(0,175):"Supplier template creation failed."});
   }
  }
  return NextResponse.json({success:output.every(x=>x.status!=="blocked"),offset,
    processed:output.length,total:20,nextOffset:offset+output.length<20?offset+output.length:null,
    items:output,templatesUnpublished:true,productPricesChanged:false,
    checkoutEnabled:false,manufacturingEnabled:false,
    note:"Created only hidden internal DO NOT PRINT templates with unapproved internal placeholder prices. No customer artwork, payment, production, storefront publication or Supabase product edits."
  },{headers});
 }catch(error){
  return NextResponse.json({error:error instanceof Error?error.message.slice(0,170):"Pricing template batch failed."},{status:502,headers});
 }
}
