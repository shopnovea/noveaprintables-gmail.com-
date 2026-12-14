import "server-only";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";

/** Public, customer-safe option photos: Printify's own mockup of each exact
 * size/color/style, shown with NOVÉA's sample design. Only photos and their
 * public URLs live here; no supplier costs, IDs or tokens. */
export const OPTION_PHOTO_BUCKET="novea-option-photos";
const PRIVATE_BUCKET="novea-private-pricing";
const STATE_FILE="internal/option-photos/state.json";

export type PhotoManifest={
  blueprintId:number;providerId:number;updatedAt:string;
  /** variantId -> public photo URL */
  photos:Record<string,string>;
  /** Which sample art the photos show; only "blank" is shown to shoppers. */
  art?:string;
};
export type PhotoState={
  cursor:number;
  /** Temporary photo-only Printify products still to be removed. */
  pendingDelete:string[];
  /** blueprintId -> signature of the option set already photographed. */
  completed:Record<string,string>;
  failures:Record<string,number>;
  sampleImageId?:string;
  sampleImageFile?:string;
  /** On-demand jobs run one at a time; expires automatically. */
  lockUntil?:number;
  /** Customer on-product previews run one at a time. */
  previewLockUntil?:number;
};

export function serviceStorage():SupabaseClient|null{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key)return null;
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}

export async function ensurePhotoBucket(admin:SupabaseClient){
  const {data,error}=await admin.storage.getBucket(OPTION_PHOTO_BUCKET);
  if(!error&&data){
    if(!data.public)throw Error("Option photo bucket must be public.");
    return;
  }
  const {error:createError}=await admin.storage.createBucket(OPTION_PHOTO_BUCKET,{
    public:true,fileSizeLimit:6291456,
    allowedMimeTypes:["image/jpeg","image/png","image/webp","application/json"]
  });
  if(createError&&!/already exists|duplicate/i.test(createError.message))
    throw Error("Could not prepare option photo storage: "+createError.message.slice(0,160));
}

async function freshJson<T>(bucket:string,path:string):Promise<T|null>{
  // Fixed keys are overwritten; a unique authenticated URL avoids stale CDN reads.
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!service)return null;
  const key=path.split("/").map(encodeURIComponent).join("/");
  try{
    const r=await fetch(url.replace(/\/$/,"")+"/storage/v1/object/authenticated/"+
      bucket+"/"+key+"?photo_revision="+Date.now()+"-"+Math.random().toString(36).slice(2),{
      headers:{apikey:service,Authorization:"Bearer "+service,"Cache-Control":"no-cache"},
      cache:"no-store",signal:AbortSignal.timeout(12000)});
    if(!r.ok)return null;
    return await r.json() as T;
  }catch{return null;}
}
async function putJson(admin:SupabaseClient,bucket:string,path:string,data:unknown){
  const {error}=await admin.storage.from(bucket).upload(path,
    new Blob([JSON.stringify(data)],{type:"application/json"}),
    {upsert:true,cacheControl:"60",contentType:"application/json"});
  if(error)throw Error("Option photo storage unavailable: "+error.message.slice(0,160));
}

export async function readPhotoManifest(blueprintId:number):Promise<PhotoManifest|null>{
  if(!Number.isSafeInteger(blueprintId)||blueprintId<=0)return null;
  const m=await freshJson<PhotoManifest>(OPTION_PHOTO_BUCKET,"manifests/"+blueprintId+".json");
  if(!m||m.blueprintId!==blueprintId||!m.photos||typeof m.photos!=="object")return null;
  return m;
}
export async function writePhotoManifest(admin:SupabaseClient,m:PhotoManifest){
  await putJson(admin,OPTION_PHOTO_BUCKET,"manifests/"+m.blueprintId+".json",m);
}
export async function readPhotoState():Promise<PhotoState>{
  const s=await freshJson<PhotoState>(PRIVATE_BUCKET,STATE_FILE);
  return {cursor:Number.isSafeInteger(s?.cursor)?s!.cursor:0,
    pendingDelete:Array.isArray(s?.pendingDelete)?s!.pendingDelete.filter(x=>typeof x==="string"):[],
    completed:s?.completed&&typeof s.completed==="object"?s.completed:{},
    failures:s?.failures&&typeof s.failures==="object"?s.failures:{},
    ...(typeof s?.sampleImageId==="string"?{sampleImageId:s.sampleImageId}:{}),
    ...(typeof s?.sampleImageFile==="string"?{sampleImageFile:s.sampleImageFile}:{}),
    ...(Number.isSafeInteger(s?.lockUntil)?{lockUntil:s!.lockUntil}:{}),
    ...(Number.isSafeInteger(s?.previewLockUntil)?{previewLockUntil:s!.previewLockUntil}:{})};
}
export async function writePhotoState(admin:SupabaseClient,s:PhotoState){
  await putJson(admin,PRIVATE_BUCKET,STATE_FILE,s);
}
export async function storePhoto(admin:SupabaseClient,path:string,
  body:ArrayBuffer,contentType:string):Promise<string>{
  const {error}=await admin.storage.from(OPTION_PHOTO_BUCKET).upload(path,
    new Blob([body],{type:contentType}),
    {upsert:true,cacheControl:"604800",contentType});
  if(error)throw Error("Photo upload failed: "+error.message.slice(0,120));
  return admin.storage.from(OPTION_PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}
