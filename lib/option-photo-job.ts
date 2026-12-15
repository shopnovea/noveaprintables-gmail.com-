import "server-only";
import {NextResponse} from "next/server";
import {createHash} from "node:crypto";
import sharp from "sharp";
import {getPrintifyConfig} from "./printify";
import {requireUSPrintifyProvider} from "./us-supplier-only";
import {optionPhotoTargets} from "./novea-expansion-sale";
import {ensurePhotoBucket,readPhotoManifest,readPhotoState,serviceStorage,
  storePhoto,writePhotoManifest,writePhotoState,type PhotoState}
  from "./option-photos";

/** Customer photos for every priced size/color/style.
 *
 * Printify only renders per-option product photos (mockups) for shop
 * products. To avoid growing the shop inventory that checkout scans, each
 * style gets ONE temporary hidden product with NOVÉA's sample design. Its
 * photos are copied to NOVÉA's public photo storage, then the temporary
 * product is removed. Never published, ordered, printed or charged; no
 * customer price, listing or existing Printify product is changed.
 */
const TEMP_PREFIX="NOVÉA OPTION PHOTOS TEMP — ";
// Owner choice: show the plain product in the chosen color, no sample art.
// Printify needs an image in the print area, so this is a transparent file.
const SAMPLE_FILE="novea-blank-v1.png";
const MAX_VARIANTS=100;
/** Above this share of exactly-equal neighbouring pixels a picture is treated
 * as a flat drawing (measured: drawings 0.79–0.84, camera photos ≤0.51). */
const FLAT_LIMIT=0.65;
const reply=(v:object,status=200)=>NextResponse.json(v,{status,headers:{"Cache-Control":"private, no-store"}});

type CatalogVariant={id:number;title?:string;is_available?:boolean;
  placeholders?:Array<{position?:string;width?:number;height?:number;decoration_method?:string}>};
type ShopProduct={id?:string;title?:string;visible?:boolean;blueprint_id?:number;
  print_provider_id?:number;
  images?:Array<{src?:string;variant_ids?:number[];position?:string;is_default?:boolean}>};
type Upload={id?:string;file_name?:string};

const pause=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
export async function printify<T>(path:string,init?:{method:"POST"|"DELETE";body?:object}):Promise<T>{
  const {token}=getPrintifyConfig();
  let last="Printify request failed";
  for(let attempt=0;attempt<(init?1:3);attempt++){
    try{
      const r=await fetch("https://api.printify.com"+path,{
        method:init?.method??"GET",cache:"no-store",signal:AbortSignal.timeout(30000),
        headers:{Authorization:"Bearer "+token,Accept:"application/json",
          ...(init?.body?{"Content-Type":"application/json"}:{})},
        ...(init?.body?{body:JSON.stringify(init.body)}:{})
      });
      if(r.ok){
        const text=await r.text();
        return (text?JSON.parse(text):{}) as T;
      }
      last="Printify HTTP "+r.status;
      if(init||![429,500,502,503,504].includes(r.status))break;
    }catch(e){last=e instanceof Error?e.message:last;if(init)break;}
    await pause(1200*(attempt+1));
  }
  throw Error(last);
}
async function sampleImageId(state:PhotoState):Promise<string>{
  if(state.sampleImageId&&state.sampleImageFile===SAMPLE_FILE)return state.sampleImageId;
  for(let page=1;page<=10;page++){
    const list=await printify<{data?:Upload[];last_page?:number}>(
      "/v1/uploads.json?page="+page+"&limit=50");
    const found=list.data?.find(u=>u.file_name===SAMPLE_FILE&&typeof u.id==="string");
    if(found?.id)return found.id;
    if(!list.last_page||page>=list.last_page)break;
  }
  const created=await printify<Upload>("/v1/uploads/images.json",{method:"POST",
    // The live shop domain is always public (preview URLs may be protected).
    body:{file_name:SAMPLE_FILE,url:"https://noveaodelis.com/novea-blank.png"}});
  if(!created.id)throw Error("Printify did not accept the sample design.");
  return created.id;
}
export async function removeTemp(shopId:string,id:string){
  try{await printify("/v1/shops/"+shopId+"/products/"+id+".json",{method:"DELETE"});return true;}
  catch(e){return /HTTP 404/.test(e instanceof Error?e.message:"");}
}
function signature(providerId:number,ids:number[]){
  return "v4-real:"+providerId+":"+createHash("sha1").update([...ids].sort((a,b)=>a-b).join(",")).digest("hex").slice(0,16);
}

