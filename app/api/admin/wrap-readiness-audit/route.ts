import {NextResponse} from "next/server";
import {createHash,timingSafeEqual} from "node:crypto";
import {getPrintifyConfig} from "../../../../lib/printify";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const EXPECTED="04323fe23401ce919aaa092e5e02370f1491f9411ec74358aebe60273d1b2bd7";
type Provider={id?:number;title?:string;location?:{country?:string}};
type Placeholder={position?:string;width?:number;height?:number;decoration_method?:string};
type Variant={id:number;title?:string;is_available?:boolean;placeholders?:Placeholder[]};
type ShopVariant={id:number;cost?:number;is_enabled?:boolean;is_available?:boolean};
type RecordItem={id?:string;title?:string;visible?:boolean;blueprint_id?:number;print_provider_id?:number;variants?:ShopVariant[]};
type Records={data?:RecordItem[];last_page?:number};
type MethodList={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;country?:{code?:string};shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>} ;
const target=[
  {title:"Gift Wrap Papers",blueprintId:1100,providerId:215},
  {title:"Wrapping Papers",blueprintId:1367,providerId:1},
  {title:"Gift Wrapping Paper Rolls, 1pc",blueprintId:845,providerId:0},
] as const;
const prefix="NOVÉA INTERNAL OWNER NEXT DO NOT PRINT — ";
function auth(req:Request){
 const candidate=new URL(req.url).searchParams.get("proof")??"";
 const hash=createHash("sha256").update(candidate).digest("hex");
 return timingSafeEqual(Buffer.from(hash,"hex"),Buffer.from(EXPECTED,"hex"));
}
async function get<T>(path:string,token:string):Promise<T>{
 if(!/^\/v[12]\/((catalog\/)|(shops\/))/.test(path)||path.includes(".."))throw Error("Invalid supplier path");
 const r=await fetch("https://api.printify.com"+path,{headers:{Authorization:"Bearer "+token,Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(13000)});
 if(!r.ok)throw Error("Supplier lookup "+r.status);
 return r.json() as Promise<T>;
}
async function shopItems(shopId:string,token:string){
 const first=await get<Records>("/v1/shops/"+shopId+"/products.json?page=1&limit=50",token);
 const last=first.last_page??0;
 if(!Array.isArray(first.data)||last<1||last>25)throw Error("Supplier inventory listing unavailable");
 const out=[...first.data];
 for(let offset=2;offset<=last;offset+=4){
  const ps=Array.from({length:Math.min(4,last-offset+1)},(_,i)=>offset+i);
  const batch=await Promise.all(ps.map(p=>get<Records>("/v1/shops/"+shopId+"/products.json?page="+p+"&limit=50",token)));
  for(const r of batch){if(!Array.isArray(r.data))throw Error("Incomplete supplier inventory");out.push(...r.data);}
 }
 return out.filter(p=>p.visible===false&&p.title?.startsWith(prefix));
}
function price99(cost:number,shipping:number){
 for(let d=1;d<=200;d++){
  const total=d*100-1,fee=Math.ceil(total*.029)+30;
  if(total-cost-shipping-fee>=500)return {total,contribution:total-cost-shipping-fee};
 }return null;
}
async function audit(title:string,blueprintId:number,providerId:number,token:string,records:RecordItem[]){
 const base="/catalog/blueprints/"+blueprintId+"/print_providers/"+providerId;
 const [provider,raw,methods]=await Promise.all([
  get<Provider>("/v1/catalog/print_providers/"+providerId+".json",token),
  get<Variant[]|{variants?:Variant[]}>("/v1"+base+"/variants.json",token),
  get<MethodList>("/v2"+base+"/shipping.json",token)
 ]);
 const variants=Array.isArray(raw)?raw:raw.variants??[];
 const names=new Set((methods.data??[]).map(x=>x.attributes?.name));
 const rates=new Map<number,{method:string;amount:number}>();
 for(const method of ["economy","standard"]){
  if(!names.has(method))continue;
  const result=await get<Rates>("/v2"+base+"/shipping/"+method+".json",token);
  for(const row of result.data??[]){
   const a=row.attributes,c=a?.shippingCost?.firstItem;
   if(a?.shippingType!==method||a.country?.code!=="US"||
      c?.currency!=="USD"||!Number.isSafeInteger(a.variantId)||
      !Number.isSafeInteger(c.amount)||c.amount!<0)continue;
   const existing=rates.get(a.variantId!);
   if(!existing)rates.set(a.variantId!,{method,amount:c.amount!});
   else if(existing.method===method)existing.amount=Math.max(existing.amount,c.amount!);
  }
 }
 const exactTitle=prefix+title+" — "+blueprintId+"-"+providerId;
 const matching=records.filter(p=>p.title===exactTitle&&p.blueprint_id===blueprintId&&p.print_provider_id===providerId);
 const rows=variants.filter(v=>v.is_available!==false).slice(0,50).map(v=>{
  const all=matching.flatMap(p=>p.variants??[]).filter(item=>item.id===v.id&&Number.isSafeInteger(item.cost)&&item.cost!>0);
  const costCents=all.length===1?all[0].cost!:null;
  const rate=rates.get(v.id)??null;
  const sample=costCents!==null&&rate?price99(costCents,rate.amount):null;
  return {
   id:v.id,option:v.title??"",placeholders:v.placeholders??[],
   costCents,templateEnabled:all.length===1&&all[0].is_enabled===true,
   shippingMethod:rate?.method??null,usShippingCents:rate?.amount??null,
   recommendedTotalCents:sample?.total??null,contributionCents:sample?.contribution??null
  };
 });
 return {title,blueprintId,providerId,providerCountry:provider.location?.country??null,
  providerName:provider.title??"",hiddenTemplates:matching.length,
  count:rows.length,options:rows};
}
export async function GET(req:Request){
 if(!auth(req))return NextResponse.json({error:"Not found"},{status:404});
 try{
  const {token,shopId}=getPrintifyConfig();
  const records=await shopItems(shopId,token);
  const output=[];
  for(const p of target){
   let providers:number[]=[p.providerId];
   if(!p.providerId){
    const list=await get<Provider[]>("/v1/catalog/blueprints/"+p.blueprintId+"/print_providers.json",token);
    providers=list.filter(x=>Number.isSafeInteger(x.id)&&x.id!>0).map(x=>x.id!).slice(0,8);
   }
   for(const id of providers){
    try{output.push(await audit(p.title,p.blueprintId,id,token,records));}
    catch(err){output.push({title:p.title,blueprintId:p.blueprintId,providerId:id,error:err instanceof Error?err.message:"Supplier lookup unavailable"});}
   }
  }
  return NextResponse.json({readOnly:true,products:output},{headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex"}});
 }catch(err){return NextResponse.json({error:err instanceof Error?err.message:"Unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});}
}
