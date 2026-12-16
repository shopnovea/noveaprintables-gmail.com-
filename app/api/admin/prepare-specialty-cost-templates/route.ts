import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getFulfillmentMode } from "../../../../lib/keepsake-config";
import { getPrintifyConfig, printifyRequest } from "../../../../lib/printify";
import { SPECIALTY_SUPPLIER_CANDIDATES } from "../../../../lib/specialty-supplier-candidates";
import { internalTemplateImageBase64,TEMPLATE_IMAGE_NAME } from "../../../../lib/printify-template-artwork";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const PREFIX="NOVÉA INTERNAL SPECIALTY DO NOT PRINT — ";
const INTERNAL_PRICE_CENTS=19999;
type Provider={id:number;title:string};
type BlueprintVariant={id:number;title?:string;is_available?:boolean;
  placeholders?:Array<{position?:string;width?:number;height?:number}>};
type BlueprintVariants=BlueprintVariant[]|{variants?:BlueprintVariant[]};
type ShopVariant={id:number;cost?:number;is_enabled?:boolean;is_available?:boolean};
type ShopProduct={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
  print_provider_id?:number;variants?:ShopVariant[]};
type ShopList={data?:ShopProduct[];last_page?:number};
type Upload={id?:string;file_name?:string;mime_type?:string;width?:number;height?:number};
type UploadList={data?:Upload[];last_page?:number};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{
 shippingType?:string;country?:{code?:string};variantId?:number;
 shippingCost?:{firstItem?:{amount?:number;currency?:string}};
}}>} ;
type Selection={id:number;option:string;positions:string[];width:number;height:number;
  shipMethod:"economy"|"standard";shipCents:number};

