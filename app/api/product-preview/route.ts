import "server-only";
import {footwearPlacement} from "../../../lib/footwear-print";
import {NextResponse,after} from "next/server";
import {randomBytes} from "node:crypto";
import {getPrintifyConfig} from "../../../lib/printify";
import {optionPhotoTargets} from "../../../lib/novea-expansion-sale";
import {printify,removeTemp} from "../../../lib/option-photo-job";
import {getApprovedMerchCatalog} from "../../../lib/keepsake-approved-merch";
import {additionalApprovedVariant} from "../../../lib/additional-approved-merch";
import {expansionSaleSkus} from "../../../lib/expansion-sale";
import {nextScreen11Skus} from "../../../lib/next-screen-11-sale";
import {finalSixSkus} from "../../../lib/final-six-sale";
import {phoneCaseSkus} from "../../../lib/phone-case-sale";
import {paperGoodsSaleSkus} from "../../../lib/paper-goods-sale";
import {candleSaleSkus} from "../../../lib/candle-sale";
import {specialtySaleSkus} from "../../../lib/specialty-sale";
import {longSleeveReplacementSkus} from "../../../lib/long-sleeve-replacement-sale";
import {youthCompetitorSkus} from "../../../lib/youth-competitor-sale";
import {budgetGarmentSkus} from "../../../lib/budget-garment-sale";
import {ensurePhotoBucket,readPhotoState,serviceStorage,storePhoto,writePhotoState}
  from "../../../lib/option-photos";

/** Real on-product preview: the shopper's print-ready artwork on the exact
 * option they picked, rendered by Printify. One temporary hidden product is
 * made, photographed and removed. No order, publishing or charge. One
 * preview at a time site-wide. */
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=120;
const reply=(v:object,status=200)=>NextResponse.json(v,{status,headers:{"Cache-Control":"no-store"}});
const pause=(ms:number)=>new Promise(r=>setTimeout(r,ms));
type CatalogVariant={id:number;is_available?:boolean;
  placeholders?:Array<{position?:string;width?:number;height?:number;decoration_method?:string}>};
type Shop={id?:string;visible?:boolean;
  images?:Array<{src?:string;variant_ids?:number[];position?:string;is_default?:boolean}>};

