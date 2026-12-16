import {MAX_PRINTIFY_PAGES} from "../../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {SELECTED_NEW_ARRIVALS} from "../../../../lib/selected-new-arrivals";
import {getPrintifyConfig} from "../../../../lib/printify";
import {TEMPLATE_IMAGE_NAME,internalTemplateImageBase64} from "../../../../lib/printify-template-artwork";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};

/**
 * OWNER-ONLY GET review is strictly read-only. It CANNOT create hidden templates, upload
 * artwork, alter Printify listings, enable Stripe checkout, or send orders.
 * Only an already-created shop product for the EXACT blueprint, named US
 * supplier, variant, and front-only print layout may supply a manufacturing
 * cost. "Starting at" catalog prices are never treated as actual costs.
 *
 * POST is separately authorized and creates only explicitly requested hidden
 * DO NOT PRINT cost records. It never publishes, charges, or authorizes orders.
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
  id?:string;title?:string;visible?:boolean;blueprint_id?:number;print_provider_id?:number;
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
  if(!/^\/v[12]\/(?:catalog\/|shops\/\d+\/products(?:\.json\?|\/[A-Za-z0-9_-]+\.json))/.test(path)||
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
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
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
// Printify's SHOP LIST responses can omit decoration_method; the individual
// product endpoint supplies it. Review ONLY the full individual shop-product
// response for exact print-placement and method comparisons. A missing or
// contradictory method MUST fail closed, even on a NOVÉA private template.
// This is research only, never checkout/fulfillment authorization.
function ownPrivateCostTemplate(product:Product){
  if(product.visible!==false||!product.title?.startsWith(BABY_TEMPLATE_PREFIX))
    return false;
  return /^NOVÉA INTERNAL BABY KIDS DO NOT PRINT — .+ — \d+-\d+ — PART [1-9]\d*$/.test(product.title);
}
/**
 * Printify's full product detail includes every SUPPORTED blank placement,
 * even when NOVÉA created an artwork file on the selected front only.
 * Extra empty locations do not constitute additional artwork or printing.
 *
 * A cost is valid for the selected one-sided layout only when its EXACT
 * supplier-catalog position/method contains precisely one identifiable image
 * and EVERY other saved placeholder for that SKU is EMPTY.
 * This remains a private COST REVIEW, not checkout or manufacturing approval.
 *
 * Extra populated locations, including an auto-filled "neck" area, are NOT
 * silently accepted as front-only: their printing/cost needs separate review.
 */
function printAreaMismatch(product:Product,variantId:number,area:PrintArea){
  if(!product.print_areas?.length)return "Shop record has no print area.";
  const applied=product.print_areas.filter(x=>x.variant_ids?.includes(variantId));
  if(applied.length!==1)return "Shop record has "+applied.length+
    " print-area groups for this SKU (expected one).";
  const saved=applied[0].placeholders;
  if(!Array.isArray(saved)||saved.length===0)
    return "Shop record has no printable placeholders for this SKU.";
  // Reject malformed supplier placeholders; they must be identifiable so
  // a full product read cannot silently hide an additional image position.
  if(saved.some(x=>!x.position||!x.decoration_method||
    !Array.isArray(x.images)))
    return "Shop product has an incomplete print position, method or artwork array.";
  const matches=saved.filter(x=>x.position===area.position);
  if(matches.length!==1)
    return "Shop record has "+matches.length+" placeholders at the exact expected "+
      area.position+" position (expected one).";
  const chosen=matches[0];
  if(!area.decoration_method||chosen.decoration_method!==area.decoration_method)
    return "Print method differs: catalog "+(area.decoration_method??"missing")+
      ", shop "+(chosen.decoration_method??"missing")+".";
  if(chosen.images?.length!==1||!chosen.images[0]?.id)
    return "Expected "+area.position+" print location does not have exactly one identifiable artwork image.";
  const otherPopulated=saved.filter(x=>x!==chosen&&(x.images?.length??0)>0);
  if(otherPopulated.length)
    return "Additional PRINTED artwork position(s) require review: "+
      otherPopulated.map(x=>x.position+"/"+x.decoration_method+
        " ("+(x.images?.length??0)+" image)").join(", ")+".";
  // Front artwork and decoration method match. Printify's other available
  // positions are genuinely empty; they do not invalidate a cost-only quote.
  return null;
}
function exactPrintArea(product:Product,variantId:number,area:PrintArea){
  return printAreaMismatch(product,variantId,area)===null;
}

/** Shop list pages are NOT a definitive source of printed methods. Always
 * re-fetch the individual product before examining its exact cost. Printify's
 * API explicitly documents the distinction between these response shapes.
 * Incomplete or mismatched details fail the owner review closed. */
