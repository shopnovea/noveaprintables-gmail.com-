import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getPrintifyConfig} from "../../../../lib/printify";
import {buildNovExpansion288,buildNovReplacementReserves} from "../../../../lib/nov-build-288";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
const json=(body:object,status=200)=>NextResponse.json(body,{status,headers});
type Provider={id?:number;title?:string;country?:string;
  location?:{country?:string}};
async function owner(request:Request):Promise<boolean>{
  const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const access=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!key||!url||!email||!access)return false;
  const supabase=createClient(url,key,{auth:{
    persistSession:false,autoRefreshToken:false
  }});
  const {data:{user},error}=await supabase.auth.getUser(access);
  return !error&&!!user?.email_confirmed_at&&
    user.email?.trim().toLowerCase()===email;
}
async function fromPrintify<T>(path:string):Promise<T>{
  if(!/^\/catalog\/(blueprints\.json|print_providers\.json|blueprints\/[0-9]+\/print_providers\.json|print_providers\/[0-9]+\.json)$/.test(path))
    throw Error("Invalid read-only Printify catalog query");
  const {token}=getPrintifyConfig();
  const result=await fetch("https://api.printify.com/v1"+path,{
    method:"GET",cache:"no-store",headers:{Authorization:"Bearer "+token,
    Accept:"application/json"},signal:AbortSignal.timeout(18000)});
  if(!result.ok)throw Error("Supplier catalog lookup status "+result.status);
  return result.json() as Promise<T>;
}
/** Research only. Exactly zero price approval, supplier product creation,
 * public store publication, Stripe sessions, or Printify orders. */