async function photograph(target:{blueprintId:number;providerId:number;title:string;variantIds:number[]},
  shopId:string,imageId:string,state:PhotoState,admin:NonNullable<ReturnType<typeof serviceStorage>>,
  saveState:()=>Promise<void>){
  const {blueprintId:bp,providerId:pid}=target;
  await requireUSPrintifyProvider(pid);
  const raw=await printify<CatalogVariant[]|{variants?:CatalogVariant[]}>(
    "/v1/catalog/blueprints/"+bp+"/print_providers/"+pid+"/variants.json");
  const catalog=Array.isArray(raw)?raw:raw.variants??[];
  const groups=new Map<string,number[]>();
  for(const id of target.variantIds.slice(0,MAX_VARIANTS)){
    const v=catalog.find(x=>x.id===id&&x.is_available!==false);
    const spots=(v?.placeholders??[]).filter(p=>typeof p.position==="string"&&
      /^[a-z_]{1,40}$/.test(p.position)&&(p.width??0)>=100&&(p.height??0)>=100);
    const spot=spots.find(p=>p.position==="front")??spots[0];
    if(!spot)continue;
    const key=spot.position+"|"+(spot.decoration_method??"");
    groups.set(key,[...(groups.get(key)??[]),id]);
  }
  const ids=[...groups.values()].flat();
  if(!ids.length)return {photos:0,note:"no printable option to photograph"};
  const created=await printify<ShopProduct>("/v1/shops/"+shopId+"/products.json",{method:"POST",body:{
    title:TEMP_PREFIX+bp+"-"+pid+" — "+target.title,
    description:"Temporary NOVÉA photo-only product. Never publish, order or print. Removed automatically.",
    blueprint_id:bp,print_provider_id:pid,visible:false,
    variants:ids.map(id=>({id,price:19999,is_enabled:true})),
    print_areas:[...groups.entries()].map(([key,variantIds])=>{
      const [position,method]=key.split("|");
      return {variant_ids:variantIds,placeholders:[{position,
        ...(method?{decoration_method:method}:{}),
        images:[{id:imageId,x:0.5,y:0.5,scale:1,angle:0}]}]};
    })
  }});
  if(typeof created.id!=="string"||!/^[a-zA-Z0-9]{12,64}$/.test(created.id))
    throw Error("Printify did not return the temporary photo product.");
  const temp=created as ShopProduct&{id:string};
  // Record the temporary product BEFORE anything else so it is always removed.
  state.pendingDelete.push(temp.id);await saveState();
  try{
    return await capture(temp,ids,bp,pid,shopId,admin);
  }finally{
    if(await removeTemp(shopId,temp.id)){
      state.pendingDelete=state.pendingDelete.filter(x=>x!==temp.id);await saveState();
    }
  }
}
async function capture(created:ShopProduct&{id:string},ids:number[],bp:number,pid:number,
  shopId:string,admin:NonNullable<ReturnType<typeof serviceStorage>>){
  let product:ShopProduct=created;
  for(let tries=0;tries<4;tries++){
    await pause(5000);
    product=await printify<ShopProduct>("/v1/shops/"+shopId+"/products/"+created.id+".json");
    if((product.images??[]).length)break;
  }
  if(product.visible===true)throw Error("Temporary photo product became visible; stopped.");
  // Printify renders some products only as flat illustrations. The owner
  // wants real photos only: test each candidate picture and skip drawings,
  // trying the product's other camera views first.
  const label=(im:{src?:string})=>{
    try{return (new URL(im.src as string).searchParams.get("camera_label")??"").toLowerCase();}
    catch{return "";}
  };
  const tested=new Map<string,{url:string}|null>();
  let rejectedSample:string|null=null;
  async function realPhoto(src:string):Promise<{url:string}|null>{
    if(tested.has(src))return tested.get(src)!;
    let result:{url:string}|null=null;
    try{
      const r=await fetch(src,{signal:AbortSignal.timeout(30000),cache:"no-store"});
      const type=(r.headers.get("content-type")??"").split(";")[0].trim();
      if(r.ok&&/^image\/(jpeg|png|webp)$/.test(type)){
        const body=await r.arrayBuffer();
        const drawing=body.byteLength>=2048&&body.byteLength<=6000000?await isIllustration(body):true;
        if(drawing&&!rejectedSample&&body.byteLength>=2048&&body.byteLength<=6000000){
          // Keep ONE rejected picture so the owner can see what was skipped.
          const ext=type==="image/png"?"png":type==="image/webp"?"webp":"jpg";
          rejectedSample=await storePhoto(admin,"rejected/"+bp+"."+ext,body,type).catch(()=>null);
        }
        if(body.byteLength>=2048&&body.byteLength<=6000000&&!drawing){
          const ext=type==="image/png"?"png":type==="image/webp"?"webp":"jpg";
          const name=createHash("sha1").update(src).digest("hex").slice(0,20);
          result={url:await storePhoto(admin,"photos/"+bp+"/"+name+"."+ext,body,type)};
        }
      }
    }catch{/* treated as no photo */}
    tested.set(src,result);
    return result;
  }
  const photos:Record<string,string>={};
  let count=0,drawingsOnly=0;
  flatScores.length=0;
  for(const id of ids){
    const imgs=(product.images??[]).filter(im=>typeof im.src==="string"&&
      /^https:\/\/[a-z0-9.-]*printify\.com\//.test(im.src)&&im.variant_ids?.includes(id));
    const ordered=[
      ...imgs.filter(im=>/person|model|lifestyle|context|folded|hanging|on-?model|room|scene/.test(label(im))),
      ...imgs.filter(im=>im.is_default),...imgs.filter(im=>im.position==="front"),...imgs
    ].filter((im,k,a)=>a.findIndex(x=>x.src===im.src)===k).slice(0,4);
    let found:{url:string}|null=null;
    for(const im of ordered){found=await realPhoto(im.src as string);if(found)break;}
    if(found){photos[String(id)]=found.url;count++;}else if(ordered.length)drawingsOnly++;
  }
  // Products Printify only illustrates get an empty set: shoppers then see
  // the regular real product photo, never a drawing.
  await writePhotoManifest(admin,{blueprintId:bp,providerId:pid,
    updatedAt:new Date().toISOString(),photos,art:"real-v1"});
  const sorted=[...flatScores].sort((a,b)=>a-b);
  const range=sorted.length?" · flatness "+sorted[0]+"–"+sorted[sorted.length-1]+
    " (median "+sorted[Math.floor(sorted.length/2)]+", limit "+FLAT_LIMIT+")":"";
  return {photos:count,...(rejectedSample?{rejectedSample}:{}),
    ...(drawingsOnly||range?{note:(drawingsOnly?drawingsOnly+" options only had drawings":"")+range}:{})};
}

/** True for flat illustrations: most neighbouring product pixels are
 * exactly equal. Real photos (studio or lifestyle) score far lower. */
// Flatness score of the last pictures tested (for the owner's report).
const flatScores:number[]=[];
async function isIllustration(body:ArrayBuffer):Promise<boolean>{
  const {data}=await sharp(Buffer.from(body)).resize(128,128,{fit:"fill",kernel:"nearest"})
    .removeAlpha().raw().toBuffer({resolveWithObject:true});
  const bg=[data[0],data[1],data[2]];
  const isBg=(i:number)=>Math.abs(data[i]-bg[0])+Math.abs(data[i+1]-bg[1])+Math.abs(data[i+2]-bg[2])<12||
    (data[i]>246&&data[i+1]>246&&data[i+2]>246);
  let flat=0,n=0;
  for(let i=3;i<data.length;i+=3){
    if(isBg(i)||isBg(i-3))continue;
    n++;
    if(data[i]===data[i-3]&&data[i+1]===data[i-2]&&data[i+2]===data[i-1])flat++;
  }
  const score=n>500?flat/n:0;
  flatScores.push(Math.round(score*100)/100);
  return n>500&&score>FLAT_LIMIT;
}

export async function runOptionPhotos(opts:{limit:number;blueprintId?:number;useLock?:boolean;redo?:boolean}){
  const admin=serviceStorage();
  if(!admin)return reply({error:"Photo storage unavailable"},503);
  const limit=Math.min(4,Math.max(1,opts.limit||2));
  try{
    const {shopId}=getPrintifyConfig();
    await ensurePhotoBucket(admin);
    const state=await readPhotoState();
    const saveState=()=>writePhotoState(admin,state);
    if(opts.useLock){
      // One on-demand job at a time across the whole site.
      if((state.lockUntil??0)>Date.now())return reply({success:true,busy:true,processed:0});
      state.lockUntil=Date.now()+240000;await saveState();
    }
    try{
    // Always clean up earlier temporary products first.
    for(const id of [...state.pendingDelete]){
      if(await removeTemp(shopId,id))state.pendingDelete=state.pendingDelete.filter(x=>x!==id);
    }
    await saveState();
    if(state.pendingDelete.length>3)
      return reply({error:"Temporary photo products could not be removed; paused.",
        pending:state.pendingDelete.length},503);
    const targets=(await optionPhotoTargets()).sort((a,b)=>a.blueprintId-b.blueprintId);
    const todo:typeof targets=[];
    if(opts.blueprintId!==undefined){
      const t=targets.find(x=>x.blueprintId===opts.blueprintId);
      if(t&&opts.redo){delete state.failures[String(t.blueprintId)];todo.push(t);}
      else if(t&&state.completed[String(t.blueprintId)]!==signature(t.providerId,t.variantIds)&&
         (state.failures[String(t.blueprintId)]??0)<3)todo.push(t);
    }else for(let i=0;i<targets.length&&todo.length<limit;i++){
      const t=targets[(state.cursor+i)%targets.length];
      const key=String(t.blueprintId);
      if(state.completed[key]===signature(t.providerId,t.variantIds))continue;
      if((state.failures[key]??0)>=3)continue;
      todo.push(t);
    }
    if(!todo.length)return reply({success:true,complete:true,processed:0,
      styles:targets.length,done:Object.keys(state.completed).length,ordersCreated:0});
    state.sampleImageId=await sampleImageId(state);
    state.sampleImageFile=SAMPLE_FILE;
    await saveState();
    const results:Array<{title:string;photos?:number;error?:string;note?:string;rejectedSample?:string}>=[];
    for(const t of todo){
      const key=String(t.blueprintId);
      try{
        const r=await photograph(t,shopId,state.sampleImageId,state,admin,saveState);
        state.completed[key]=signature(t.providerId,t.variantIds);
        delete state.failures[key];
        results.push({title:t.title,photos:r.photos,...("note" in r&&r.note?{note:r.note}:{}),
          ...("rejectedSample" in r&&r.rejectedSample?{rejectedSample:r.rejectedSample}:{})});
      }catch(e){
        state.failures[key]=(state.failures[key]??0)+1;
        results.push({title:t.title,error:(e instanceof Error?e.message:"failed").slice(0,140)});
      }
      if(opts.blueprintId===undefined)
        state.cursor=(targets.findIndex(x=>x.blueprintId===t.blueprintId)+1)%Math.max(1,targets.length);
      await saveState();
    }
    const done=targets.filter(t=>state.completed[String(t.blueprintId)]===
      signature(t.providerId,t.variantIds)).length;
    return reply({success:true,processed:todo.length,results,styles:targets.length,done,
      complete:done+targets.filter(t=>(state.failures[String(t.blueprintId)]??0)>=3).length>=targets.length,
      pendingRemoval:state.pendingDelete.length,ordersCreated:0,customerCharges:0,
      customerPricesChanged:0,listingsPublished:0});
    }finally{
      if(opts.useLock){state.lockUntil=0;await saveState().catch(()=>{});}
    }
  }catch(e){
    return reply({error:"Option photo batch stopped.",
      detail:(e instanceof Error?e.message:"unknown").slice(0,180)},503);
  }
}
