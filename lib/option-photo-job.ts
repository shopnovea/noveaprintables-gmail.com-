import "server-only";
import {MAX_PRINTIFY_PAGES} from "./printify-page-limit";
import {NextResponse} from "next/server";
import {createHash} from "node:crypto";
import sharp from "sharp";
import {getPrintifyConfig} from "./printify";
import {requireUSPrintifyProvider} from "./us-supplier-only";
import {optionPhotoTargets} from "./novea-expansion-sale";
import {colorNameRgb} from "./color-names";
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
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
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
  return "v9-real:"+providerId+":"+createHash("sha1").update([...ids].sort((a,b)=>a-b).join(",")).digest("hex").slice(0,16);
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
    return await capture(temp,ids,bp,pid,shopId,admin,catalog);
  }finally{
    if(await removeTemp(shopId,temp.id)){
      state.pendingDelete=state.pendingDelete.filter(x=>x!==temp.id);await saveState();
    }
  }
}
async function capture(created:ShopProduct&{id:string},ids:number[],bp:number,pid:number,
  shopId:string,admin:NonNullable<ReturnType<typeof serviceStorage>>,catalog:CatalogVariant[]=[]){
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
  // Printify only drew some colors. Its catalog gallery has REAL photos of
  // several colors (not labelled), so pair each still-missing color with the
  // real catalog photo whose garment color is closest to that color's name.
  const missing=ids.filter(id=>!photos[String(id)]);
  let matched=0;let galleryReport="";
  if(missing.length){
    try{
      const bpInfo=await printify<{images?:string[]}>("/v1/catalog/blueprints/"+bp+".json");
      const gallery:Array<{src:string;rgb:[number,number,number]}>=[];
      for(const src of (bpInfo.images??[]).filter(u=>typeof u==="string"&&/^https:\/\//.test(u)).slice(0,80)){
        try{
          const r=await fetch(src,{signal:AbortSignal.timeout(20000),cache:"no-store"});
          if(!r.ok)continue;
          const body=await r.arrayBuffer();
          if(await isIllustration(body))continue;
          const rgb=await garmentColor(body);
          if(rgb)gallery.push({src,rgb});
        }catch{/* skip this photo */}
      }
      const hex=(c:number[])=>"#"+c.map(x=>Math.round(x).toString(16).padStart(2,"0")).join("");
      galleryReport=gallery.length?" · "+gallery.length+" real catalog photos checked":"";
      const stored=new Map<string,string>();
      for(const id of missing){
        const title=catalog.find(v=>v.id===id)?.title??"";
        // Two-color options ("Black/ Lime Shock") can't be matched: a photo
        // with the right body color may show the wrong stripe/trim color.
        const colorWords=title.split("/").map(x=>x.trim()).filter(x=>colorNameRgb(x));
        if(colorWords.length>1)continue;
        // The FIRST color word is the shirt's main color ("Maroon/ White / S"
        // → maroon); size words never match a color name.
        const want=colorNameRgb(title);
        if(!want)continue;
        let best:{src:string;d:number}|null=null;
        for(const g of gallery){
          if(!sameColorFamily(g.rgb,want))continue;
          const d=Math.hypot(g.rgb[0]-want[0],g.rgb[1]-want[1],g.rgb[2]-want[2]);
          if(!best||d<best.d)best={src:g.src,d};
        }
        // Greys vary most between photos ("Gusty Grey Heather" photographs
        // lighter than plain grey), so neutrals get a little more room. The
        // family check above still keeps grey apart from white and charcoal.
        const wantHsl=hsl(want);
        const neutralWant=wantHsl.s<0.18||wantHsl.l<0.12||wantHsl.l>0.92;
        if(!best||best.d>(neutralWant?80:60))continue;
        let url=stored.get(best.src);
        if(!url){
          const r=await fetch(best.src,{signal:AbortSignal.timeout(20000),cache:"no-store"});
          const type=(r.headers.get("content-type")??"image/jpeg").split(";")[0].trim();
          if(!r.ok||!/^image\/(jpeg|png|webp)$/.test(type))continue;
          const ext=type==="image/png"?"png":type==="image/webp"?"webp":"jpg";
          const name=createHash("sha1").update(best.src).digest("hex").slice(0,20);
          url=await storePhoto(admin,"photos/"+bp+"/c-"+name+"."+ext,await r.arrayBuffer(),type);
          stored.set(best.src,url);
        }
        photos[String(id)]=url;count++;matched++;
      }
    }catch{/* catalog photos unavailable; keep what we have */}
  }
  // Products Printify only illustrates get an empty set: shoppers then see
  // the regular real product photo, never a drawing.
  await writePhotoManifest(admin,{blueprintId:bp,providerId:pid,
    updatedAt:new Date().toISOString(),photos,art:"real-v1"});
  const sorted=[...flatScores].sort((a,b)=>a-b);
  const range=sorted.length?" · flatness "+sorted[0]+"–"+sorted[sorted.length-1]+
    " (median "+sorted[Math.floor(sorted.length/2)]+", limit "+FLAT_LIMIT+")":"";
  const stillMissing=ids.filter(id=>!photos[String(id)]).length;
  const parts=[matched?matched+" matched to real catalog photos by color":"",
    stillMissing&&drawingsOnly?stillMissing+" options have no real photo (main photo shown)":""].filter(Boolean);
  return {photos:count,...(rejectedSample&&!matched?{rejectedSample}:{}),
    ...(parts.length||range?{note:parts.join(" · ")+range+galleryReport}:{})};
}

/** True for flat illustrations: most neighbouring product pixels are
 * exactly equal. Real photos (studio or lifestyle) score far lower. */
/** Same color family: neutrals (black/white/grey) only match neutrals of a
 * similar lightness; colors must have nearly the same hue (green ≠ navy). */
function hsl(rgb:[number,number,number]){
  const [r,g,b]=rgb.map(x=>x/255);const max=Math.max(r,g,b),min=Math.min(r,g,b);
  const l=(max+min)/2,d=max-min;
  const s=d===0?0:d/(1-Math.abs(2*l-1));
  let h=0;
  if(d){h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360;}
  return {h,s,l};
}
function sameColorFamily(a:[number,number,number],b:[number,number,number]){
  const x=hsl(a),y=hsl(b);
  const neutral=(c:{s:number;l:number})=>c.s<0.18||c.l<0.12||c.l>0.92;
  if(neutral(x)||neutral(y))return neutral(x)&&neutral(y)&&Math.abs(x.l-y.l)<0.18;
  const dh=Math.min(Math.abs(x.h-y.h),360-Math.abs(x.h-y.h));
  return dh<=22&&Math.abs(x.l-y.l)<0.25;
}
/** Main garment color of a product photo: ignores the background, near-white
 * and skin tones, then takes the most common remaining color. */
async function garmentColor(body:ArrayBuffer):Promise<[number,number,number]|null>{
  const {data}=await sharp(Buffer.from(body)).resize(64,64,{fit:"fill"}).removeAlpha().raw()
    .toBuffer({resolveWithObject:true});
  const bg=[data[0],data[1],data[2]];
  const buckets=new Map<string,{n:number;r:number;g:number;b:number}>();
  for(let i=0;i<data.length;i+=3){
    const r=data[i],g=data[i+1],b=data[i+2];
    if(Math.abs(r-bg[0])+Math.abs(g-bg[1])+Math.abs(b-bg[2])<30)continue;
    if(r>235&&g>235&&b>235)continue;
    // skin: warm, r>g>b with moderate spread
    if(r>95&&g>40&&b>20&&r>g&&g>b&&r-b>15&&r-b<120&&Math.abs(r-g)>10&&r-g<70&&r<250)continue;
    const key=(r>>5)+","+(g>>5)+","+(b>>5);
    const e=buckets.get(key)??{n:0,r:0,g:0,b:0};
    e.n++;e.r+=r;e.g+=g;e.b+=b;buckets.set(key,e);
  }
  let top:{n:number;r:number;g:number;b:number}|null=null;
  for(const e of buckets.values())if(!top||e.n>top.n)top=e;
  if(!top||top.n<80)return null;
  return [top.r/top.n,top.g/top.n,top.b/top.n];
}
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
  // Almost nothing but background (a template outline, a blank or clear
  // item on white) is not a real photo either (owner, 12/18): same rule as
  // lib/real-photos.ts.
  const score=n>500?flat/n:1;
  flatScores.push(Math.round(score*100)/100);
  return n<=500||score>FLAT_LIMIT;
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