export async function GET(request:Request){
  if(!(await owner(request)))return json({error:"NOVÉA owner sign-in required."},403);
  try{
    const found=await fromPrintify<Array<{
      id?:number;title?:string;brand?:string;images?:unknown
    }>|{data?:Array<{
      id?:number;title?:string;brand?:string;images?:unknown
    }>}>("/catalog/blueprints.json");
    const data=Array.isArray(found)?found:found.data;
    if(!Array.isArray(data))return json({error:"Printify catalog changed format."},502);
    // A separate, owner-only reserve pool provides genuinely NEW candidate
    // blueprints outside the original 288. No supplier approval is implied.
    if(new URL(request.url).searchParams.get("reserves")==="1"){
      const reserves=buildNovReplacementReserves(data);
      return json({...reserves,readOnly:true,customerProductsPublished:0,
        supplierAndCostStatus:"NOT_VERIFIED",
        note:"Reserve candidates only. Audit each U.S. provider before replacing held candidates; no checkout or manufacturing."});
    }
    const batch=buildNovExpansion288(data);
    return json({...batch,customerProductsPublished:0,
      supplierAndCostStatus:"NOT_VERIFIED",
      auditRequirements:[
        "fixed US print provider and exact variant",
        "original supplier photos and supported artwork print area",
        "actual production cost from the connected Printify shop",
        "included basic US shipping and >=$5 modeled contribution",
        "owner retail approval, active product registration and checkout"
      ]});
  }catch(e){
    return json({error:e instanceof Error?e.message:
      "Printify discovery temporarily unavailable."},503);
  }
}
export async function POST(request:Request){
  if(!(await owner(request)))return json({error:"NOVÉA owner sign-in required."},403);
  const input=await request.json().catch(()=>null) as {ids?:unknown;deep?:unknown;international?:unknown}|null;
  const ids=input?.ids;
  if(!Array.isArray(ids)||ids.length<1||ids.length>5||
     ids.some(x=>!Number.isSafeInteger(x)||x<1||x>1000000)||
     new Set(ids).size!==ids.length)
    return json({error:"Review between 1 and 5 exact catalog blueprint IDs."},400);
  // A deeper pass may need eight extra provider lookups per blueprint.
  // Limit it to two blueprints per request to preserve Printify catalog headroom.
  const deep=input?.deep===true;
  const international=input?.international===true;
  if(deep&&ids.length>2)
    return json({error:"Deep supplier review accepts at most two blueprint IDs."},400);
  try{
    const global=await fromPrintify<Provider[]|{data?:Provider[]}>(
      "/catalog/print_providers.json");
    const providers=Array.isArray(global)?global:global.data;
    if(!Array.isArray(providers))return json({error:"Provider metadata unavailable."},503);
    const fullById=new Map(providers.filter(p=>Number.isSafeInteger(p.id))
      .map(p=>[p.id!,p]));
    const reviewed=[] as Array<{
      blueprintId:number;status:string;usProviderId:number|null;candidates?:number[];
      usProviderName:string|null;reason:string
    }>;
    // Sequential blueprint review avoids a burst across the 100/minute
    // account-wide Printify catalog API limit. Browser also paces batches.
    for(const id of ids as number[]){
      try{
        const associated=await fromPrintify<Provider[]|{data?:Provider[]}>(
          "/catalog/blueprints/"+id+"/print_providers.json");
        const rows=Array.isArray(associated)?associated:associated.data;
        if(!Array.isArray(rows)||rows.length===0){
          reviewed.push({blueprintId:id,status:"HOLD_NO_PROVIDER",
            usProviderId:null,usProviderName:null,
            reason:"No active supplier was returned."});continue;
        }
        let fixed:Provider|null=null;
        for(const item of rows){
          const info=fullById.get(item.id??-1)??item;
          const country=info.location?.country??info.country??item.location?.country??item.country;
          if(country==="US"){fixed={...info,...item,id:item.id};break;}
        }
        // Original pass verifies up to two unknown provider locations; deep pass checks up to eight.
        // Do not infer that a supplier is US-based from its brand name.
        if(!fixed){
          const unknown=rows.filter(p=>{
            const d=fullById.get(p.id??-1)??p;
            return !(d.location?.country||d.country||p.location?.country||p.country);
          }).slice(0,deep?8:2);
          for(const row of unknown){
            if(!row.id)continue;
            const checked=await fromPrintify<Provider>(
              "/catalog/print_providers/"+row.id+".json");
            if((checked.location?.country??checked.country)==="US"){
              fixed=checked;break;
            }
          }
        }
        if(!fixed&&international){
          const candidate=rows.find(p=>Number.isSafeInteger(p.id)&&p.id!>0);
          if(candidate)fixed={...(fullById.get(candidate.id!)??candidate),...candidate};
        }
        // Every provider for this product, U.S. first, so the owner tool can
        // try the next one when the first doesn't ship to the U.S.
        const candidates=international?[...new Set([fixed?.id,...rows.map(p=>p.id)])]
          .filter((x):x is number=>Number.isSafeInteger(x)&&(x as number)>0).slice(0,6):undefined;
        reviewed.push({blueprintId:id,...(candidates?{candidates}:{}),
          status:fixed?(international?"PROVIDER_IDENTIFIED":"US_PROVIDER_IDENTIFIED"):"HOLD_US_PROVIDER_UNVERIFIED",
          usProviderId:fixed?.id??null,
          usProviderName:fixed?.title??null,
          reason:fixed?(international?"Supplier identified; exact USD costs and U.S. delivery must be verified.":"U.S.-address provider identified. Exact print area, U.S. shipping and manufacturing cost still require approval."):
          deep?"Deeper supplier search checked up to eight provider locations without finding a confirmed U.S. address; further options or a replacement are required.":
          "No U.S.-address provider verified in this pass; research other providers before rejecting the style."});
      }catch{
        reviewed.push({blueprintId:id,status:"HOLD_SUPPLIER_LOOKUP_FAILED",
          usProviderId:null,usProviderName:null,
          reason:"Supplier lookup incomplete; no product may be listed."});
      }
    }
    return json({readOnly:true,reviewed,retailApproved:0,ordersCreated:0,
      paymentsCreated:0,publicProductsPublished:0});
  }catch(e){
    return json({error:e instanceof Error?e.message:
      "Supplier verification temporarily unavailable."},503);
  }
}
