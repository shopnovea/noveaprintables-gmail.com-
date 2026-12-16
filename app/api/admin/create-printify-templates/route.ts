import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig, printifyRequest } from "../../../../lib/printify";
import { KEEPSAKE_PRODUCTS } from "../../../../lib/keepsake-config";
import { KEEPSAKE_CHECKOUT_CANDIDATES } from "../../../../lib/keepsake-checkout-candidates";
import { internalTemplateImageBase64, TEMPLATE_IMAGE_NAME } from "../../../../lib/printify-template-artwork";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store" };
const prefix = "NOVÉA INTERNAL TEMPLATE — ";

type Product = {
  id?: string; title?: string; blueprint_id?: number;
  print_provider_id?: number; visible?: boolean;
};
type Page = { data?: Product[]; current_page?: number; last_page?: number };
type Variant = { id: number; placeholders?: {position:string;width?:number;height?:number}[] };
type VariantResponse = Variant[] | {variants?:Variant[]};
function unpack(input:VariantResponse):Variant[] {
  return Array.isArray(input) ? input : Array.isArray(input.variants) ? input.variants : [];
}
type Candidate = (typeof KEEPSAKE_CHECKOUT_CANDIDATES)[number];
type Plan = { candidate: Candidate; title: string; variants: Candidate["variants"] };
const MAX_ENABLED_VARIANTS = 100;
function buildPlans(): Plan[] {
  const plans: Plan[] = [];
  for (const candidate of KEEPSAKE_CHECKOUT_CANDIDATES) {
    const total = Math.ceil(candidate.variants.length / MAX_ENABLED_VARIANTS);
    for (let i = 0; i < total; i++) {
      const variants = candidate.variants.slice(i * MAX_ENABLED_VARIANTS, (i + 1) * MAX_ENABLED_VARIANTS);
      plans.push({
        candidate, variants,
        title: prefix + candidate.title + (total > 1 ? " [Part " + (i + 1) + " of " + total + "]" : ""),
      });
    }
  }
  return plans;
}


async function authenticate(request:Request) {
  const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!owner || !url || !anon || !service || !token) return null;
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);
  if (error || !user?.email_confirmed_at || user.email?.trim().toLowerCase()!==owner) return null;
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:mousePad,error:mouseError}=await db.from("products")
    .select("id,seller_id").eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if (mouseError || !mousePad?.seller_id) return null;
  return {db,sellerId:mousePad.seller_id};
}

async function listAll(shopId:string):Promise<Product[]> {
  const list:Product[]=[];
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++) {
    const result=await printifyRequest<Page>(
      "/shops/"+shopId+"/products.json?page="+page+"&limit=50"
    );
    if (!Array.isArray(result.data) || !Number.isSafeInteger(result.last_page))
      throw new Error("Could not verify the existing Printify product list.");
    list.push(...result.data);
    if (page>=result.last_page!) return list;
  }
  throw new Error("Printify product list exceeds the safety limit.");
}
function validate(plan:Plan,available:Variant[]):string {
  const c=plan.candidate;
  if (!Number.isSafeInteger(c.blueprintId) || !Number.isSafeInteger(c.providerId) ||
      plan.variants.length===0 || plan.variants.length>MAX_ENABLED_VARIANTS)
    throw new Error("Supplier selection or variant count is invalid.");
  const variants=new Map(available.map(v=>[v.id,v]));
  const seen=new Set<number>();
  const positions=new Set<string>();
  for(const v of plan.variants) {
    if (seen.has(v.variantId) || !Number.isSafeInteger(v.variantId) ||
        !Number.isSafeInteger(v.priceCents) || v.priceCents<100 ||
        !Number.isSafeInteger(v.printWidth) || v.printWidth<100 ||
        !Number.isSafeInteger(v.printHeight) || v.printHeight<100 ||
        !/^[a-z_]+$/.test(v.printPosition))
      throw new Error("Variant details are invalid or duplicated.");
    seen.add(v.variantId);
    const offered=variants.get(v.variantId);
    if (!offered) throw new Error("A selected variant is no longer available.");
    if (!Array.isArray(offered.placeholders) ||
        !offered.placeholders.some(p=>p.position===v.printPosition &&
          p.width===v.printWidth && p.height===v.printHeight))
      throw new Error("Supplier print area does not match the editor.");
    positions.add(v.printPosition);
  }
  if (positions.size!==1) throw new Error("Multiple print positions require separate configuration.");
  return [...positions][0];
}

