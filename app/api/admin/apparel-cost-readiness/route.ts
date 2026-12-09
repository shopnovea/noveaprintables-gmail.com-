import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {SELECTED_NEW_ARRIVALS} from "../../../../lib/selected-new-arrivals";
import {getPrintifyConfig} from "../../../../lib/printify";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};

/**
 * OWNER-ONLY, READ-ONLY report. It CANNOT create hidden templates, upload
 * artwork, alter Printify listings, enable Stripe checkout, or send orders.
 * Only an already-created shop product for the EXACT blueprint, named US
 * supplier, variant, and front-only print layout may supply a manufacturing
 * cost. "Starting at" catalog prices are never treated as actual costs.
 *
 * These exact candidates came from the live fixed-US-provider supplier audit.
 * All properties are independently checked again on each report request.
 */
const candidates=[
  {providerId:29,variantId:61430},
  {providerId:39,variantId:116728},
  {providerId:217,variantId:137373},
  {providerId:29,variantId:149268},
  {providerId:74,variantId:164633},
  {providerId:217,variantId:116116},
  {providerId:39,variantId:120770},
  {providerId:217,variantId:87628},
  {providerId:39,variantId:71720},
  {providerId:39,variantId:72090},
  {providerId:39,variantId:70800},
  {providerId:39,variantId:71425},
  {providerId:217,variantId:113755},
  {providerId:39,variantId:114220},
  {providerId:39,variantId:113027},
] as const;
const rows=SELECTED_NEW_ARRIVALS.filter(x=>x.category==="Baby & Kids");
const REQUEST_LIMIT=3;

type Product={
  id?:string;visible?:boolean;blueprint_id?:number;print_provider_id?:number;
  variants?:Array<{id?:number;cost?:number;is_enabled?:boolean;is_available?:boolean}>;
  print_areas?:Array<{variant_ids?:number[];placeholders?:Array<{position?:string;
    decoration_method?:string;images?:Array<{id?:string}>}>}>;
};
type Page={data?:Product[];last_page?:number};
type Provider={id?:number;title?:string;country?:string;location?:{country?:string}};
type Variant={id?:number;title?:string;is_available?:boolean;
  placeholders?:Array<{position?:string;decoration_method?:string;
    width?:number;height?:number}>};
type Variants=Variant[]|{variants?:Variant[]};
type Methods={data?:Array<{attributes?:{name?:string}}>} ;
type Rates={data?:Array<{attributes?:{shippingType?:string;variantId?:number;
  country?:{code?:string};shippingCost?:{firstItem?:{amount?:number;currency?:string}}}}>} ;

