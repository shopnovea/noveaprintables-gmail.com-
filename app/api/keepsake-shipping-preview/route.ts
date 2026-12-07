import { NextResponse } from "next/server";
import { roundMerchTotalTo99 } from "../../../lib/merch-pricing";
import { getPrintifyConfig } from "../../../lib/printify";
import { KEEPSAKE_CHECKOUT_CANDIDATES } from "../../../lib/keepsake-checkout-candidates";
import { KEEPSAKE_PROPOSED_RETAIL } from "../../../lib/keepsake-proposed-retail";
import { UNPRICED_SUPPLIER_CANDIDATES } from "../../../lib/keepsake-unpriced-supplier-candidates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
type Method = "economy" | "standard";
type MethodResponse = {data?:Array<{attributes?:{name?:string}}>};
type RateResponse = {data?:Array<{attributes?:{
  shippingType?:string; country?:{code?:string}; variantId?:number;
  shippingCost?:{firstItem?:{amount?:number;currency?:string}};
  handlingTime?:{from?:number;to?:number};
}}>};

/**
 * READ-ONLY planning preview for a single US merchandise item.
 * This endpoint cannot collect a payment or place an order.
 * Final shipping must be confirmed for the destination at checkout.
 */
export async function GET(request:Request) {
  try {
    const url=new URL(request.url);
    const rawId=url.searchParams.get("variantId");
    const name=url.searchParams.get("productName");
    if(!rawId||!/^[1-9][0-9]{0,8}$/.test(rawId)||!name||name.length>150)
      return NextResponse.json({error:"Select a valid product option."},{status:400,headers});
    const id=Number(rawId);
    const existing=KEEPSAKE_CHECKOUT_CANDIDATES.flatMap(c=>
      c.title===name?c.variants.filter(v=>v.variantId===id).map(v=>({
        title:c.title,blueprintId:c.blueprintId,providerId:c.providerId,
        variantId:v.variantId,option:v.option,priceCents:v.priceCents
      })):[]
    );
    // Owner-approved item prices can be previewed even though checkout is still
    // closed. Price, variant and supplier mapping must agree exactly.
    const newlyPriced=KEEPSAKE_PROPOSED_RETAIL.filter(p=>
      p.title===name && p.status==="approved-retail"
    ).flatMap(p=>{
      const supplier=UNPRICED_SUPPLIER_CANDIDATES.find(c=>c.title===p.title);
      if(!supplier)return [];
      return p.variants.filter(v=>v.variantId===id).map(v=>({
        title:p.title,blueprintId:supplier.blueprintId,providerId:supplier.providerId,
        variantId:v.variantId,option:v.option,priceCents:v.suggestedRetailCents
      }));
    });
    const matches=[...existing,...newlyPriced];
    if(matches.length!==1)
      return NextResponse.json({error:"Shipping preview is not ready for this product option."},{status:404,headers});
    const selected=matches[0];
    if(!Number.isSafeInteger(selected.blueprintId)||
       !Number.isSafeInteger(selected.providerId)||
       !Number.isSafeInteger(selected.priceCents)||selected.priceCents<=0)
      return NextResponse.json({error:"Product pricing cannot be verified."},{status:409,headers});
    const {token}=getPrintifyConfig();
    const base="https://api.printify.com/v2/catalog/blueprints/"+
      selected.blueprintId+"/print_providers/"+selected.providerId+"/shipping";
    async function get<T>(path:string):Promise<T>{
      const response=await fetch(base+path,{
        headers:{Authorization:"Bearer "+token,Accept:"application/json"},
        cache:"no-store",signal:AbortSignal.timeout(12000)
      });
      if(!response.ok)throw new Error("Supplier shipping could not be verified.");
      return response.json() as Promise<T>;
    }
    const list=await get<MethodResponse>(".json");
    if(!Array.isArray(list.data))throw new Error("Invalid supplier methods.");
    const methods=new Set(list.data.map(x=>x.attributes?.name));
    // Prefer economy; use standard ONLY when economy is not offered or no
    // valid US economy quote exists for this exact variant.
    const available=(["economy","standard"] as const).filter(x=>methods.has(x));
    if(!available.length)throw new Error("No suitable US shipping method.");
    let quote: {method:Method;amount:number;handling: {from:number;to:number}|null;multipleRates:boolean}|null=null;
    for(const method of available){
      const data=await get<RateResponse>("/"+method+".json");
      if(!Array.isArray(data.data))throw new Error("Supplier rates unavailable.");
      const valid=data.data.filter(row=>{
        const a=row.attributes;
        const money=a?.shippingCost?.firstItem;
        return a?.shippingType===method && a.variantId===id &&
          a.country?.code==="US" && money?.currency==="USD" &&
          Number.isSafeInteger(money?.amount) && (money?.amount??-1)>=0 &&
          (money?.amount??0)<=100000;
      });
      if(!valid.length)continue;
      // When a supplier lists multiple US rate groups, use the highest for
      // a cautious preview, rather than treating a low rate as guaranteed.
      const amounts=valid.map(row=>row.attributes!.shippingCost!.firstItem!.amount as number);
      const highest=Math.max(...amounts);
      const compatible=valid.filter(row=>row.attributes!.shippingCost!.firstItem!.amount===highest);
      const handling=compatible[0].attributes?.handlingTime;
      quote={
        method,amount:highest,multipleRates:new Set(amounts).size>1,
        handling:Number.isSafeInteger(handling?.from)&&Number.isSafeInteger(handling?.to)&&
          (handling?.from??-1)>=0&&(handling?.to??-1)>=(handling?.from??0)?
          {from:handling!.from as number,to:handling!.to as number}:null,
      };
      break;
    }
    if(!quote)throw new Error("No US rate is available for this option.");
    return NextResponse.json({
      productName:selected.title,variantId:id,variantOption:selected.option,
      itemPriceCents:roundMerchTotalTo99(selected.priceCents,quote.amount),
      estimatedShippingCents:0,
      estimatedTotalCents:roundMerchTotalTo99(selected.priceCents,quote.amount),
      includedBasicUSShipping:true,
      includedSupplierShippingCents:quote.amount,
      shippingMethod:quote.method,
      country:"US",currency:"USD",quantity:1,
      supplierMultipleUSRates:quote.multipleRates,
      handlingDays:quote.handling,estimateOnly:true,checkoutEnabled:false,
      disclaimer:"Basic US delivery is included in the displayed price. Faster delivery may be offered at a verified additional cost in secure checkout. One US item only; availability and final price are rechecked before payment.",
    },{headers});
  }catch{
    return NextResponse.json({
      error:"US shipping preview is temporarily unavailable. No product can be purchased here yet."
    },{status:503,headers});
  }
}