async function owner(request:Request) {
  const ownerEmail=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const bearer=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!ownerEmail||!url||!anon||!bearer)return false;
  const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await client.auth.getUser(bearer);
  return !error && !!user?.email_confirmed_at &&
    user.email?.trim().toLowerCase()===ownerEmail;
}
async function supplierGet<T>(path:string):Promise<T>{
  if(!/^\/v[12]\/catalog\//.test(path)||path.includes(".."))
    throw new Error("Supplier catalog path is invalid.");
  const {token}=getPrintifyConfig();
  const response=await fetch("https://api.printify.com"+path,{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    cache:"no-store",signal:AbortSignal.timeout(11000)
  });
  if(!response.ok)throw new Error("Current supplier catalog unavailable.");
  return response.json() as Promise<T>;
}
async function listing(shopId:string):Promise<ShopProduct[]>{
  const found:ShopProduct[]=[];
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
    const data=await printifyRequest<ShopList>(
      "/shops/"+shopId+"/products.json?page="+page+"&limit=50");
    if(!Array.isArray(data?.data)||!Number.isSafeInteger(data.last_page))
      throw new Error("Existing Printify products cannot be verified.");
    found.push(...data.data);
    if(page>=data.last_page!)return found;
  }
  throw new Error("Printify product list exceeds the safe scan limit.");
}
async function imageId():Promise<string>{
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
    const data=await printifyRequest<UploadList>(
      "/uploads.json?page="+page+"&limit=50");
    if(!Array.isArray(data?.data)||!Number.isSafeInteger(data.last_page))
      throw new Error("Printify image library cannot be reviewed.");
    const found=data.data.find(v=>v.file_name===TEMPLATE_IMAGE_NAME&&
      v.mime_type==="image/png"&&v.width===1536&&v.height===1536&&
      typeof v.id==="string"&&v.id.length>8);
    if(found?.id)return found.id;
    if(page>=data.last_page!)break;
  }
  const {token}=getPrintifyConfig();
  const result=await fetch("https://api.printify.com/v1/uploads/images.json",{
    method:"POST",
    headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify({file_name:TEMPLATE_IMAGE_NAME,
      contents:internalTemplateImageBase64()}),
    cache:"no-store",signal:AbortSignal.timeout(27000)
  });
  if(!result.ok)throw new Error("Internal DO NOT PRINT image upload blocked.");
  const image=await result.json() as Upload;
  if(!image.id||image.mime_type!=="image/png"||image.width!==1536||
    image.height!==1536)throw new Error("Internal placeholder image mismatch.");
  return image.id;
}
function price99(cost:number,ship:number){
  // Minimum US shipping-inclusive retail preserving a $5 contribution
  // after the modeled Stripe 2.9% + 30c fee. Not owner approval.
  let retail=Math.max(99,
    Math.floor((cost+ship+530)/100)*100+99);
  for(let k=0;k<100;k++,retail+=100){
    const fee=Math.ceil(retail*.029)+30;
    if(retail-cost-ship-fee>=500)return retail;
  }
  throw new Error("Cannot calculate a safe retail price.");
}
async function selections(blueprintId:number,providerId:number):Promise<Selection[]>{
  const root="/catalog/blueprints/"+blueprintId+"/print_providers/"+providerId;
  const [variants,providers,methods]=await Promise.all([
    supplierGet<BlueprintVariants>("/v1"+root+"/variants.json"),
    supplierGet<Provider[]>("/v1/catalog/blueprints/"+blueprintId+"/print_providers.json"),
    supplierGet<Methods>("/v2"+root+"/shipping.json"),
  ]);
  if(!providers.some(p=>p.id===providerId))
    throw new Error("Supplier is not available for this product.");
  const list=Array.isArray(variants)?variants:
    Array.isArray(variants.variants)?variants.variants:[];
  const available=list.filter(v=>Number.isSafeInteger(v.id)&&v.id>0&&
    v.is_available!==false&&Array.isArray(v.placeholders)&&
    v.placeholders.length>0&&v.placeholders.every(a=>
      typeof a.position==="string"&&/^[a-z_]+$/.test(a.position)&&
      Number.isSafeInteger(a.width)&&Number.isSafeInteger(a.height)&&
      (a.width??0)>=100&&(a.height??0)>=100
    ));
  if(!available.length||available.length>100)
    throw new Error("Print area or option count needs manual review.");
  const shipping=new Map<number,{method:"economy"|"standard";amount:number}>();
  const offered=new Set((methods.data??[]).map(x=>x.attributes?.name));
  for(const method of (["economy","standard"] as const)){
    if(!offered.has(method))continue;
    const rate=await supplierGet<Rates>("/v2"+root+"/shipping/"+method+".json");
    for(const item of rate.data??[]){
      const attrs=item.attributes,m=attrs?.shippingCost?.firstItem;
      const id=attrs?.variantId;
      if(!Number.isSafeInteger(id)||id===undefined||
        attrs?.shippingType!==method||attrs.country?.code!=="US"||
        m?.currency!=="USD"||!Number.isSafeInteger(m.amount)||
        m.amount!<0||m.amount!>10000)continue;
      const old=shipping.get(id);
      if(!old || (method==="economy"&&old.method==="standard"))
        shipping.set(id,{method,amount:m.amount!});
      else if(old.method===method&&m.amount!>old.amount)
        shipping.set(id,{method,amount:m.amount!});
    }
  }
  const candidates=available.flatMap(v=>{
    const row=shipping.get(v.id);
    if(!row)return [];
    const a=v.placeholders![0];
    const positions=[...new Set(v.placeholders!.map(p=>p.position!))].sort();
    return [{id:v.id,option:v.title??("Variant "+v.id),positions,
      width:a.width!,height:a.height!,shipMethod:row.method,
      shipCents:row.amount}];
  });
  if(!candidates.length)throw new Error("US shipping unavailable for all print variants.");
  return candidates;
}
function priceData(template:ShopProduct,available:Selection[]){
  return available.map(sel=>{
    const cost=template.variants?.find(v=>v.id===sel.id)?.cost;
    const valid=Number.isSafeInteger(cost)&&cost!==undefined&&
      cost>0&&cost<=200000;
    const c=valid?cost!:null;
    return {
      variantId:sel.id,option:sel.option,printWidth:sel.width,
      printHeight:sel.height,printPositions:sel.positions,
      shippingMethod:sel.shipMethod,usShippingCents:sel.shipCents,
      productionCostCents:c,
      proposedTotalCents:c===null?null:price99(c,sel.shipCents),
      approvedForSale:false
    };
  });
}
/** Creates only hidden, unmistakably unprintable cost-review templates.
 * NEVER takes a payment, publishes a product or creates a supplier order. */
