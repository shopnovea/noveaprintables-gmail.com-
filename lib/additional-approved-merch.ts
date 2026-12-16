import "server-only";
import {MAX_PRINTIFY_PAGES} from "./printify-page-limit";

import { KEEPSAKE_CHECKOUT_CANDIDATES } from "./keepsake-checkout-candidates";
import { getPrintifyConfig, printifyRequest } from "./printify";
import type { ApprovedMerchSku } from "./keepsake-approved-merch";

/**
 * These eleven styles and their EXACT configured retail prices were approved by
 * the store owner on December 5, 2026, following a read-only audit of 430/430
 * variants. Shipping is charged separately. Approval is never permission to
 * bypass fresh supplier pricing, store registration or manual fulfillment.
 * The two unmatched styles remain deliberately excluded.
 */
export const ADDITIONAL_APPROVED_TITLES = [
  "Soapstone Car Coaster",
  "Rectangle Photo Keyring",
  "Magnets",
  "Puzzle (110, 252, 520, 1014-piece)",
  "Kiss-Cut Stickers",
  "Cotton Canvas Tote",
  "Cotton Canvas Tote Bag",
  "Classic Crew Neck",
  "Premium Crew Neck",
  "Premium V-Neck",
  "Classic Women's V-Neck",
] as const;

const approvedTitles = new Set<string>(ADDITIONAL_APPROVED_TITLES);

export function additionalApprovedStyles() {
  return KEEPSAKE_CHECKOUT_CANDIDATES.filter(c =>
    approvedTitles.has(c.title) &&
    Number.isSafeInteger(c.blueprintId) && Number.isSafeInteger(c.providerId)
  );
}
export type AdditionalVariant = {
  title: string; category: string; blueprintId: number; providerId: number;
  variantId: number; option: string; priceCents: number;
  printWidth: number; printHeight: number; printPosition: string;
};
export function additionalApprovedVariants(): AdditionalVariant[] {
  return additionalApprovedStyles().flatMap(c => c.variants.map(v => ({
    title: c.title, category: c.category,
    blueprintId: c.blueprintId as number, providerId: c.providerId as number,
    variantId: v.variantId, option: v.option, priceCents: v.priceCents,
    printWidth: v.printWidth, printHeight: v.printHeight,
    printPosition: v.printPosition,
  }))).filter(v =>
    Number.isSafeInteger(v.priceCents) && v.priceCents >= 100 &&
    Number.isSafeInteger(v.variantId) && v.variantId > 0 &&
    v.printWidth >= 100 && v.printHeight >= 100 &&
    /^[a-z_]+$/.test(v.printPosition)
  );
}
export function additionalApprovedVariant(id: number): AdditionalVariant | null {
  const items = additionalApprovedVariants().filter(v => v.variantId === id);
  return items.length === 1 ? items[0] : null;
}
export function additionalMinimumPrice(title: string): number | null {
  const prices = additionalApprovedVariants().filter(v => v.title === title)
    .map(v => v.priceCents);
  return prices.length ? Math.min(...prices) : null;
}

type SupplierVariant = {
  id: number; is_available?: boolean;
  placeholders?: { position?: string; width?: number; height?: number }[];
};
type SupplierVariants = SupplierVariant[] | { variants?: SupplierVariant[] };
type ShopProduct = {
  title?: string; id?: string; visible?: boolean;
  blueprint_id?: number; print_provider_id?: number;
  variants?: { id:number; cost?:number; is_enabled?:boolean; is_available?:boolean }[];
};
type ShopPage = { data?:ShopProduct[]; last_page?:number };
type ShippingMethods = { data?:{attributes?:{name?:string}}[] };
type ShippingRates = { data?:{attributes?:{
  variantId?:number; shippingType?:string; country?:{code?:string};
  shippingCost?:{firstItem?:{amount?:number;currency?:string}};
}}[] };
type Method = "economy" | "standard";
async function getV2<T>(path:string,token:string):Promise<T> {
  const response=await fetch("https://api.printify.com/v2"+path,{
    headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    cache:"no-store",signal:AbortSignal.timeout(14000)
  });
  if(!response.ok)throw new Error("Current supplier shipping is unavailable.");
  return response.json() as Promise<T>;
}
async function currentSupplierCost(variant: AdditionalVariant,shopId:string):Promise<number> {
  // Large suppliers can create more than 100 options: templates are split
  // into '[Part N of M]' batches. Every relevant record must stay hidden.
  const prefix="NOVÉA INTERNAL TEMPLATE — "+variant.title;
  const costs=new Set<number>();
  let matched=0;
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
    const result=await printifyRequest<ShopPage>(
      "/shops/"+shopId+"/products.json?page="+page+"&limit=50"
    );
    if(!Array.isArray(result.data)||!Number.isSafeInteger(result.last_page) ||
       (result.last_page??0)<1)throw new Error("Supplier templates cannot be checked.");
    for(const product of result.data) {
      if(product.title!==prefix && !product.title?.startsWith(prefix+" [Part "))continue;
      if(!product.id || product.visible!==false ||
         product.blueprint_id!==variant.blueprintId ||
         product.print_provider_id!==variant.providerId ||
         !Array.isArray(product.variants))
        throw new Error("Supplier template requires review.");
      matched++;
      for(const item of product.variants.filter(v=>v.id===variant.variantId)) {
        // A style may have several hidden templates, with a variant enabled
        // in only one. Disabled/invalid entries are not sellable evidence:
        // ignore them, and require exactly one consistent cost from at
        // least one currently enabled and available matching variant.
        if(item.is_enabled!==true || item.is_available===false ||
           !Number.isSafeInteger(item.cost) || (item.cost??0)<=0)
          continue;
        costs.add(item.cost!);
      }
    }
    if(page>=result.last_page!)break;
    if(page===MAX_PRINTIFY_PAGES)throw new Error("Supplier template page limit reached.");
  }
  if(matched===0 || costs.size!==1)
    throw new Error("Supplier production cost is missing or inconsistent.");
  return [...costs][0];
}