async function fullSupplierProducts(
  summaries:Product[],shopId:string,token:string,
  blueprintId:number,providerId:number
):Promise<Product[]>{
  if(summaries.length>30)
    throw new Error("Too many supplier product records to verify safely.");
  const ids=summaries.map(p=>p.id);
  if(ids.some(id=>!id||!/^[A-Za-z0-9_-]+$/.test(id))||
    new Set(ids).size!==ids.length)
    throw new Error("Supplier inventory contains missing or duplicate record IDs.");
  return Promise.all(summaries.map(async listed=>{
    const detailed=await read<Product>(
      "/v1/shops/"+shopId+"/products/"+listed.id+".json",token);
    if(detailed.id!==listed.id||
      detailed.blueprint_id!==blueprintId||
      detailed.print_provider_id!==providerId||
      !Array.isArray(detailed.variants)||
      !Array.isArray(detailed.print_areas)||
      (listed.visible===false&&detailed.visible!==false))
      throw new Error("Supplier product details do not match the shop inventory.");
    if(ownPrivateCostTemplate(listed)){
      if(!ownPrivateCostTemplate(detailed)||detailed.title!==listed.title)
        throw new Error("Private DO NOT PRINT cost record identity was changed.");
    }
    return detailed;
  }));
}
async function one(index:number,inventory:Product[],token:string,shopId:string){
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
  // Keep each method independently for the private Black polo comparison.
  // This stores confirmed API U.S. shipping quotes, never guessed rates.
  const allMethodShipping:{
    economy:Map<number,number>;standard:Map<number,number>
  }={economy:new Map(),standard:new Map()};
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
      allMethodShipping[method].set(variantId,cents);
      if(!variantShipping.has(variantId))
        variantShipping.set(variantId,{method,cents});
    }
  }
  const shipping=variantShipping.get(selection.variantId)??null;
  if(!shipping)return {index,title:item.title,providerId:selection.providerId,
    variantId:selection.variantId,status:"HOLD_SHIPPING_NOT_VERIFIED"};

  const summaries=inventory.filter(x=>
    x.blueprint_id===item.blueprintId&&
    x.print_provider_id===selection.providerId);
  const sameSupplierProducts=await fullSupplierProducts(
    summaries,shopId,token,item.blueprintId,selection.providerId);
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
  // Owner-only exact-match forensics: the presence of a variant cost does
  // NOT prove the same print placement / decoration. Never use an unmatched
  // number to authorize checkout, but show exactly why it was rejected.
  const printAreaDiagnostics=placementMatches.length?[]:
    candidatesInShop.slice(0,3).map(product=>{
      const related=product.print_areas?.filter(x=>
        x.variant_ids?.includes(selection.variantId))??[];
      const saved=related.flatMap(x=>x.placeholders??[]);
      const rawCosts=[...new Set(
        (product.variants??[]).filter(x=>x.id===selection.variantId&&
          Number.isSafeInteger(x.cost)&&(x.cost??0)>0).map(x=>x.cost!)
      )];
      return {
        privateRecord:ownPrivateCostTemplate(product),
        reason:printAreaMismatch(product,selection.variantId,printArea)??
          "Print position matched but exact cost is not available.",
        expectedPrintPosition:printArea.position??"missing",
        expectedDecorationMethod:printArea.decoration_method??"missing",
        matchingAreaGroupCount:related.length,
        recordedPlaceholders:saved.slice(0,4).map(x=>({
          position:x.position??"missing",
          decorationMethod:x.decoration_method??"missing",
          imageCount:x.images?.length??0,
          identifiableImageCount:x.images?.filter(y=>!!y.id).length??0
        })),
        supplierCostSeenButNotVerifiedCents:rawCosts
      };
    });
  const costDiagnosis=distinctCosts.length>1?
    "Multiple existing Printify records disagree on the exact SKU cost.":
    sameSupplierProducts.length===0?
    "No existing Printify shop product uses this exact blueprint and fixed U.S. supplier. The read-only catalog does not provide its manufacturing cost.":
    sameVariantProducts.length===0?
    "Matching shop products exist, but none has this exact size and color variant.":
    candidatesInShop.length===0?
    "This variant exists in a shop product but is disabled or unavailable.":
    placementMatches.length===0?
    "Shop product exists, but its print layout was rejected: "+
      (printAreaDiagnostics[0]?.reason??"exact print method or position not confirmed.") :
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
    printedShippableVariants:0,verifiedPrintedVariants:0,
    highestVerifiedManufacturingCostCents:null as number|null,
    minimumUniformRetailForVerifiedPrintedOptionsCents:null as number|null,
    uniformRetailForAllPrintedOptionsCents:null as number|null,
    examplesOverPlan:[] as Array<{variantId:number;option:string;exactManufacturingCostCents:number;minimumRetailCents:number|null}>,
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
    if(area.decoration_method!=="embroidery")coverage.printedShippableVariants++;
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
      if(area.decoration_method!=="embroidery"){
        coverage.verifiedPrintedVariants++;
        coverage.highestVerifiedManufacturingCostCents=Math.max(
          coverage.highestVerifiedManufacturingCostCents??0,costs[0]);
        const needed=modeledPrice(costs[0],variantRate.cents);
        if(needed){
          coverage.minimumUniformRetailForVerifiedPrintedOptionsCents=Math.max(
            coverage.minimumUniformRetailForVerifiedPrintedOptionsCents??0,
            needed.retailCents);
        }
        if(planning){
          const cap=planning.retailCents-variantRate.cents-
            (Math.ceil(planning.retailCents*.029)+30)-500;
          if(costs[0]<=cap)coverage.withinPlanningPriceVariants++;
          else {
            coverage.overPlanningPriceVariants++;
            if(coverage.examplesOverPlan.length<5){
              coverage.examplesOverPlan.push({
                variantId:v.id!,option:v.title??("SKU "+v.id),
                exactManufacturingCostCents:costs[0],
                minimumRetailCents:needed?.retailCents??null
              });
            }
          }
        }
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
  if(coverage.printedShippableVariants>0&&
    coverage.verifiedPrintedVariants===coverage.printedShippableVariants&&
    coverage.conflictingCostVariants===0){
    coverage.uniformRetailForAllPrintedOptionsCents=
      coverage.minimumUniformRetailForVerifiedPrintedOptionsCents;
  }
  /**
   * Read-only answer to the owner's SwiftPOD vs generic catalog-price query:
   * use fixed U.S. provider 39, exact blueprint 1947, Black S/M/L/XL, and
   * the fully read private Printify shop product records. Printify's public
   * blueprint API does not certify the $11.61 shopping UI lowest-price quote.
   * No Printify Choice price is attributed to SwiftPOD without evidence.
   *
   * This emits ONLY in the owner-authenticated private report. Never expose
   * production costs to anonymous shoppers or accept them as checkout prices.
   */
  const blackPoloSizes=index===6&&item.blueprintId===1947&&
    selection.providerId===39?
    (["S","M","L","XL"] as const).map(size=>{
      const matchingSku=variants.filter(v=>{
        const labels=(v.title??"").split("/").map(x=>x.trim().toLowerCase());
        return v.is_available!==false&&labels.includes("black")&&
          labels.includes(size.toLowerCase())&&Number.isSafeInteger(v.id);
      });
      const candidate=matchingSku.length===1?matchingSku[0]:null;
      const skuId=candidate?.id??null;
      const sizePosition=candidate?chosenPrintArea(candidate):null;
      const costProducts=skuId===null||!sizePosition?[]:
        sameSupplierProducts.filter(product=>
          product.variants?.some(v=>v.id===skuId&&v.is_enabled===true&&
            v.is_available!==false)&&
          exactPrintArea(product,skuId,sizePosition));
      const actualCosts=[...new Set(costProducts.flatMap(product=>
        product.variants?.filter(v=>v.id===skuId&&
          v.is_enabled===true&&v.is_available!==false&&
          Number.isSafeInteger(v.cost)&&(v.cost??0)>0).map(v=>v.cost!)??[]
      ))];
      const cost=actualCosts.length===1?actualCosts[0]:null;
      const economy=skuId===null?null:allMethodShipping.economy.get(skuId)??null;
      const standard=skuId===null?null:allMethodShipping.standard.get(skuId)??null;
      const shippingUsed=economy??standard;
      const fee=Math.ceil(2499*.029)+30;
      const contribution=cost===null||shippingUsed===null?null:
        2499-cost-shippingUsed-fee;
      const expected=skuId===null||!sizePosition?null:
        sameSupplierProducts.filter(product=>
          product.variants?.some(v=>v.id===skuId&&v.is_enabled===true&&
            v.is_available!==false)).slice(0,2).map(product=>
          printAreaMismatch(product,skuId,sizePosition)).filter(
          (reason):reason is string=>typeof reason==="string");
      return {
        size,variantId:skuId,
        option:candidate?.title??null,
        printPosition:sizePosition?.position??null,
        printMethod:sizePosition?.decoration_method??null,
        exactSwiftPODManufacturingCostCents:cost,
        economyUSShippingCents:economy,
        standardUSShippingCents:standard,
        modelContributionAt2499Cents:contribution,
        minimumRetailForFiveDollarContributionCents:
          cost===null||shippingUsed===null?null:
            modeledPrice(cost,shippingUsed)?.retailCents??null,
        verifiedForCostReview:cost!==null&&shippingUsed!==null&&
          sizePosition?.decoration_method!=="embroidery",
        costVerificationStatus:
          matchingSku.length!==1?"HOLD_BLACK_SIZE_VARIANT_MISSING_OR_AMBIGUOUS":
          sizePosition===null?"HOLD_PRINT_AREA":
          actualCosts.length>1?"HOLD_CONFLICTING_SHOP_COSTS":
          cost===null?"HOLD_EXACT_SHOP_PRINT_LAYOUT_OR_COST_MISSING":
          shippingUsed===null?"HOLD_US_SHIPPING_MISSING":
          sizePosition.decoration_method==="embroidery"?
            "EXCLUDED_EMBROIDERY_NOT_OFFERED":
          contribution!==null&&contribution>=500?
            "EXACT_COST_FITS_2499_RETAIL_PLAN":
            "EXACT_COST_REQUIRES_HIGHER_RETAIL",
        blockingPrintLayoutReasons:cost===null?expected??[]:[]
      };
    }):undefined;
  return {
    blackPoloSizes,
    poloCostSource:blackPoloSizes?
      "Full private Printify shop-product record + fixed SwiftPOD provider ID 39. Not a Printify Choice or Premium quote.":undefined,
    poloReferenceRetailCents:blackPoloSizes?2499:undefined,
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
    printAreaDiagnostics,
    costDiagnosis,
    excludedFromPersonalization:printArea.decoration_method==="embroidery",
    status:printArea.decoration_method==="embroidery"?
      "EXCLUDED_EMBROIDERY_NOT_OFFERED":
      exactCost===null?(distinctCosts.length>1?
      "HOLD_CONFLICTING_SHOP_COSTS":"HOLD_EXACT_SHOP_COST_MISSING"):
      suggestion?"COST_VERIFIED_PRICE_PROPOSED":"HOLD_COST_TOO_HIGH",
    proposedRetailCents:printArea.decoration_method==="embroidery"?null:
      (suggestion?.retailCents??null),
    estimatedCardFeeCents:suggestion?.estimatedCardFeeCents??null,
    modeledContributionCents:suggestion?.modeledContributionCents??null,
    catalogStartingCostCents:item.supplierStartingCostCents,
    illustrativeStartingPriceCents:startingEstimate?.retailCents??null,
    planningRetailCents:printArea.decoration_method==="embroidery"?null:
      (planning?.retailCents??null),
    maxActualManufacturingCostCents:printArea.decoration_method==="embroidery"?null:
      maxActualManufacturingCostCents,
    planningAllowanceAboveCatalogStartCents:200,
    variantCoverage:coverage,
    pricingBasis:"UNVERIFIED CATALOG STARTING COST + fixed U.S. shipping. NOT A SUPPLIER QUOTE.",
    approvedForCheckout:false,retailPriceApproved:false,
    note:printArea.decoration_method==="embroidery"?
      "This embroidery-only supplier option is EXCLUDED from NOVÉA personalized customer artwork. It is not a sale candidate. A separately verified printed youth hoodie is required.":
      exactCost===null?
      costDiagnosis+" The catalog starting price is NOT exact manufacturing cost.":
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
    const checked=await Promise.allSettled(indexes.map(i=>one(i,inventory,token,shopId)));
    const results=checked.map((item,i)=>item.status==="fulfilled"?item.value:
      {index:offset+i,title:rows[offset+i].title,status:"HOLD_SUPPLIER_CHECK_FAILED",
       error:item.reason instanceof Error?item.reason.message.slice(0,100):"Supplier unavailable"});
    return NextResponse.json({
      readOnly:true,ownerOnly:true,total:rows.length,offset,
      nextOffset:offset+REQUEST_LIMIT<rows.length?offset+REQUEST_LIMIT:null,
      results,shopRecordsRead:inventory.length,
      verificationSource:"EXACT_INDIVIDUAL_PRINTIFY_SHOP_PRODUCT",
      fullProductDetailsRequired:true,
      noNewPrintifyProducts:true,noManufacturing:true,
      noPayments:true,noRetailApproval:true,
      priceMethod:"Lowest .99 price covering exact cost, highest matching U.S. economy/standard shipping, 2.9% + $0.30 estimated card fee and at least $5 modeled contribution.",
      warning:"Variant coverage is a read-only inventory audit, NOT approval. All costs must come from FULL individual Printify shop-product detail matching the exact supplier, variant, print area and decoration method. Missing methods fail closed; catalog STARTING costs are not manufacturing quotes. Planning retail includes a $2 cost allowance and $5 modeled contribution. Tax, refunds, discounts and overhead are excluded.",
    },{headers});
  }catch(error){
    return NextResponse.json({error:error instanceof Error?
      error.message.slice(0,150):"Supplier review unavailable.",
      readOnly:true},{status:503,headers});
  }
}


