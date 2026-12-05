import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig,printifyRequest } from "../../../../lib/printify";
import { UNPRICED_STYLES } from "../../../../lib/keepsake-unpriced-styles";
import { UNPRICED_SUPPLIER_CANDIDATES } from "../../../../lib/keepsake-unpriced-supplier-candidates";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
type V={id:number;cost?:number;price?:number;is_available?:boolean;
 placeholders?:Array<{position:string;width?:number;height?:number}>};
type VList=V[]|{variants?:V[]};
type Methods={data?:Array<{attributes?:{name?:string}}>};
type ShippingRow={attributes?:{shippingType?:string;variantId?:number;country?:{code?:string};
 shippingCost?:{firstItem?:{amount?:number;currency?:string}}}};
type ShippingRows={data?:ShippingRow[]};
function unpack(v:VList){return Array.isArray(v)?v:Array.isArray(v.variants)?v.variants:[];}
async function v2<T>(path:string):Promise<T>{
 const {token}=getPrintifyConfig();
 const response=await fetch("https://api.printify.com/v2"+path,{
  headers:{Authorization:"Bearer "+token,Accept:"application/json"},
  cache:"no-store",signal:AbortSignal.timeout(14000)
 });
 if(!response.ok)throw new Error("Shipping lookup HTTP "+response.status);
 return await response.json() as T;
}
export async function GET(request:Request){
 const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!owner||!url||!anon||!token)return NextResponse.json({error:"Owner access is not configured."},{status:401,headers});
 const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await auth.auth.getUser(token);
 if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
  return NextResponse.json({error:"Owner access required."},{status:403,headers});
 const offset=Number(new URL(request.url).searchParams.get("offset")??0);
 if(!Number.isSafeInteger(offset)||offset<0||offset>=UNPRICED_SUPPLIER_CANDIDATES.length||offset%2!==0)
  return NextResponse.json({error:"Invalid pricing review batch."},{status:400,headers});
 const results=[];
 for(const candidate of UNPRICED_SUPPLIER_CANDIDATES.slice(offset,offset+2)){
  const style=UNPRICED_STYLES.find(s=>s.title===candidate.title);
  if(!style)return NextResponse.json({error:"Supplier mapping no longer matches the catalog."},{status:409,headers});
  const base="/catalog/blueprints/"+candidate.blueprintId+"/print_providers/"+candidate.providerId;
  try{
   const [variantList,methods]=await Promise.all([
    printifyRequest<VList>(base+"/variants.json"),
    v2<Methods>(base+"/shipping.json"),
   ]);
   const catalog=new Map(unpack(variantList).map(v=>[v.id,v]));
   const methodNames=new Set((methods.data??[]).map(m=>m.attributes?.name));
   const supported=(["economy","standard"] as const).filter(m=>methodNames.has(m));
   const rateLists=await Promise.all(supported.map(m=>v2<ShippingRows>(base+"/shipping/"+m+".json")));
   const shipping=new Map<number,Map<string,number[]>>();
   supported.forEach((m,i)=>{
    for(const row of rateLists[i].data??[]){
     const a=row.attributes,money=a?.shippingCost?.firstItem;
     if(a?.shippingType!==m||a?.country?.code!=="US"||
        !Number.isSafeInteger(a.variantId)||!Number.isSafeInteger(money?.amount)||
        money?.currency!=="USD"||(money?.amount??-1)<0)continue;
     const methodMap=shipping.get(a.variantId as number)??new Map<string,number[]>();
     const costs=methodMap.get(m)??[];
     costs.push(money?.amount as number);methodMap.set(m,costs);
     shipping.set(a.variantId as number,methodMap);
    }
   });
   const details=style.variants.map(w=>{
    const v=catalog.get(w.id);
    const areaValid=!!v?.placeholders?.some(p=>p.position===w.position&&p.width===w.width&&p.height===w.height);
    const economy=shipping.get(w.id)?.get("economy");
    const standard=shipping.get(w.id)?.get("standard");
    const selected=economy?.length?{method:"economy" as const,rates:economy}:
      standard?.length?{method:"standard" as const,rates:standard}:null;
    // Catalogue variant cost/price is not accepted as VERIFIED production cost.
    // Printify shop-product `variants.cost` is verified separately only after
    // an intentionally created unpublished template exists.
    return {variantId:w.id,option:w.label,printAreaValid:areaValid,
      available:v?.is_available!==false,
      shippingMethod:selected?.method??null,
      shippingCents:selected?Math.max(...selected.rates):null,
      multipleUSRates:!!selected&&new Set(selected.rates).size>1,
      productionCostCents:null,retailPriceCents:null,
      pricingReady:false};
   });
   results.push({title:style.title,provider:candidate.providerName,blueprintId:candidate.blueprintId,
    providerId:candidate.providerId,variants:details,shippingReady:details.every(d=>d.printAreaValid&&d.shippingCents!==null),
    pricingReady:false,
    costStatus:"Production cost requires a verified supplier template or cost-bearing Printify response before pricing.",
   });
  }catch(error){
   results.push({title:style.title,provider:candidate.providerName,blueprintId:candidate.blueprintId,
    providerId:candidate.providerId,variants:[],shippingReady:false,pricingReady:false,
    costStatus:"Supplier shipping review failed: "+(error instanceof Error?error.message.slice(0,160):"Unknown error")});
  }
 }
 return NextResponse.json({readOnly:true,total:20,offset,processed:results.length,
  nextOffset:offset+results.length<20?offset+results.length:null,results,
  pricingMode:"item-plus-customer-paid-shipping",
  note:"US single-item catalog shipping only, not address-specific checkout rate. No approved retail or production costs inferred; no orders, checkout, templates, drafts or prices created."
 },{headers});
}
