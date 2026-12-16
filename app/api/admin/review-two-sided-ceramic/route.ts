import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig,printifyRequest} from "../../../../lib/printify";
import {internalTemplateImageBase64,TEMPLATE_IMAGE_NAME} from "../../../../lib/printify-template-artwork";
import {getFulfillmentMode} from "../../../../lib/keepsake-config";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const h={"Cache-Control":"private, no-store"};
const reply=(x:object,status=200)=>NextResponse.json(x,{status,headers:h});
const BLUEPRINT=1599;
const PROVIDER=48;
const TITLE="NOVÉA INTERNAL CERAMIC 2-SIDE DO NOT PRINT — Ceramic Ornaments, 2-Side Print";
type V={id:number;title?:string;is_available?:boolean;is_enabled?:boolean;cost?:number;
 placeholders?:Array<{position?:string;width?:number;height?:number}>};
type ShopProduct={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
 print_provider_id?:number;variants?:V[]};
type ShopPage={data?:ShopProduct[];last_page?:number};
type Upload={id?:string;file_name?:string;mime_type?:string;width?:number;height?:number};
type UploadPage={data?:Upload[];last_page?:number};
type Rates={data?:Array<{attributes?:{variantId?:number;shippingType?:string;
  country?:{code?:string};shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>};
type VariantList=V[]|{variants?:V[]};
type Shape="Circle"|"Heart"|"Oval"|"Star";
type Choice={id:number;shape:Shape;title:string;w:number;h:number;
 positions:["back","front"];method:"economy"|"standard";ship:number};
function minimumRetail(cost:number,ship:number){
 for(let price=99;price<100000;price+=100){
   if(price-cost-ship-Math.ceil(price*.029)-30>=500)return price;
 }
 throw Error("No safe retail price available.");
}
async function getJson<T>(path:string):Promise<T>{
 if(!/^\/v[12]\/catalog\//.test(path)||path.includes(".."))
   throw Error("Invalid catalog path.");
 const {token}=getPrintifyConfig();
 const r=await fetch("https://api.printify.com"+path,{
   headers:{Authorization:"Bearer "+token,Accept:"application/json"},
   cache:"no-store",signal:AbortSignal.timeout(13000)
 });
 if(!r.ok)throw Error("Product options temporarily unavailable.");
 return r.json() as Promise<T>;
}
async function shopProducts(shopId:string){
 const first=await printifyRequest<ShopPage>("/shops/"+shopId+"/products.json?page=1&limit=50");
 if(!Array.isArray(first.data)||!Number.isSafeInteger(first.last_page)||
    (first.last_page??0)<1||(first.last_page??0)>10)
   throw Error("Product inventory cannot be safely reviewed.");
 const pages=await Promise.all(Array.from({length:first.last_page!-1},(_,i)=>
   printifyRequest<ShopPage>("/shops/"+shopId+"/products.json?page="+(i+2)+"&limit=50")));
 if(pages.some(p=>!Array.isArray(p.data)))throw Error("Product listing incomplete.");
 return [first,...pages].flatMap(p=>p.data??[]);
}
async function placeholderImage(){
 for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
   const data=await printifyRequest<UploadPage>("/uploads.json?page="+page+"&limit=50");
   if(!Array.isArray(data.data)||!Number.isSafeInteger(data.last_page))
     throw Error("Print artwork inventory could not be checked.");
   const found=data.data.find(x=>x.file_name===TEMPLATE_IMAGE_NAME&&
     x.mime_type==="image/png"&&x.width===1536&&x.height===1536);
   if(found?.id)return found.id;
   if(page>=data.last_page!)break;
 }
 const {token}=getPrintifyConfig();
 const r=await fetch("https://api.printify.com/v1/uploads/images.json",{
   method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
   body:JSON.stringify({file_name:TEMPLATE_IMAGE_NAME,contents:internalTemplateImageBase64()}),
   cache:"no-store",signal:AbortSignal.timeout(25000)
 });
 if(!r.ok)throw Error("Unable to prepare internal cost-review artwork.");
 const x=await r.json() as Upload;
 if(!x.id||x.width!==1536||x.height!==1536||x.mime_type!=="image/png")
   throw Error("Internal review image requires verification.");
 return x.id;
}
async function verifiedOwner(req:Request){
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const bearer=req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!email||!url||!anon||!bearer)return false;
 const db=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await db.auth.getUser(bearer);
 return !error&&!!user?.email_confirmed_at&&user.email?.trim().toLowerCase()===email;
}
/** Owner-only preparation and price check. Creates only an invisible
 * DO NOT PRINT review template; never takes money or starts production. */
export async function POST(req:Request){
 if(!await verifiedOwner(req))return reply({error:"Owner sign-in required."},403);
 const input=await req.json().catch(()=>null);
 if(input?.confirmNoPurchaseReview!==true)return reply({error:"Explicit no-purchase review confirmation required."},400);
 if(!["manual","disabled"].includes(getFulfillmentMode()))
   return reply({error:"Fulfillment mode is not safe for review."},409);
 try{
   const {shopId}=getPrintifyConfig();
   const base="/catalog/blueprints/"+BLUEPRINT+"/print_providers/"+PROVIDER;
   const [raw,methods,products]=await Promise.all([
     getJson<VariantList>("/v1"+base+"/variants.json"),
     getJson<{data?:Array<{attributes?:{name?:string}}>} >("/v2"+base+"/shipping.json"),
     shopProducts(shopId)
   ]);
   const current=Array.isArray(raw)?raw:Array.isArray(raw.variants)?raw.variants:[];
   const valid:Omit<Choice,"method"|"ship">[]=[];
   for(const x of current){
     const shape=(["Circle","Heart","Oval","Star"] as const).find(name=>
       new RegExp("(?:^|\\W)"+name+"(?:$|\\W)","i").test(x.title??""));
     const front=x.placeholders?.find(a=>a.position==="front");
     const back=x.placeholders?.find(a=>a.position==="back");
     if(!shape||x.is_available===false||!Number.isSafeInteger(x.id)||
       !front||!back||!Number.isSafeInteger(front.width)||!Number.isSafeInteger(front.height)||
       front.width!<100||front.height!<100||
       front.width!==back.width||front.height!==back.height)continue;
     valid.push({id:x.id,shape,title:x.title??shape,w:front.width!,h:front.height!,
       positions:["back","front"]});
   }
   if(valid.length<4||valid.length>16||
      !(["Circle","Heart","Oval","Star"] as const).every(s=>valid.some(v=>v.shape===s)))
     return reply({error:"Not all four ceramic shapes with two matching print faces are confirmed."},409);
   const selected=new Map<number,Choice>();
   const offered=new Set((methods.data??[]).map(x=>x.attributes?.name));
   for(const method of (["economy","standard"] as const)){
     if(!offered.has(method))continue;
     const rates=await getJson<Rates>("/v2"+base+"/shipping/"+method+".json");
     const amounts=new Map<number,number>();
     for(const row of rates.data??[]){
       const a=row.attributes,price=a?.shippingCost?.firstItem;
       if(a?.shippingType!==method||a.country?.code!=="US"||
         price?.currency!=="USD"||!Number.isSafeInteger(price.amount)||
         price.amount!<0||price.amount!>20000||!Number.isSafeInteger(a.variantId))
         continue;
       amounts.set(a.variantId!,Math.max(amounts.get(a.variantId!)??0,price.amount!));
     }
     for(const option of valid){
       const amount=amounts.get(option.id);
       if(amount===undefined)continue;
       const old=selected.get(option.id);
       if(!old||amount<old.ship)selected.set(option.id,{...option,method,ship:amount});
     }
   }
   const choices=[...selected.values()];
   if(choices.length<4||!(["Circle","Heart","Oval","Star"] as const).every(s=>choices.some(v=>v.shape===s)))
     return reply({error:"U.S. basic shipping rates are incomplete for the two-sided ceramic shapes."},409);
   let existing=products.filter(x=>x.title===TITLE);
   if(existing.length>1)return reply({error:"Duplicate private cost review templates must be reconciled."},409);
   let template=existing[0];
   let templateCreated=false;
   if(template){
     if(template.visible!==false||template.blueprint_id!==BLUEPRINT||
       template.print_provider_id!==PROVIDER||!template.id)
       return reply({error:"Existing private review template does not match the requested ceramic."},409);
   }else{
     const image=await placeholderImage();
     const groups=new Map<string,Choice[]>();
     for(const x of choices){
       const key=x.w+"x"+x.h;
       groups.set(key,[...(groups.get(key)??[]),x]);
     }
     const print_areas=[...groups.values()].map(rows=>({
       variant_ids:rows.map(x=>x.id),
       placeholders:rows[0].positions.map(position=>({
         position,images:[{id:image,x:0.5,y:0.5,scale:1,angle:0}]
       }))
     }));
     const payload={
       title:TITLE,description:"INTERNAL COST REVIEW ONLY. NO CUSTOMER ARTWORK. NEVER PUBLISH OR PRINT.",
       blueprint_id:BLUEPRINT,print_provider_id:PROVIDER,visible:false,
       variants:choices.map(x=>({id:x.id,price:19999,is_enabled:true})),
       print_areas
     };
     const {token}=getPrintifyConfig();
     const r=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products.json",{
       method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
       body:JSON.stringify(payload),cache:"no-store",signal:AbortSignal.timeout(25000)
     });
     if(!r.ok)return reply({error:"Private two-sided ceramic price review template was not accepted. No product was published."},409);
     template=await r.json() as ShopProduct;
     templateCreated=true;
     if(!template?.id||template.visible!==false)
       return reply({error:"Private review template needs manual reconciliation."},409);
   }
   const details=await printifyRequest<ShopProduct>("/shops/"+shopId+
     "/products/"+encodeURIComponent(template.id!)+".json");
   if(details.visible!==false||details.blueprint_id!==BLUEPRINT||
     details.print_provider_id!==PROVIDER)
     return reply({error:"Private template validation failed."},409);
   const list=choices.flatMap(choice=>{
     const match=details.variants?.filter(v=>v.id===choice.id)??[];
     const cost=match.length===1?match[0].cost:undefined;
     if(!Number.isSafeInteger(cost)||!cost||cost<=0||cost>100000||match[0].is_enabled!==true)
       return [];
     const retail=minimumRetail(cost,choice.ship);
     return [{variantId:choice.id,shape:choice.shape,option:choice.title,
       printPositions:choice.positions,printWidth:choice.w,printHeight:choice.h,
       productionCostCents:cost,shippingMethod:choice.method,
       basicUSShippingCents:choice.ship,minimumRetailCents:retail,
       minimumRetailDollars:"$"+(retail/100).toFixed(2)}];
   });
   const ready=list.length===choices.length&&
     (["Circle","Heart","Oval","Star"] as const).every(s=>list.some(x=>x.shape===s));
   return reply({readOnlyForCustomer:true,blueprintId:BLUEPRINT,providerId:PROVIDER,
     templateCreated,privateTemplate:true,reviewedOptions:list.length,
     allFourShapesVerified:ready,variants:list,
     approvedForSale:false,customerOrdersCreated:0,paymentsCreated:0,
     fulfillmentStarted:false,
     status:ready?"READY FOR OWNER RETAIL APPROVAL — NOT YET SELLING":
       "SOME OPTIONS NEED REVIEW — NOT YET SELLING"});
 }catch(e){
   console.error("Two-sided ceramic cost audit unsuccessful.");
   return reply({error:e instanceof Error?e.message:"Ceramic comparison is unavailable.",
     customerOrdersCreated:0,paymentsCreated:0},503);
 }
}