async function authorize(req:Request){
  const bearer=req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  if(!bearer||!url||!key||!email)return false;
  const auth=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(bearer);
  return !error&&!!user?.email_confirmed_at&&
    user.email?.trim().toLowerCase()===email;
}
async function read<T>(path:string,token:string):Promise<T>{
  if(!/^\/v[12]\/(?:catalog\/|shops\/\d+\/products\.json\?)/.test(path)||
    path.includes(".."))throw new Error("Unsupported read-only supplier API path.");
  const response=await fetch("https://api.printify.com"+path,{
    method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    cache:"no-store",signal:AbortSignal.timeout(14000),
  });
  if(!response.ok)throw new Error("Printify read failed (HTTP "+response.status+").");
  return response.json() as Promise<T>;
}
function modeledPrice(cost:number,ship:number){
  if(!Number.isSafeInteger(cost)||cost<=0||!Number.isSafeInteger(ship)||
    ship<0)return null;
  // One unit, approximate Stripe domestic card fee 2.9% + 30 cents;
  // $5 modeled contribution after product, shipping and processing.
  for(let dollars=1;dollars<=150;dollars++){
    const retail=dollars*100-1;
    const fee=Math.ceil(retail*.029)+30;
    const contribution=retail-cost-ship-fee;
    if(contribution>=500)return {retailCents:retail,
      modeledContributionCents:contribution,estimatedCardFeeCents:fee};
  }
  return null;
}
async function existingInventory(shopId:string,token:string){
  const inventory:Product[]=[];
  for(let page=1;page<=20;page++){
    const result=await read<Page>(
      "/v1/shops/"+shopId+"/products.json?page="+page+"&limit=50",token);
    if(!Array.isArray(result.data)||!Number.isSafeInteger(result.last_page)||
       result.last_page!<1)throw new Error("Incomplete Printify shop inventory.");
    inventory.push(...result.data);
    if(page>=result.last_page!)return inventory;
  }
  throw new Error("Shop inventory exceeds safe read-only review limit.");
}
type PrintArea=NonNullable<Variant["placeholders"]>[number];
// Fixed catalog positions are provider-specific: front_dtg, front_side_dtf,
// front_left_chest (embroidery), left_chest (DTF), and plain front.
// Do NOT infer a "front" placement by string prefix without inspection.
const allowedPrintAreas=[
  "front","front_dtg","front_side_dtf","front_dtf","dtf_f",
  "front_left_chest","left_chest"
];
function chosenPrintArea(variant:Variant):PrintArea|null{
  const areas=variant.placeholders??[];
  for(const position of allowedPrintAreas){
    const match=areas.find(p=>p.position===position&&
      Number.isSafeInteger(p.width)&&Number.isSafeInteger(p.height)&&
      (p.width??0)>=100&&(p.height??0)>=100&&
      ["dtg","dtf","embroidery"].includes(p.decoration_method??""));
    if(match)return match;
  }
  return null;
}
function exactPrintArea(product:Product,variantId:number,area:PrintArea){
  if(!Array.isArray(product.print_areas)||!product.print_areas.length)return false;
  const applied=product.print_areas.filter(a=>a.variant_ids?.includes(variantId));
  if(applied.length!==1)return false;
  const placeholders=applied[0].placeholders;
  if(!Array.isArray(placeholders)||placeholders.length!==1||
     placeholders[0].position!==area.position||
     !Array.isArray(placeholders[0].images)||!placeholders[0].images?.length)
     return false;
  // Exact print placement AND method; no substitution of DTG, DTF or embroidery.
  return !!area.decoration_method&&placeholders[0].decoration_method===area.decoration_method;
}
async function one(index:number,inventory:Product[],token:string){
  const item=rows[index],selection=candidates[index];
  if(!item||!selection||!item.blueprintId)throw Error("Invalid selected apparel item.");
  const base="/catalog/blueprints/"+item.blueprintId+"/print_providers/"+selection.providerId;
  const [provider,variantsResponse,methods]=await Promise.all([
    read<Provider>("/v1/catalog/print_providers/"+selection.providerId+".json",token),
    read<Variants>("/v1"+base+"/variants.json",token),
    read<Methods>("/v2"+base+"/shipping.json",token),
  ]);
  if(provider.id!==selection.providerId||
    (provider.location?.country??provider.country)!=="US")
    return {index,title:item.title,blueprintId:item.blueprintId,
      status:"HOLD_PROVIDER_NOT_US",providerId:selection.providerId};
  const variants=Array.isArray(variantsResponse)?variantsResponse:variantsResponse.variants??[];
  const matching=variants.filter(x=>x.id===selection.variantId&&x.is_available!==false);
  const printArea=matching.length===1?chosenPrintArea(matching[0]):null;
  if(matching.length!==1||!printArea)
    return {index,title:item.title,blueprintId:item.blueprintId,
      providerId:selection.providerId,variantId:selection.variantId,
      status:"HOLD_VARIANT_OR_PRINT_AREA_NOT_VERIFIED"};
  const availableMethods=new Set((methods.data??[]).map(x=>x.attributes?.name));
  // Check all U.S. variant shipping rates for this fixed provider; economy
  // is preferred over standard. Use the highest matching U.S. zone rate.
  const variantShipping=new Map<number,{method:string;cents:number}>();
  for(const method of ["economy","standard"] as const){
    if(!availableMethods.has(method))continue;
    // An optional shipping method failing must not invalidate a verified
    // economy quote for the same variant.
    let response:Rates;
    try{
      response=await read<Rates>("/v2"+base+"/shipping/"+method+".json",token);
    }catch{continue;}
    const rates=new Map<number,number>();
    for(const row of response.data??[]){
      const a=row.attributes,c=a?.shippingCost?.firstItem;
      if(a?.country?.code!=="US"||!Number.isSafeInteger(a.variantId)||
         a.shippingType!==method||c?.currency!=="USD"||
         !Number.isSafeInteger(c.amount)||(c.amount??-1)<0)continue;
      rates.set(a.variantId!,Math.max(rates.get(a.variantId!)??0,c.amount!));
    }
    for(const [variantId,cents] of rates){
      if(!variantShipping.has(variantId))
        variantShipping.set(variantId,{method,cents});
    }
  }
  const shipping=variantShipping.get(selection.variantId)??null;
  if(!shipping)return {index,title:item.title,providerId:selection.providerId,
    variantId:selection.variantId,status:"HOLD_SHIPPING_NOT_VERIFIED"};

  const sameSupplierProducts=inventory.filter(x=>
    x.blueprint_id===item.blueprintId&&
    x.print_provider_id===selection.providerId);
  const sameVariantProducts=sameSupplierProducts.filter(x=>
    x.variants?.some(v=>v.id===selection.variantId));
  const candidatesInShop=sameVariantProducts.filter(x=>
    x.variants?.some(v=>v.id===selection.variantId&&v.is_enabled===true&&
      v.is_available!==false));
  const placementMatches=candidatesInShop.filter(product=>
    exactPrintArea(product,selection.variantId,printArea));
  const exact=placementMatches.flatMap(product=>{
    const v=product.variants?.find(v=>v.id===selection.variantId&&
      v.is_enabled===true&&v.is_available!==false);
    return Number.isSafeInteger(v?.cost)&&(v?.cost??0)>0
      ?[{cost:v!.cost!,shopVisible:product.visible===true}]:[];
  });
  const distinctCosts=[...new Set(exact.map(x=>x.cost))];
  const costDiagnosis=distinctCosts.length>1?
    "Multiple existing Printify records disagree on the exact SKU cost.":
    sameSupplierProducts.length===0?
    "No existing Printify shop product uses this exact blueprint and fixed U.S. supplier. The read-only catalog does not provide its manufacturing cost.":
    sameVariantProducts.length===0?
    "Matching shop products exist, but none has this exact size and color variant.":
    candidatesInShop.length===0?
    "This variant exists in a shop product but is disabled or unavailable.":
    placementMatches.length===0?
    "Shop product exists, but its printed position or DTG/DTF/embroidery method cannot be matched exactly.":
    exact.length===0?
    "Matching shop product exists, but its variant cost is missing or zero.":
    "One consistent exact shop-product cost has been found.";
  const exactCost=distinctCosts.length===1?distinctCosts[0]:null;
  const suggestion=exactCost===null?null:modeledPrice(exactCost,shipping.cents);
  const startingEstimate=modeledPrice(item.supplierStartingCostCents,shipping.cents);
  // Provisional price PLAN, not an approved exact cost or sellable price:
  // $5 contribution PLUS a $2 allowance for variant-to-variant cost changes,
  // starting from the lowest published catalog cost. At checkout, the real
  // cost must still be <= maxActualManufacturingCostCents.
  const planning=item.supplierStartingCostCents>0
    ?modeledPrice(item.supplierStartingCostCents+200,shipping.cents):null;
  const maxActualManufacturingCostCents=planning
    ?planning.retailCents-shipping.cents-planning.estimatedCardFeeCents-500
    :null;

  // COVERAGE REPORT ONLY. No variant is activated or considered priced from
  // its catalog starting price. Costs must match blueprint, fixed supplier,
  // exact variant, active shop option, print position AND decoration method.
  // This makes the other sizes/colors visible to the owner without claiming
  // that their manufacture costs have been verified.
  const coverage={
    availableVariants:0,printableVariants:0,usShippingVerifiedVariants:0,
    exactCostVerifiedVariants:0,withinPlanningPriceVariants:0,
    overPlanningPriceVariants:0,conflictingCostVariants:0,
    embroideryVariants:0,
    examplesMissingExactCosts:[] as Array<{variantId:number;option:string;maxAllowedManufacturingCostCents:number|null}>
  };
  for(const v of variants){
    if(!Number.isSafeInteger(v.id)||v.is_available===false)continue;
    coverage.availableVariants++;
    const area=chosenPrintArea(v);
    if(!area)continue;
    coverage.printableVariants++;
    if(area.decoration_method==="embroidery")coverage.embroideryVariants++;
    const variantRate=variantShipping.get(v.id!);
    if(!variantRate)continue;
    coverage.usShippingVerifiedVariants++;
    const found=sameSupplierProducts.flatMap(product=>{
      if(!product.variants?.some(x=>x.id===v.id&&
        x.is_enabled===true&&x.is_available!==false)||
        !exactPrintArea(product,v.id!,area))return [];
      const values=product.variants.filter(x=>x.id===v.id&&
        x.is_enabled===true&&x.is_available!==false&&
        Number.isSafeInteger(x.cost)&&(x.cost??0)>0);
      return values.map(x=>x.cost!);
    });
    const costs=[...new Set(found)];
    if(costs.length>1){coverage.conflictingCostVariants++;continue;}
    if(costs.length===1){
      coverage.exactCostVerifiedVariants++;
      if(planning){
        const cap=planning.retailCents-variantRate.cents-
          (Math.ceil(planning.retailCents*.029)+30)-500;
        if(costs[0]<=cap)coverage.withinPlanningPriceVariants++;
        else coverage.overPlanningPriceVariants++;
      }
    }else if(coverage.examplesMissingExactCosts.length<5){
      const cap=planning?planning.retailCents-variantRate.cents-
        (Math.ceil(planning.retailCents*.029)+30)-500:null;
      coverage.examplesMissingExactCosts.push({
        variantId:v.id!,option:v.title??"Supplier option",
        maxAllowedManufacturingCostCents:cap
      });
    }
  }
  return {
    index,title:item.title,brand:item.brand,blueprintId:item.blueprintId,
    providerId:selection.providerId,providerName:provider.title??"Print provider",
    providerCountry:"US",variantId:selection.variantId,
    variantName:matching[0].title??"Supplier option",
    decorationMethod:printArea.decoration_method??"unspecified",
    printArea:{position:printArea.position,width:printArea.width,height:printArea.height},
    shippingMethod:shipping.method,shippingCents:shipping.cents,
    productionCostCents:exactCost,
    sourceMatchCount:exact.length,
    shopSupplierProductCount:sameSupplierProducts.length,
    shopVariantProductCount:sameVariantProducts.length,
    shopMatchingPrintAreaCount:placementMatches.length,
    costDiagnosis,
    requiresEmbroideryFulfillmentReview:printArea.decoration_method==="embroidery",
    status:exactCost===null?(distinctCosts.length>1?
      "HOLD_CONFLICTING_SHOP_COSTS":"HOLD_EXACT_SHOP_COST_MISSING"):
      printArea.decoration_method==="embroidery"?
      "HOLD_EMBROIDERY_ARTWORK_AND_DIGITIZATION_REVIEW":
      suggestion?"COST_VERIFIED_PRICE_PROPOSED":"HOLD_COST_TOO_HIGH",
    proposedRetailCents:suggestion?.retailCents??null,
    estimatedCardFeeCents:suggestion?.estimatedCardFeeCents??null,
    modeledContributionCents:suggestion?.modeledContributionCents??null,
    catalogStartingCostCents:item.supplierStartingCostCents,
    illustrativeStartingPriceCents:startingEstimate?.retailCents??null,
    planningRetailCents:planning?.retailCents??null,
    maxActualManufacturingCostCents,
    planningAllowanceAboveCatalogStartCents:200,
    variantCoverage:coverage,
    pricingBasis:"UNVERIFIED CATALOG STARTING COST + fixed U.S. shipping. NOT A SUPPLIER QUOTE.",
    approvedForCheckout:false,retailPriceApproved:false,
    note:exactCost===null?
      costDiagnosis+" The catalog starting price is NOT exact manufacturing cost.":
      printArea.decoration_method==="embroidery"?
      "Embroidery requires digitization and a supplier-specific artwork workflow before sale. Even a verified production cost does not authorize embroidery checkout.":
      "Exact shop-product cost found for one verified print position and method. Retail is only a proposal; no tax, returns or overhead included.",
  };
}
export async function GET(request:Request){
  if(!(await authorize(request)))
    return NextResponse.json({error:"NOVÉA owner login required."},
      {status:403,headers});
  const offsetText=new URL(request.url).searchParams.get("offset")??"0";
  if(!/^(0|3|6|9|12)$/.test(offsetText))
    return NextResponse.json({error:"Invalid review batch."},{status:400,headers});
  const offset=Number(offsetText);
  try{
    if(rows.length!==15||candidates.length!==rows.length)
      throw new Error("The selected baby and kids catalog changed. Manual review required.");
    const {shopId,token}=getPrintifyConfig();
    const inventory=await existingInventory(shopId,token);
    const indexes=Array.from({length:REQUEST_LIMIT},(_,i)=>offset+i);
    const checked=await Promise.allSettled(indexes.map(i=>one(i,inventory,token)));
    const results=checked.map((item,i)=>item.status==="fulfilled"?item.value:
      {index:offset+i,title:rows[offset+i].title,status:"HOLD_SUPPLIER_CHECK_FAILED",
       error:item.reason instanceof Error?item.reason.message.slice(0,100):"Supplier unavailable"});
    return NextResponse.json({
      readOnly:true,ownerOnly:true,total:rows.length,offset,
      nextOffset:offset+REQUEST_LIMIT<rows.length?offset+REQUEST_LIMIT:null,
      results,shopRecordsRead:inventory.length,
      noNewPrintifyProducts:true,noManufacturing:true,
      noPayments:true,noRetailApproval:true,
      priceMethod:"Lowest .99 price covering exact cost, highest matching U.S. economy/standard shipping, 2.9% + $0.30 estimated card fee and at least $5 modeled contribution.",
      warning:"Variant coverage is a read-only inventory audit, NOT approval. A valid cost requires an existing shop product matching the exact provider, variant, print area and decoration method. Catalog STARTING costs do not verify manufacturing costs. Planning retail includes a $2 cost allowance and $5 modeled contribution. Tax, refunds, discounts and overhead are excluded.",
    },{headers});
  }catch(error){
    return NextResponse.json({error:error instanceof Error?
      error.message.slice(0,150):"Supplier review unavailable.",
      readOnly:true},{status:503,headers});
  }
}