/**
 * OWNER-APPROVED SUPPLIER-COST PREPARATION (POST only).
 * 1 style + at most 90 size/color variants per request. The Printify
 * listing maximum is 100 variants, so high-option styles use multiple
 * strictly PRIVATE, unpublished records.
 *
 * Explicitly authorized for these 15 Baby & Kids products only.
 * No Stripe, Supabase writes, storefront registration, Printify publish,
 * manufacturing, order, or payment endpoints are called.
 *
 * GET above remains read-only. Product creation never occurs from GET.
 */
const BABY_TEMPLATE_PREFIX="NOVÉA INTERNAL BABY KIDS DO NOT PRINT — ";
const BABY_BATCH_SIZE=90;
const INTERNAL_REVIEW_PRICE_CENTS=19999;
type CostOption={variantId:number;option:string;costCents:number|null;
  usShippingCents:number;planningPriceCents:number|null;
  maxAllowedManufacturingCostCents:number|null;
  modeledContributionCents:number|null;decorationMethod:string;
  printPosition:string;status:string};
type PreparedVariant={variant:Variant;area:PrintArea;shipping:{cents:number;method:string}};
type UploadFile={id?:string;file_name?:string;mime_type?:string;
  width?:number;height?:number};
type UploadFiles={data?:UploadFile[];last_page?:number};