/**
 * This is called ONLY by the public per-variant availability route and at
 * checkout. It is a READ-ONLY, current Printify cost/print-area/US shipping
 * check. Never authorize Stripe on static catalog prices alone.
 */
export async function verifyAdditionalSupplierSku(
  variant: AdditionalVariant,
): Promise<ApprovedMerchSku> {
  if(!additionalApprovedVariant(variant.variantId) ||
     additionalApprovedVariant(variant.variantId)?.title!==variant.title)
    throw new Error("Variant is not approved.");
  const {token,shopId}=getPrintifyConfig();
  const base="/catalog/blueprints/"+variant.blueprintId+
    "/print_providers/"+variant.providerId;
  const [offer,methodList,productionCost]=await Promise.all([
    printifyRequest<SupplierVariants>(base+"/variants.json"),
    getV2<ShippingMethods>(base+"/shipping.json",token),
    currentSupplierCost(variant,shopId)
  ]);
  const offers=Array.isArray(offer)?offer:Array.isArray(offer.variants)?offer.variants:[];
  const found=offers.filter(v=>v.id===variant.variantId);
  if(found.length!==1 || found[0].is_available===false ||
     !found[0].placeholders?.some(p=>p.position===variant.printPosition &&
       p.width===variant.printWidth&&p.height===variant.printHeight))
    throw new Error("Supplier variant or print dimensions have changed.");
  const names=new Set((methodList.data??[]).map(x=>x.attributes?.name));
  let quote:{method:Method;amount:number}|null=null;
  for(const method of (["economy","standard"] as const)) {
    if(!names.has(method))continue;
    const rates=await getV2<ShippingRates>(base+"/shipping/"+method+".json",token);
    const amounts=(rates.data??[]).map(row=>row.attributes).filter(a=>
      a?.shippingType===method&&a.variantId===variant.variantId&&
      a.country?.code==="US"&&a.shippingCost?.firstItem?.currency==="USD"
    ).map(a=>a!.shippingCost!.firstItem!.amount).filter((v):v is number=>
      Number.isSafeInteger(v)&&v!==undefined&&v>=0&&v<=10000);
    if(amounts.length){quote={method,amount:Math.max(...amounts)};break;}
  }
  if(!quote)throw new Error("No verified US supplier shipping option.");
  const fee=Math.ceil((variant.priceCents+quote.amount)*0.029)+30;
  const contribution=variant.priceCents-productionCost-fee;
  if(contribution<500)throw new Error("Current supplier cost exceeds the approved retail margin.");
  return {
    title:variant.title,variantId:variant.variantId,option:variant.option,
    blueprintId:variant.blueprintId,providerId:variant.providerId,
    providerName:"Verified Printify provider",printPosition:variant.printPosition,
    printWidth:variant.printWidth,printHeight:variant.printHeight,
    itemPriceCents:variant.priceCents,productionCostCents:productionCost,
    shippingMethod:quote.method,estimatedShippingCents:quote.amount,
    modeledContributionCents:contribution,
  };
}

/**
 * After a signature-verified Stripe event, reconstruct the approved SKU
 * using ONLY server-written Stripe session/payment metadata and the static
 * exact variant/retail-price allowlist. Do not re-quote after a payment.
 */
export function paidAdditionalSku(
  variantId: number,
  metadata: Record<string,string> | null | undefined,
): ApprovedMerchSku | null {
  const variant=additionalApprovedVariant(variantId);
  if(!variant||!metadata)return null;
  const cost=Number(metadata.supplier_cost_cents);
  const shipping=Number(metadata.shipping_cents);
  const method=metadata.shipping_method;
  if(metadata.merch_title!==variant.title ||
     metadata.blueprint_id!==String(variant.blueprintId) ||
     metadata.provider_id!==String(variant.providerId) ||
     metadata.price_cents!==String(variant.priceCents) ||
     !Number.isSafeInteger(cost) || cost<=0 ||
     !Number.isSafeInteger(shipping)||shipping<0||shipping>10000||
     (method!=="economy"&&method!=="standard"))
    return null;
  const contribution=variant.priceCents-cost-
    (Math.ceil((variant.priceCents+shipping)*0.029)+30);
  if(contribution<500)return null;
  return {
    title:variant.title,variantId,option:variant.option,
    blueprintId:variant.blueprintId,providerId:variant.providerId,
    providerName:"Verified Printify provider",
    printPosition:variant.printPosition,printWidth:variant.printWidth,
    printHeight:variant.printHeight,
    itemPriceCents:variant.priceCents,productionCostCents:cost,
    shippingMethod:method,estimatedShippingCents:shipping,
    modeledContributionCents:contribution,
  };
}
