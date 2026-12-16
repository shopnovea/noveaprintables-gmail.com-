import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPrintifyConfig, printifyRequest } from "../../../../lib/printify";
import { KEEPSAKE_CHECKOUT_CANDIDATES } from "../../../../lib/keepsake-checkout-candidates";
import { KEEPSAKE_PRODUCTS } from "../../../../lib/keepsake-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store" };
const TEMPLATE_PREFIX = "NOVÉA INTERNAL TEMPLATE — ";
type ShippingMethod = "economy" | "standard";

type ShopProduct = {
  title?: string; blueprint_id?: number; print_provider_id?: number;
  visible?: boolean; variants?: Array<{id:number;cost?:number}>;
};
type ShopPage = {data?:ShopProduct[];last_page?:number};
type MethodList = {
  data?:Array<{attributes?:{name?:string}}>;
};
type RateRow = {
  attributes?:{
    shippingType?:string; variantId?:number; country?:{code?:string};
    shippingCost?:{firstItem?:{amount?:number;currency?:string}};
  };
};
type Rates = {data?:RateRow[]};
type RateOption = {method:ShippingMethod;priceCents:number;otherUSRates:boolean};
type Audit = {
  name:string;id:number;method:ShippingMethod;shippingCents:number;
  productionCents:number;currentPriceCents:number;checkoutTotalCents:number;
  assumedPaymentFeeCents:number;contributionCents:number;
  breakEvenPriceCents:number;threeDollarPriceCents:number;fiveDollarPriceCents:number;
  needsFiveDollarReview:boolean;
};
function roundedPriceAtTarget(production:number,shipping:number,target:number,current:number){
  // 2.9% + $0.30 is a planning assumption, not necessarily the actual Stripe fee.
  // Shipping is charged to the customer at supplier cost. It cancels
  // against the supplier shipping charge, but Stripe still charges a fee on
  // the entire product+shipping payment.
  const floor=Math.max(current,Math.ceil((production+target+30+shipping*0.029)/0.971));
  let candidate=Math.max(99,Math.ceil((floor+1)/100)*100-1);
  while(candidate-production-(Math.round((candidate+shipping)*0.029)+30)<target)
    candidate+=100;
  return candidate;
}
async function getV2<T>(path:string):Promise<T>{
  const {token}=getPrintifyConfig();
  const response=await fetch("https://api.printify.com/v2"+path,{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    cache:"no-store",
    signal:AbortSignal.timeout(14000),
  });
  if(!response.ok)throw new Error("Printify V2 shipping lookup HTTP "+response.status);
  return await response.json() as T;
}