async function privatePlaceholder(token:string){
  for(let page=1;page<=MAX_PRINTIFY_PAGES;page++){
    const response=await fetch("https://api.printify.com/v1/uploads.json?page="+page+"&limit=50",{
      method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},
      cache:"no-store",signal:AbortSignal.timeout(14000),
    });
    if(!response.ok)throw new Error("Printify artwork inventory unavailable (HTTP "+response.status+").");
    const data=await response.json() as UploadFiles;
    if(!Array.isArray(data.data)||!Number.isSafeInteger(data.last_page))
      throw new Error("Incomplete private placeholder inventory.");
    const matched=data.data.find(image=>image.file_name===TEMPLATE_IMAGE_NAME&&
      image.mime_type==="image/png"&&image.width===1536&&image.height===1536&&!!image.id);
    if(matched?.id)return matched.id;
    if(page>=data.last_page!)break;
  }
  const response=await fetch("https://api.printify.com/v1/uploads/images.json",{
    method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify({file_name:TEMPLATE_IMAGE_NAME,
      contents:internalTemplateImageBase64()}),
    cache:"no-store",signal:AbortSignal.timeout(25000),
  });
  if(!response.ok)throw new Error("Private DO NOT PRINT placeholder upload was rejected (HTTP "+response.status+").");
  const uploaded=await response.json() as UploadFile;
  if(!uploaded.id||uploaded.file_name!==TEMPLATE_IMAGE_NAME||
      uploaded.mime_type!=="image/png"||uploaded.width!==1536||
      uploaded.height!==1536)
    throw new Error("Placeholder upload could not be verified.");
  return uploaded.id;
}
function privateCostAreas(rows:PreparedVariant[],imageId:string){
  const grouped=new Map<string,{variantIds:number[];area:PrintArea}>();
  for(const row of rows){
    const area=row.area;
    const key=area.position+"|"+area.decoration_method+"|"+area.width+"x"+area.height;
    const group=grouped.get(key);
    if(group)group.variantIds.push(row.variant.id!);
    else grouped.set(key,{variantIds:[row.variant.id!],area});
  }
  return [...grouped.values()].map(group=>({
    variant_ids:group.variantIds,
    placeholders:[{
      position:group.area.position,
      decoration_method:group.area.decoration_method,
      images:[{id:imageId,x:0.5,y:0.5,scale:1,angle:0}],
    }],
  }));
}
async function privateCostReview(index:number,part:number,repairOnly=false){
  if(repairOnly&&![1,6,13].includes(index))
    throw new Error("Only three documented private cost templates can be repaired.");
  if(rows.length!==15||candidates.length!==rows.length)
    throw new Error("Baby & Kids candidate list has changed; review required.");
  const item=rows[index],selection=candidates[index];
  if(!item?.blueprintId||!selection)
    throw new Error("Requested apparel style is not configured.");
  // Owner directed NOVÉA to stop offering embroidery artwork. This original
  // supplier option is retained only as historical private cost evidence.
  // Do not create any more unpublished embroidery supplier templates.
  if(item.blueprintId===1688){
    return {
      index,title:item.title,part,partsTotal:1,
      status:"EXCLUDED_EMBROIDERY_NOT_OFFERED",
      reason:"This embroidery-only hoodie is excluded from customized artwork. A DTG youth hoodie will be audited separately.",
      totalShippableVariants:0,processed:0,exactCostVerified:0,
      withinTarget:0,overTarget:0,embroideryHold:0,
      hiddenTemplateCreated:false,hiddenTemplateVerified:false,
      variants:[] as CostOption[],
      noCustomerCheckout:true,noSupplierOrders:true,noPayments:true,
      noPublishing:true,noManufacturing:true,retailApproved:false
    };
  }
  const {shopId,token}=getPrintifyConfig();
  const base="/catalog/blueprints/"+item.blueprintId+
    "/print_providers/"+selection.providerId;
  const [provider,raw,methods]=await Promise.all([
    read<Provider>("/v1/catalog/print_providers/"+selection.providerId+".json",token),
    read<Variants>("/v1"+base+"/variants.json",token),
    read<Methods>("/v2"+base+"/shipping.json",token),
  ]);
  if(provider.id!==selection.providerId||
    (provider.location?.country??provider.country)!=="US")
    throw new Error("Fixed U.S.-address provider is no longer verified.");
  const choices=Array.isArray(raw)?raw:raw.variants??[];
  const availableMethods=new Set((methods.data??[]).map(x=>x.attributes?.name));
  const shipping=new Map<number,{cents:number;method:string}>();
  for(const method of ["economy","standard"] as const){
    if(!availableMethods.has(method))continue;
    let response:Rates;
    try{response=await read<Rates>("/v2"+base+"/shipping/"+method+".json",token);}
    catch{continue;}
    const byId=new Map<number,number>();
    for(const row of response.data??[]){
      const a=row.attributes,c=a?.shippingCost?.firstItem;
      if(a?.country?.code!=="US"||a?.shippingType!==method||
        !Number.isSafeInteger(a.variantId)||c?.currency!=="USD"||
        !Number.isSafeInteger(c.amount)||(c.amount??-1)<0)continue;
      byId.set(a.variantId!,Math.max(byId.get(a.variantId!)??0,c.amount!));
    }
    for(const [variantId,cents] of byId)
      if(!shipping.has(variantId))shipping.set(variantId,{cents,method});
  }
  const candidatesNow:PreparedVariant[]=choices.flatMap(v=>{
    const area=chosenPrintArea(v),rate=shipping.get(v.id??-1);
    return v.is_available!==false&&Number.isSafeInteger(v.id)&&area&&rate
      ?[{variant:v,area,shipping:rate}]:[];
  }).sort((a,b)=>a.variant.id!-b.variant.id!);
  if(!candidatesNow.some(x=>x.variant.id===selection.variantId))
    throw new Error("The fixed reference variant or its U.S. shipping is no longer available.");
  if(!candidatesNow.length||part*BABY_BATCH_SIZE>=candidatesNow.length)
    throw new Error("Invalid or empty supplier cost-review batch.");
  const subset=candidatesNow.slice(part*BABY_BATCH_SIZE,(part+1)*BABY_BATCH_SIZE);
  if(subset.length>100)throw new Error("Printify product variant count exceeds 100.");
  const name=BABY_TEMPLATE_PREFIX+item.title+" — "+
    item.blueprintId+"-"+selection.providerId+" — PART "+(part+1);
  const existing=(await existingInventory(shopId,token)).filter(x=>x.title===name);
  if(existing.length>1)throw new Error("Duplicate private cost-review records found. No changes made.");
  let target=existing[0],created=false,neckCleanupAttempted=false;
  if(repairOnly&&!target)throw new Error("No matching private supplier record. No changes.");
  if(target){
    const ids=new Set(target.variants?.filter(x=>x.is_enabled===true).map(x=>x.id));
    if(!target.id||target.visible!==false||target.blueprint_id!==item.blueprintId||
      target.print_provider_id!==selection.providerId||
      ids.size!==subset.length||
      subset.some(x=>!ids.has(x.variant.id)))
      throw new Error("Existing private cost-review record differs from the selected provider or variants.");
    if(repairOnly){
      // Only the existing unpublished DO NOT PRINT product may be modified.
      const previous=await read<Product>("/v1/shops/"+shopId+
        "/products/"+encodeURIComponent(target.id)+".json",token);
      if(previous.id!==target.id||previous.title!==name||
        previous.visible!==false||!ownPrivateCostTemplate(previous)||
        previous.blueprint_id!==item.blueprintId||
        previous.print_provider_id!==selection.providerId||
        !Array.isArray(previous.variants)||!Array.isArray(previous.print_areas))
        throw new Error("Private supplier record identity could not be reverified.");
      const artworkId=await privatePlaceholder(token);
      let hasNeckImage=false;
      for(const row of subset){
        const variantId=row.variant.id!;
        const active=previous.variants.filter(v=>v.id===variantId&&
          v.is_enabled===true&&v.is_available!==false);
        if(active.length!==1||!Number.isSafeInteger(active[0].cost)||
          (active[0].cost??0)<=0)
          throw new Error("Private SKU or its manufacturing cost changed. No edits made.");
        const groups=previous.print_areas.filter(p=>
          p.variant_ids?.includes(variantId));
        if(groups.length!==1||!Array.isArray(groups[0].placeholders))
          throw new Error("Print area groups are ambiguous. No edits made.");
        const front=groups[0].placeholders.filter(p=>
          p.position===row.area.position&&
          p.decoration_method===row.area.decoration_method);
        if(front.length!==1||front[0].images?.length!==1||
          front[0].images[0]?.id!==artworkId)
          throw new Error("DO NOT PRINT front placeholder does not match. No edits made.");
        const otherArtwork=groups[0].placeholders.filter(p=>
          p!==front[0]&&(p.images?.length??0)>0);
        for(const extra of otherArtwork){
          if(extra.position!=="neck"||extra.decoration_method!=="dtf"||
            extra.images?.length!==1||!extra.images[0]?.id)
            throw new Error("Unexpected supplier artwork location. No edits made.");
          hasNeckImage=true;
        }
      }
      if(hasNeckImage){
        // Previous PUT omitted neck entirely; Printify returned 400 on one
        // template and retained the neck artwork on two others.
        // The Printify product schema uses "images: []" to explicitly
        // describe an unused printable position. Send an EMPTY neck, never
        // an undeclared additional print or a placeholder artwork image.
        const printAreasWithBlankNeck=privateCostAreas(subset,artworkId).map(group=>({
          ...group,
          placeholders:[
            ...group.placeholders,
            {position:"neck",images:[] as Array<{id:string}>},
          ],
        }));
        const response=await fetch(
          "https://api.printify.com/v1/shops/"+shopId+
          "/products/"+encodeURIComponent(target.id)+".json",{
          method:"PUT",headers:{
            Authorization:"Bearer "+token,"Content-Type":"application/json",
            Accept:"application/json",
            "User-Agent":"NOVEA-Private-Cost-Neck-Clearance",
          },
          // Partial update of print layout only; no variants, prices,
          // publication state, customer artwork, orders or manufacturing.
          body:JSON.stringify({
            print_areas:printAreasWithBlankNeck,
          }),
          cache:"no-store",signal:AbortSignal.timeout(26000),
        });
        if(!response.ok){
          let detail="No validation details returned.";
          try{
            const parsed=await response.json() as {
              message?:unknown;error?:unknown;
              errors?:Record<string,unknown>;
            };
            const issues=Object.entries(parsed.errors??{}).slice(0,3)
              .map(([field,value])=>field+": "+
                (Array.isArray(value)?value.filter(x=>typeof x==="string").join(", "):
                  typeof value==="string"?value:"invalid"))
              .join("; ");
            const primary=issues||
              (typeof parsed.message==="string"?parsed.message:"")||
              (typeof parsed.error==="string"?parsed.error:"");
            detail=primary.replace(/[\r\n]+/g," ").slice(0,180)||
              "No validation details returned.";
          }catch{
            // Never expose raw Printify error bodies, credentials or IDs.
          }
          throw new Error("Printify private layout update HTTP "+
            response.status+": "+detail+
            " No store prices or checkout changed.");
        }
        neckCleanupAttempted=true;
      }
    }
  }else{
    const image=await privatePlaceholder(token);
    const payload={
      title:name,visible:false,
      description:"NOVÉA PRIVATE COST REVIEW ONLY. DO NOT PUBLISH OR PRINT. "+
        "Not customer artwork. $199.99 is a placeholder, NOT NOVÉA retail pricing.",
      blueprint_id:item.blueprintId,print_provider_id:selection.providerId,
      variants:subset.map(x=>({
        id:x.variant.id!,price:INTERNAL_REVIEW_PRICE_CENTS,is_enabled:true
      })),
      print_areas:privateCostAreas(subset,image),
    };
    const write=await fetch("https://api.printify.com/v1/shops/"+shopId+"/products.json",{
      method:"POST",headers:{Authorization:"Bearer "+token,
        "Content-Type":"application/json","User-Agent":"NOVEA-Private-Baby-Kids-Cost-Review"},
      body:JSON.stringify(payload),cache:"no-store",signal:AbortSignal.timeout(26000),
    });
    if(!write.ok)throw new Error("Printify rejected unpublished cost-only record (HTTP "+
      write.status+"). No checkout changes.");
    target=await write.json() as Product;
    created=true;
    if(!target.id||target.visible!==false||
      target.blueprint_id!==item.blueprintId||
      target.print_provider_id!==selection.providerId)
      throw new Error("Created Printify record needs owner inspection before retry.");
  }
  // Refetch the shop record, NEVER infer a cost from catalog starting prices.
  const detailed=await read<Product>(
    "/v1/shops/"+shopId+"/products/"+encodeURIComponent(target.id!)+".json",token);
  if(detailed.visible!==false||detailed.title!==name||
    detailed.blueprint_id!==item.blueprintId||
    detailed.print_provider_id!==selection.providerId)
    throw new Error("Exact unpublished cost record identity mismatch.");
  if(repairOnly){
    const ids=new Set((detailed.variants??[]).filter(v=>v.is_enabled===true).map(v=>v.id));
    if(ids.size!==subset.length||subset.some(r=>!ids.has(r.variant.id)))
      throw new Error("Printify changed the private supplier variant set. Prices and checkout remain on HOLD.");
    const failures=subset.flatMap(r=>{
      const reason=printAreaMismatch(detailed,r.variant.id!,r.area);
      return reason?[reason]:[];
    });
    if(failures.length)
      throw new Error("Front-only print is still unverified after supplier update: "+
        [...new Set(failures)].slice(0,2).join("; ").slice(0,200)+
        " No checkout enabled.");
  }
  const sampleShip=shipping.get(selection.variantId)!;
  const planned=modeledPrice(item.supplierStartingCostCents+200,sampleShip.cents);
  const actualCosts:CostOption[]=subset.map(row=>{
    const vId=row.variant.id!,rate=row.shipping.cents;
    const values=detailed.variants?.filter(v=>v.id===vId&&v.is_enabled===true&&
      v.is_available!==false&&Number.isSafeInteger(v.cost)&&(v.cost??0)>0)??[];
    const cost=values.length===1&&exactPrintArea(detailed,vId,row.area)
      ?values[0].cost!:null;
    const maxAllowed=planned?planned.retailCents-rate-
      (Math.ceil(planned.retailCents*.029)+30)-500:null;
    const margin=cost!==null&&planned?planned.retailCents-
      cost-rate-Math.ceil(planned.retailCents*.029)-30:null;
    const status=cost===null?"HOLD_EXACT_COST_OR_PRINT_AREA_MISSING":
      row.area.decoration_method==="embroidery"?
      "COST_FOUND_EMBROIDERY_WORKFLOW_HOLD":
      margin!==null&&margin>=500?"COST_FOUND_WITHIN_PRICE_TARGET":
      "COST_FOUND_PRICE_ABOVE_TARGET";
    return {
      variantId:vId,option:row.variant.title??("SKU "+vId),
      costCents:cost,usShippingCents:rate,
      planningPriceCents:planned?.retailCents??null,
      maxAllowedManufacturingCostCents:maxAllowed,
      modeledContributionCents:margin,
      decorationMethod:row.area.decoration_method??"unspecified",
      printPosition:row.area.position??"unspecified",status
    };
  });
  return {
    index,title:item.title,providerName:provider.title??"Printify supplier",
    blueprintId:item.blueprintId,providerId:selection.providerId,
    part,partsTotal:Math.ceil(candidatesNow.length/BABY_BATCH_SIZE),
    nextPart:(part+1)*BABY_BATCH_SIZE<candidatesNow.length?part+1:null,
    totalShippableVariants:candidatesNow.length,
    processed:actualCosts.length,
    exactCostVerified:actualCosts.filter(x=>x.costCents!==null).length,
    withinTarget:actualCosts.filter(x=>x.status==="COST_FOUND_WITHIN_PRICE_TARGET").length,
    overTarget:actualCosts.filter(x=>x.status==="COST_FOUND_PRICE_ABOVE_TARGET").length,
    embroideryHold:actualCosts.filter(x=>x.status==="COST_FOUND_EMBROIDERY_WORKFLOW_HOLD").length,
    hiddenTemplateCreated:created,
    hiddenTemplateVerified:detailed.visible===false,
    neckCleanupAttempted,
    neckArtworkCleared:repairOnly?actualCosts.every(x=>x.costCents!==null):null,
    variants:actualCosts,
    noCustomerCheckout:true,noSupplierOrders:true,noPayments:true,
    noPublishing:true,noManufacturing:true,retailApproved:false,
  };
}
export async function POST(request:Request){
  if(!(await authorize(request)))
    return NextResponse.json({error:"NOVÉA owner sign-in required."},{status:403,headers});
  const body=await request.json().catch(()=>null);
  const index=body?.index,part=body?.part;
  const repairOnly=body?.confirmed==="remove_neck_from_private_cost_templates_only";
  if((!repairOnly&&body?.confirmed!=="prepare_private_baby_kids_costs_only")||
    !Number.isSafeInteger(index)||index<0||index>=15||
    !Number.isSafeInteger(part)||part<0||part>=10||
    (repairOnly&&![1,6,13].includes(index)))
    return NextResponse.json({error:"Explicit private cost-review consent and a valid batch are required."},
      {status:400,headers});
  try{
    const result=await privateCostReview(index,part,repairOnly);
    return NextResponse.json(result,{headers});
  }catch(error){
    return NextResponse.json({
      index,part,status:"HOLD_COST_PREPARATION_FAILED",
      error:error instanceof Error?error.message.slice(0,180):
        "Printify cost preparation is unavailable.",
      noCustomerCheckout:true,noSupplierOrders:true,noPayments:true,
      noPublishing:true,noManufacturing:true,retailApproved:false,
    },{status:409,headers});
  }
}