export async function POST(request:Request){
  if(!await owner(request))
    return NextResponse.json({error:"Verified NOVÉA owner login required."},
      {status:403,headers});
  const body=await request.json().catch(()=>null);
  const offset=body?.offset;
  if(body?.confirmed!==true||!Number.isSafeInteger(offset)||offset<0||
    offset>=SPECIALTY_SUPPLIER_CANDIDATES.length||offset%2!==0)
    return NextResponse.json({error:"Explicit confirmation and valid batch required."},
      {status:400,headers});
  const currentMode=getFulfillmentMode();
  if(currentMode!=="manual"&&currentMode!=="disabled")
    return NextResponse.json({error:"Unsupported fulfillment mode."},{status:409,headers});
  try{
    const {shopId,token}=getPrintifyConfig();
    const existing=await listing(shopId);
    const chosen=SPECIALTY_SUPPLIER_CANDIDATES.slice(offset,offset+2);
    const result=[];
    let placeholder:string|null=null;
    for(const style of chosen){
      const title=PREFIX+style.title;
      try{
        if(!style.providerId||!style.blueprintId)throw new Error("Supplier not selected.");
        const options=await selections(style.blueprintId,style.providerId);
        const matches=existing.filter(v=>v.title===title);
        if(matches.length>1)throw new Error("Duplicate hidden templates require manual review.");
        let template=matches[0];
        if(template){
          if(!template.id||template.visible!==false||
            template.blueprint_id!==style.blueprintId||
            template.print_provider_id!==style.providerId||
            !Array.isArray(template.variants)||
            options.some(v=>!template!.variants!.some(x=>x.id===v.id&&x.is_enabled===true)))
            throw new Error("Existing hidden template differs from current supplier options.");
          // Read current cost from the live Printify product record.
          template=await printifyRequest<ShopProduct>("/shops/"+shopId+
            "/products/"+encodeURIComponent(template.id)+".json");
        }else{
          if(!placeholder)placeholder=await imageId();
          const groups=new Map<string,Selection[]>();
          for(const v of options){
            const key=v.positions.join("|");
            groups.set(key,[...(groups.get(key)??[]),v]);
          }
          const printAreas=[...groups.values()].map(g=>({
            variant_ids:g.map(v=>v.id),
            placeholders:g[0].positions.map(position=>({
              position,images:[{id:placeholder!,x:0.5,y:0.5,scale:1,angle:0}]
            }))
          }));
          const payload={
            title,description:"UNPUBLISHED COST REVIEW ONLY. DO NOT PRINT. DO NOT PUBLISH. Replace all placeholder artwork with verified customer files. The 199.99 price is NOT a selling price.",
            blueprint_id:style.blueprintId,
            print_provider_id:style.providerId,visible:false,
            variants:options.map(v=>({id:v.id,price:INTERNAL_PRICE_CENTS,is_enabled:true})),
            print_areas:printAreas
          };
          const response=await fetch("https://api.printify.com/v1/shops/"+
            shopId+"/products.json",{
              method:"POST",headers:{Authorization:"Bearer "+token,
                "Content-Type":"application/json"},
              body:JSON.stringify(payload),cache:"no-store",
              signal:AbortSignal.timeout(25000)
            });
          if(!response.ok)throw new Error("Hidden supplier template rejected (HTTP "+
            response.status+").");
          template=await response.json() as ShopProduct;
          // Fail closed on unclear responses. Do not retry creating blindly.
          if(!template.id||template.visible!==false||template.title!==title||
            template.blueprint_id!==style.blueprintId||
            template.print_provider_id!==style.providerId||
            !Array.isArray(template.variants))
            throw new Error("Creation outcome unclear; inspect Printify before retrying.");
          existing.push(template);
        }
        const rows=priceData(template,options);
        result.push({title:style.title,status:rows.every(x=>
          x.productionCostCents!==null)?"costs-verified":"costs-incomplete",
          blueprintId:style.blueprintId,providerId:style.providerId,
          templateId:template.id,unpublished:true,
          variantCount:rows.length,rows});
      }catch(error){
        result.push({title:style.title,status:"blocked",error:error instanceof Error?
          error.message.slice(0,220):"Supplier cost review failed."});
      }
    }
    return NextResponse.json({offset,items:result,
      processed:result.length,total:SPECIALTY_SUPPLIER_CANDIDATES.length,
      nextOffset:offset+result.length<SPECIALTY_SUPPLIER_CANDIDATES.length?
        offset+result.length:null,
      costReviewOnly:true,proposalsNotApproved:true,storefrontPricesChanged:false,
      orderCreated:false,manufacturingAuthorized:false,
      note:"Only hidden DO NOT PRINT Printify templates. No purchases or production."},
      {headers});
  }catch(error){
    return NextResponse.json({error:error instanceof Error?
      error.message.slice(0,200):"Supplier cost audit unavailable."},
      {status:503,headers});
  }
}