type Upload = {id?:string;file_name?:string;width?:number;height?:number;mime_type?:string};
type UploadPage = {data?:Upload[];last_page?:number};
async function getOrCreatePlaceholderImage():Promise<string> {
  // Check the merchant's media library before creating a new upload.
  // Reusing a stable file name makes setup idempotent across invocations.
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
    const uploads=await printifyRequest<UploadPage>(
      "/uploads.json?page="+page+"&limit=50"
    );
    if(!Array.isArray(uploads.data)||!Number.isSafeInteger(uploads.last_page))
      throw new Error("Cannot verify the existing Printify media library.");
    const matches=uploads.data.filter(image=>image.file_name===TEMPLATE_IMAGE_NAME);
    for(const image of matches){
      if(typeof image.id==="string" && image.id.length>8 &&
         image.mime_type==="image/png" && image.width===1536 && image.height===1536)
        return image.id;
    }
    if(page>=uploads.last_page!)break;
    if(page===MAX_PRINTIFY_PAGES) throw new Error("Media library exceeds the safe scan limit.");
  }
  const {token}=getPrintifyConfig();
  const response=await fetch("https://api.printify.com/v1/uploads/images.json",{
    method:"POST",
    headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify({
      file_name:TEMPLATE_IMAGE_NAME,
      contents:internalTemplateImageBase64()
    }),
    cache:"no-store",
    signal:AbortSignal.timeout(30000)
  });
  if(!response.ok) throw new Error("Printify placeholder upload failed (HTTP "+response.status+").");
  const image=await response.json() as Upload;
  if(typeof image.id!=="string"||image.id.length<=8 ||
     image.file_name!==TEMPLATE_IMAGE_NAME||image.mime_type!=="image/png"||
     image.width!==1536||image.height!==1536)
    throw new Error("Placeholder upload needs manual review before retrying.");
  return image.id;
}

async function createTemplate(shopId:string,plan:Plan,position:string,imageId:string):Promise<Product> {
  const c=plan.candidate;
  const {token}=getPrintifyConfig();
  // Narrow exception to the disabled manufacturing mode. No orders, publishing,
  // artwork transfers, or send_to_production calls are permitted from this route.
  const body={
    title:plan.title,
    description:"Internal NOVÉA template, no customer design. Do not publish or manufacture.",
    visible:false,
    blueprint_id:c.blueprintId,
    print_provider_id:c.providerId,
    variants:plan.variants.map(v=>({id:v.variantId,price:v.priceCents,is_enabled:true})),
    print_areas:[{
      variant_ids:plan.variants.map(v=>v.variantId),
      placeholders:[{position,images:[{id:imageId,x:0.5,y:0.5,scale:1,angle:0}]}],
    }],
  };
  const response=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products.json",{
    method:"POST",
    headers:{
      Authorization:"Bearer "+token,
      "Content-Type":"application/json",
      "User-Agent":"NOVEA-InternalTemplateSetup/1.0"
    },
    body:JSON.stringify(body),
    cache:"no-store",
    signal:AbortSignal.timeout(15000),
  });
  const raw=await response.text();
  if (!response.ok) {
    let detail="";
    try {
      const error=JSON.parse(raw) as {errors?:{reason?:string};message?:string};
      detail=String(error.errors?.reason??error.message??"").slice(0,180);
    } catch { /* Don't leak arbitrary response bodies. */ }
    throw new Error("Printify rejected the blank template (HTTP "+response.status+"). "+detail);
  }
  const p=JSON.parse(raw) as Product;
  if (typeof p.id!=="string" || !p.id || p.title!==body.title ||
      p.blueprint_id!==c.blueprintId || p.print_provider_id!==c.providerId ||
      p.visible!==false)
    throw new Error("Ambiguous Printify response; manual review required before retrying.");
  return p;
}