export async function GET(request:Request){
  const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!owner||!url||!anon||!service||!token)
    return NextResponse.json({error:"Owner pricing audit not configured."},{status:401,headers});
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await auth.auth.getUser(token);
  if(authError||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
    return NextResponse.json({error:"Owner access required."},{status:403,headers});

  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:mousePad,error:mouseError}=await db.from("products").select("seller_id")
    .eq("id",KEEPSAKE_PRODUCTS["mouse-pad"].productId).single();
  if(mouseError||!mousePad?.seller_id)
    return NextResponse.json({error:"Store owner could not be verified."},{status:503,headers});
  const titles=KEEPSAKE_CHECKOUT_CANDIDATES.map(p=>p.title);
  const {data:dbRows,error:dbError}=await db.from("products").select("title,status")
    .eq("seller_id",mousePad.seller_id).in("title",titles);
  if(dbError)return NextResponse.json({error:"Draft registration lookup failed."},{status:503,headers});
  const drafts=new Set((dbRows??[]).filter(p=>p.status==="draft").map(p=>p.title));

  let shop:ShopProduct[]=[];
  try{
    const {shopId}=getPrintifyConfig();
    for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
      const products=await printifyRequest<ShopPage>(
        "/shops/"+shopId+"/products.json?page="+page+"&limit=50"
      );
      if(!Array.isArray(products.data)||!Number.isSafeInteger(products.last_page))
        throw new Error("Invalid product page");
      shop.push(...products.data);
      if(page>=products.last_page!)break;
      if(page===MAX_PRINTIFY_PAGES)throw new Error("Shop product list incomplete");
    }
  }catch{
    return NextResponse.json({error:"Could not read existing Printify templates. No estimates calculated."},{status:502,headers});
  }

  // Use ONLY exact existing internal templates, never guess from other products.
  const costMap=new Map<string,Set<number>>();
  for(const product of shop){
    if(product.visible!==false||typeof product.title!=="string"||
       !product.title.startsWith(TEMPLATE_PREFIX)||
       !Number.isSafeInteger(product.blueprint_id)||
       !Number.isSafeInteger(product.print_provider_id)||
       !Array.isArray(product.variants))continue;
    for(const variant of product.variants){
      if(!Number.isSafeInteger(variant.id)||!Number.isSafeInteger(variant.cost)||
         (variant.cost??0)<=0)continue;
      const key=String(product.blueprint_id)+":"+String(product.print_provider_id)+":"+variant.id;
      const costs=costMap.get(key)??new Set<number>();
      costs.add(variant.cost as number);
      costMap.set(key,costs);
    }
  }

  type SupplierRates={methods:Map<number,Map<ShippingMethod,Set<number>>>;problem:string|null};
  const supplierRates=new Map<string,SupplierRates>();
  const pairs=new Map<string,{blueprint:number;provider:number}>();
  for(const c of KEEPSAKE_CHECKOUT_CANDIDATES){
    if(c.blueprintId!=null&&c.providerId!=null)
      pairs.set(c.blueprintId+":"+c.providerId,{blueprint:c.blueprintId,provider:c.providerId});
  }
  const entries=[...pairs.entries()];
  // Up to 3 suppliers at once, and at most two method-specific reads per supplier.
  for(let start=0;start<entries.length;start+=3){
    await Promise.all(entries.slice(start,start+3).map(async ([key,pair])=>{
      const found:SupplierRates={methods:new Map(),problem:null};
      try{
        const path="/catalog/blueprints/"+pair.blueprint+
          "/print_providers/"+pair.provider+"/shipping";
        const listing=await getV2<MethodList>(path+".json");
        if(!Array.isArray(listing.data))throw new Error("Invalid shipping method list");
        const names=new Set(listing.data.map(x=>x.attributes?.name));
        const supported=(["economy","standard"] as const).filter(m=>names.has(m));
        if(!supported.length)throw new Error("Neither economy nor standard shipping is listed");
        const response=await Promise.all(supported.map(m=>getV2<Rates>(path+"/"+m+".json")));
        supported.forEach((method,index)=>{
          const rows=response[index].data;
          if(!Array.isArray(rows))throw new Error("Invalid method-specific US rates");
          for(const row of rows){
            const a=row.attributes;
            const money=a?.shippingCost?.firstItem;
            if(a?.shippingType!==method||a.country?.code!=="US"||
               !Number.isSafeInteger(a.variantId)||!Number.isSafeInteger(money?.amount)||
               (money?.amount??-1)<0||money?.currency!=="USD")continue;
            const byMethod=found.methods.get(a.variantId as number)??new Map();
            const values=byMethod.get(method)??new Set<number>();
            values.add(money?.amount as number);
            byMethod.set(method,values);
            found.methods.set(a.variantId as number,byMethod);
          }
        });
      }catch(error){
        found.problem=error instanceof Error ? error.message.slice(0,140) : "Lookup unavailable";
      }
      supplierRates.set(key,found);
    }));
  }

  const products=KEEPSAKE_CHECKOUT_CANDIDATES.map(c=>{
    const pairKey=c.blueprintId+":"+c.providerId;
    const rates=supplierRates.get(pairKey);
    const priceReview:Audit[]=[];
    const minMargin:number[]=[];
    const unverified:string[]=[];
    let economyCount=0,standardCount=0;
    let varyingUSRates=0;
    let minProductionCents:number|null=null;
    let maxProductionCents:number|null=null;
    for(const v of c.variants){
      const key=pairKey+":"+v.variantId;
      const costSet=costMap.get(key);
      const choices=rates?.methods.get(v.variantId);
      const economy=choices?.get("economy");
      const standard=choices?.get("standard");
      let selected:RateOption|null=null;
      if(economy?.size){
        selected={method:"economy",priceCents:Math.max(...economy),otherUSRates:economy.size>1};
        economyCount++;
      }else if(standard?.size){
        selected={method:"standard",priceCents:Math.max(...standard),otherUSRates:standard.size>1};
        standardCount++;
      }
      if(!selected||costSet?.size!==1||!drafts.has(c.title)){
        unverified.push(v.option+" (#"+v.variantId+")");
        continue;
      }
      if(selected.otherUSRates)varyingUSRates++;
      const production=[...costSet][0];
      minProductionCents=minProductionCents===null?production:Math.min(minProductionCents,production);
      maxProductionCents=maxProductionCents===null?production:Math.max(maxProductionCents,production);
      // Customer pays product + the selected supplier first-item shipping rate.
      // That collected shipping amount is paid through to Printify.
      const customerTotal=v.priceCents+selected.priceCents;
      const fee=Math.round(customerTotal*0.029)+30;
      const margin=customerTotal-production-selected.priceCents-fee;
      minMargin.push(margin);
      if(margin<500){
        priceReview.push({
          name:v.option,id:v.variantId,method:selected.method,
          shippingCents:selected.priceCents,productionCents:production,
          currentPriceCents:v.priceCents,checkoutTotalCents:customerTotal,
          assumedPaymentFeeCents:fee,contributionCents:margin,
          breakEvenPriceCents:roundedPriceAtTarget(production,selected.priceCents,0,v.priceCents),
          threeDollarPriceCents:roundedPriceAtTarget(production,selected.priceCents,300,v.priceCents),
          fiveDollarPriceCents:roundedPriceAtTarget(production,selected.priceCents,500,v.priceCents),
          needsFiveDollarReview:true,
        });
      }
    }
    return{
      title:c.title,variants:c.variants.length,quoted:minMargin.length,
      economyCount,standardCount,varyingUSRates,
      belowFiveDollarCount:priceReview.length,
      worstMarginCents:minMargin.length?Math.min(...minMargin):null,
      bestMarginCents:minMargin.length?Math.max(...minMargin):null,
      productionCostRangeCents:minProductionCents===null?null:[minProductionCents,maxProductionCents],
      warnings:[...(rates?.problem?[rates.problem]:[]),...(unverified.length?[
        "No verified standard/economy quote or unique unit cost for "+unverified.length+" variants"
      ]:[])],
      priceReview,
      checkoutReady:false,
    };
  });
  return NextResponse.json({
    readOnly:true,complete:products.every(p=>p.quoted===p.variants),
    inspectedTemplates:shop.filter(p=>p.title?.startsWith(TEMPLATE_PREFIX)).length,
    pricingMode:"customer-paid-shipping",
    reviewedVariants:products.reduce((n,p)=>n+p.quoted,0),
    adjustmentsSuggested:products.reduce((n,p)=>n+p.priceReview.length,0),
    products,
    shippingPolicy:"CUSTOMER-PAID SHIPPING — charged separately at checkout; catalog rates are not final address-specific quotes. Draft merchandise checkout remains blocked.",
    explanation:"For ONE US item, customer pays product price plus maximum listed Economy first-item shipping (or Standard if Economy is unavailable). Shipping collected is assumed equal to supplier shipping payable. Contribution = product retail - manufacturing - illustrative 2.9% + $0.30 fee on product-plus-shipping. Estimates exclude surcharges, sales tax, refunds, extra payment fees, address-specific changes and actual combined/multi-item shipping. All figures require verification before opening checkout.",
    note:"This is a read-only pricing review. No prices, products, charges, Stripe payment sessions, orders, production or checkout settings were modified. Existing free-shipping mouse pad is unchanged."
  },{headers});
}