export async function POST(request:Request){
  const admin=serviceStorage();
  if(!admin)return reply({error:"Preview unavailable"},503);
  let body:{blueprintId?:unknown;variantId?:unknown;image?:unknown;position?:unknown;backImage?:unknown};
  try{body=await request.json();}catch{return reply({error:"Invalid request"},400);}
  const bp=Number(body.blueprintId),vid=Number(body.variantId);
  const image=typeof body.image==="string"?body.image:"";
  const m=image.match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
  if(!Number.isSafeInteger(vid)||vid<=0||!m||m[2].length>8_000_000)
    return reply({error:"Invalid request"},400);
  // Owner 12/29: Front & back items send the back design too (view 2).
  const backRaw=typeof body.backImage==="string"?body.backImage:"";
  const bm=backRaw.match(/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/);
  if(backRaw&&(!bm||bm[2].length>8_000_000))return reply({error:"Invalid request"},400);
  // Find the exact product the same way checkout does, for both the newer
  // catalog and the older product lists.
  let target:{blueprintId:number;providerId:number}|null=null;
  if(Number.isSafeInteger(bp)&&bp>0){
    const t=(await optionPhotoTargets()).find(t=>t.blueprintId===bp&&t.variantIds.includes(vid));
    if(t)target={blueprintId:t.blueprintId,providerId:t.providerId};
  }
  if(!target){
    const lists:Array<Array<{variantId:number;blueprintId:number;providerId:number}>>=[
      getApprovedMerchCatalog(),specialtySaleSkus(),expansionSaleSkus(),nextScreen11Skus(),
      finalSixSkus(),phoneCaseSkus(),paperGoodsSaleSkus(),candleSaleSkus(),
      longSleeveReplacementSkus(),youthCompetitorSkus(),budgetGarmentSkus()];
    const hit=lists.flat().find(s=>s.variantId===vid)??additionalApprovedVariant(vid);
    if(hit&&Number.isSafeInteger(hit.blueprintId)&&Number.isSafeInteger(hit.providerId))
      target={blueprintId:hit.blueprintId,providerId:hit.providerId};
  }
  if(!target)return reply({error:"This option can't be previewed yet."},404);

  const state=await readPhotoState();
  if((state.previewLockUntil??0)>Date.now())
    return reply({error:"Another preview is being made. Try again in a few seconds.",busy:true},429);
  state.previewLockUntil=Date.now()+90000;await writePhotoState(admin,state);
  const {shopId}=getPrintifyConfig();
  let tempId="";
  let uploadId="";
  const extraUploads:string[]=[];
  try{
    await ensurePhotoBucket(admin);
    const raw=await printify<CatalogVariant[]|{variants?:CatalogVariant[]}>(
      "/v1/catalog/blueprints/"+target.blueprintId+"/print_providers/"+target.providerId+"/variants.json");
    const v=(Array.isArray(raw)?raw:raw.variants??[]).find(x=>x.id===vid&&x.is_available!==false);
    const spots=(v?.placeholders??[]).filter(p=>typeof p.position==="string"&&
      /^[a-z_]{1,40}$/.test(p.position)&&(p.width??0)>=100&&(p.height??0)>=100);
    // Same print spot the order uses (sent by the editor), so the preview
    // shows exactly where the design will print.
    const wanted=typeof body.position==="string"?body.position:"";
    const spot=spots.find(p=>p.position===wanted)??spots.find(p=>p.position==="front")??spots[0];
    if(!spot)return reply({error:"This option has no printable area."},422);
    // Shoes: both shoes, right way up (owner 12/27).
    const bpTitle=await printify<{title?:string}>("/v1/catalog/blueprints/"+target.blueprintId+".json").then(b=>b.title??"").catch(()=>"");
    const shoe=footwearPlacement(bpTitle,spots.map(p=>p.position as string),spot.position as string);
    const upload=await printify<{id?:string}>("/v1/uploads/images.json",{method:"POST",
      body:{file_name:"novea-preview-"+randomBytes(6).toString("hex")+"."+(m[1]==="png"?"png":"jpg"),
        contents:m[2]}});
    if(!upload.id)throw Error("Printify did not accept the artwork.");
    uploadId=upload.id;
    const backSpot=bm&&!shoe&&spot.position==="front"?spots.find(p=>p.position==="back"):undefined;
    let backUploadId="";
    if(backSpot&&bm){
      const b=await printify<{id?:string}>("/v1/uploads/images.json",{method:"POST",
        body:{file_name:"novea-preview-"+randomBytes(6).toString("hex")+"."+(bm[1]==="png"?"png":"jpg"),contents:bm[2]}});
      if(b.id){backUploadId=b.id;extraUploads.push(b.id);}
    }
    const created=await printify<Shop>("/v1/shops/"+shopId+"/products.json",{method:"POST",body:{
      title:"NOVÉA PREVIEW TEMP — "+target.blueprintId+"-"+vid,visible:false,
      description:"Temporary NOVÉA customer preview. Never publish, order or print. Removed automatically.",
      blueprint_id:target.blueprintId,print_provider_id:target.providerId,
      variants:[{id:vid,price:19999,is_enabled:true}],
      print_areas:[{variant_ids:[vid],placeholders:[...(shoe?.positions??[spot.position as string]).map(position=>({position,
        ...(spot.decoration_method?{decoration_method:spot.decoration_method}:{}),
        images:[{id:upload.id,x:0.5,y:0.5,scale:1,angle:shoe?.angle??0}]})),
        ...(backSpot&&backUploadId?[{position:"back",...(backSpot.decoration_method?{decoration_method:backSpot.decoration_method}:{}),
          images:[{id:backUploadId,x:0.5,y:0.5,scale:1,angle:0}]}]:[])]}]
    }});
    if(typeof created.id!=="string")throw Error("Printify did not create the preview.");
    tempId=created.id;
    state.pendingDelete.push(tempId);await writePhotoState(admin,state);
    let product:Shop=created;
    // Owner 12/26 ("20 seconds is a long time"): ask Printify more often.
    // Owner 12/30: some products (like the 8.5x11 clear prints) take longer; wait up to ~35 s.
    for(let i=0;i<20&&!(product.images??[]).length;i++){
      await pause(i<6?1200:2000);
      product=await printify<Shop>("/v1/shops/"+shopId+"/products/"+tempId+".json");
    }
    const okSrc=(im:{src?:string})=>typeof im.src==="string"&&/^https:\/\/[a-z0-9.-]*printify\.com\//.test(im.src);
    let imgs=(product.images??[]).filter(im=>okSrc(im)&&im.variant_ids?.map(Number).includes(vid));
    // Owner 12/27: some products (like the key holder) list their photos
    // without this option's number. Use their photos instead of failing.
    if(!imgs.length)imgs=(product.images??[]).filter(okSrc);
    const best=imgs.find(im=>im.position===spot.position&&im.is_default)??imgs.find(im=>im.position===spot.position)??imgs.find(im=>im.is_default)??imgs[0];
    if(!best?.src)throw Error("Printify hasn't made the preview photo yet. Try again.");
    let lastTry="";
    const keep=async(src:string,tries:number)=>{
      for(let i=0;i<tries;i++){
        const r=await fetch(src,{cache:"no-store",redirect:"follow",signal:AbortSignal.timeout(25000),
          headers:{Accept:"image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8",
            "User-Agent":"Mozilla/5.0 (compatible; NOVEA-preview/1.0; +https://noveaodelis.com)"}}).catch((e:unknown)=>{
          lastTry=e instanceof Error?e.name:"network";return null;});
        // Owner 12/27: Printify sometimes labels its photos oddly (e.g. image/jpg
        // or octet-stream). Go by the picture's own first bytes instead.
        const buf=r?.ok?await r.arrayBuffer().catch(()=>null):null;
        const b=buf?new Uint8Array(buf.slice(0,12)):null;
        const type=!b?"":b[0]===0xFF&&b[1]===0xD8?"image/jpeg":b[0]===0x89&&b[1]===0x50&&b[2]===0x4E&&b[3]===0x47?"image/png"
          :b[0]===0x52&&b[1]===0x49&&b[2]===0x46&&b[3]===0x46&&b[8]===0x57&&b[9]===0x45?"image/webp":"";
        if(r)lastTry="HTTP "+r.status+" · "+((r.headers.get("content-type")??"?").split(";")[0])+" · "+(buf?.byteLength??0)+" bytes";
        if(buf&&type&&buf.byteLength>2048)return storePhoto(admin,
          "previews/"+randomBytes(10).toString("hex")+(type==="image/png"?".png":type==="image/webp"?".webp":".jpg"),buf,type);
        if(i<tries-1)await pause(i<4?1500:2500);
      }
      return "";
    };
    // Owner 12/25: a few more angles so shoppers can turn the product.
    // All photos are saved at the same time instead of one after another.
    // Front & back: the back photo comes right after the front (view 2).
    const backPhoto=backUploadId?(imgs.find(im=>im.position==="back"&&im.src!==best.src)?.src):undefined;
    const more=[...new Set([...(backPhoto?[backPhoto]:[]),...imgs.map(im=>im.src!)].filter(src=>src!==best.src))].slice(0,3);
    const [first,...rest]=await Promise.all([keep(best.src,6),...more.map(src=>keep(src,2).catch(()=>""))]);
    // Owner 12/27: Printify's photo maker sometimes errors (HTTP 500) on one
    // camera angle for a product (the key holder). Use another angle instead.
    const stored=first||rest.find(Boolean)||"";
    if(!first&&stored)rest.splice(rest.indexOf(stored),1);
    if(!stored)throw Error("Printify made the photo but it did not download. Try again. ("+lastTry+")");
    const extra=rest.filter(Boolean);
    return reply({url:stored,urls:[stored,...extra],ordersCreated:0});
  }catch(e){
    return reply({error:(e instanceof Error?e.message:"Preview failed").slice(0,160)},502);
  }finally{
    // Clean-up (removing the temporary Printify item) runs after the
    // shopper already has the picture, so it no longer adds to the wait.
    const id=tempId, up=uploadId;
    after(async()=>{
      // Owner 12/27: archive the small preview picture so Printify's
      // My files doesn't fill up. Real order files are never touched.
      if(up)await printify("/v1/uploads/"+up+"/archive.json",{method:"POST"}).catch(()=>null);
      for(const x of extraUploads)await printify("/v1/uploads/"+x+"/archive.json",{method:"POST"}).catch(()=>null);
      if(id&&await removeTemp(shopId,id).catch(()=>false))
        state.pendingDelete=state.pendingDelete.filter(x=>x!==id);
      state.previewLockUntil=0;
      await writePhotoState(admin,state).catch(()=>{});
    });
  }
}