export async function POST(request:Request) {
  const authorized=await authenticate(request);
  if (!authorized)
    return NextResponse.json({error:"Owner authorization required."},{status:403,headers});
  const input=await request.json().catch(()=>null);
  if (!input || input.confirmed!==true)
    return NextResponse.json({error:"Owner confirmation required."},{status:400,headers});
  try {
    const {shopId}=getPrintifyConfig();
    const titles=KEEPSAKE_CHECKOUT_CANDIDATES.map(p=>p.title);
    const {data,error}=await authorized.db.from("products")
      .select("id,title,status").eq("seller_id",authorized.sellerId).in("title",titles);
    if (error || (data??[]).filter(p=>p.status==="draft").length!==titles.length)
      return NextResponse.json({error:"Expected Supabase draft products are missing; no templates created."},{status:409,headers});
    const plans=buildPlans();
    const existing=await listAll(shopId);
    const results:{title:string;status:string;id?:string;reason?:string;variants?:number}[]=[];
    let created=0;
    let placeholderId: string | null = null;
    // Do not recreate the first seven templates: their titles are unchanged.
    // Shirt styles with >100 enabled variants are split into stable, unique parts.
    for(const plan of plans) {
      const candidate=plan.candidate;
      const displayTitle=plan.title.slice(prefix.length);
      const matches=existing.filter(p=>p.title===plan.title);
      if (matches.length>1) {
        results.push({title:displayTitle,status:"blocked",reason:"Duplicate template titles need manual review"});
        continue;
      }
      if (matches.length===1) {
        const found=matches[0];
        if (found.visible!==false || found.blueprint_id!==candidate.blueprintId ||
            found.print_provider_id!==candidate.providerId) {
          results.push({title:displayTitle,status:"blocked",reason:"Existing template does not match the supplier or visibility"});
          continue;
        }
        results.push({title:displayTitle,status:"existing",id:found.id,variants:plan.variants.length});
        continue;
      }
      if (created>=2) break; // Bound each request to two new template creations.
      try {
        const path="/catalog/blueprints/"+candidate.blueprintId+
          "/print_providers/"+candidate.providerId+"/variants.json";
        const variants=unpack(await printifyRequest<VariantResponse>(path));
        const position=validate(plan,variants);
        if(!placeholderId) placeholderId=await getOrCreatePlaceholderImage();
        const product=await createTemplate(shopId,plan,position,placeholderId);
        existing.push(product);
        created++;
        results.push({title:displayTitle,status:"created",id:product.id,variants:plan.variants.length});
      } catch (error) {
        const reason=error instanceof Error ? error.message : "Unknown supplier error";
        results.push({title:displayTitle,status:"failed",reason:reason.slice(0,260)});
        break;
      }
    }
    const remaining=plans.filter(plan=>!existing.some(p=>
      p.title===plan.title && p.visible===false &&
      p.blueprint_id===plan.candidate.blueprintId &&
      p.print_provider_id===plan.candidate.providerId
    )).length;
    return NextResponse.json({
      success:true,results,created,
      remaining,
      interrupted:results.some(r=>r.status==="failed"||r.status==="blocked"),
      total:plans.length,
      styles:KEEPSAKE_CHECKOUT_CANDIDATES.length,
      published:false,ordersCreated:false,productionEnabled:false,
    },{headers});
  } catch(error) {
    return NextResponse.json({
      error:error instanceof Error ? error.message.slice(0,250) : "Template setup failed"
    },{status:502,headers});
  }
}
