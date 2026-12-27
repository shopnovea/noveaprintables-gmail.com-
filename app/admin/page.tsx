
"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import {STUDIO_OWNER_OPTOUT_KEY} from "../../lib/studio-activity";
import { OWNER_SELECTED_SCREENSHOT_PRODUCTS } from "../../lib/owner-selected-screenshot-products";
import {BABY_KIDS_SALE_OPTIONS} from "../../lib/baby-kids-sale-options";

type Health = {
  connected: boolean;
  store: string;
  shopId: string;
  storeAccess: boolean;
  orderReadAccess: boolean;
  artworkReadAccess: boolean;
  ordering: string;
  fulfillment: string;
};

type Shipping = {
  recipient_name: string;
  email: string;
  phone: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
};

const SHOW_OLD_SETUP: boolean = false;
type Order = {
  id: string;
  product_name: string;
  quantity: number;
  item_price: number;
  shipping_amount: number;
  amount_paid_cents: number | null;
  currency: string | null;
  status: string;
  is_test: boolean;
  excludedFromProduction?: boolean;
  created_at: string;
  design_approved_at: string | null;
  fulfillment_status: string;
  fulfillment_approved_at: string | null;
  artwork_transfer_status: string;
  artwork_transferred_at: string | null;
  artwork_transfer_error: string | null;
  printify_artwork_id: string | null;
  canTransferArtwork: boolean;
  canCreatePrintifyOrder: boolean;
  canAuthorizeProduction: boolean;
  production_authorized_at: string | null;
  production_authorization_started_at: string | null;
  fulfillment_submitted_at: string | null;
  fulfillment_error: string | null;
  printify_order_id: string | null;
  printify_status: string | null;
  tracking_synced_at: string | null;
  tracking_sync_error: string | null;
  printify_shipments: { carrier: string | null; tracking_number: string | null; tracking_url: string | null; delivered_at: string | null }[];
  printify_fulfilled_at: string | null;
  printify_production_at: string | null;
  tracking_number: string | null;
  shipping_carrier: string | null;
  shipping: Shipping | null;
  printify_product_id?: string | null;
  product_creation_status?: string;
  product_creation_error?: string | null;
  printify_shipping_method?: number | null;
  printify_production_cost_cents?: number | null;
  printify_shipping_cost_cents?: number | null;
  printify_tax_cents?: number | null;
  printify_total_cost_cents?: number | null;
  maxFulfillmentCostCents?: number | null;
};

const buttonStyle = {
  background: "#BFD3E3",
  border: "none",
  borderRadius: 10,
  padding: "14px 22px",
  cursor: "pointer",
  fontWeight: "bold" as const,
};

const panelStyle = {
  background: "#FFFFFF",
  padding: 25,
  borderRadius: 16,
  marginTop: 25,
  border: "1px solid #DDD5CC",
};

async function authorizedRequest(path: string) {
  const { data } = await supabase.auth.getSession();

  if (!data.session) {
    throw new Error("Please sign in to your owner account.");
  }

  const response = await fetch(path, {
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
    },
    cache: "no-store",
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Request failed.");
  }

  // Only after a successful owner-authorized API request: exclude this
  // browser from anonymous Creative Studio activity counters on future visits.
  try { window.localStorage.setItem(STUDIO_OWNER_OPTOUT_KEY, "1"); } catch {}
  return result;
}

type PoloBlackSizeCost={
 size:string;variantId:number|null;option:string|null;
 printPosition:string|null;printMethod:string|null;
 exactSwiftPODManufacturingCostCents:number|null;
 economyUSShippingCents:number|null;standardUSShippingCents:number|null;
 modelContributionAt2499Cents:number|null;
 minimumRetailForFiveDollarContributionCents:number|null;
 verifiedForCostReview:boolean;costVerificationStatus:string;
 blockingPrintLayoutReasons:string[];
};
type ApparelReview = {
 blackPoloSizes?:PoloBlackSizeCost[];
 poloCostSource?:string;poloReferenceRetailCents?:number;
 index:number;title:string;brand?:string;providerName?:string;
 variantId?:number;variantName?:string;decorationMethod?:string;
 printArea?:{position:string;width:number;height:number};
 productionCostCents?:number|null;shippingCents?:number;
 catalogStartingCostCents?:number;illustrativeStartingPriceCents?:number|null;
 proposedRetailCents?:number|null;modeledContributionCents?:number|null;
 estimatedCardFeeCents?:number|null;
 planningRetailCents?:number|null;maxActualManufacturingCostCents?:number|null;
 pricingBasis?:string;
 status:string;note?:string;error?:string;retailPriceApproved?:boolean;
 costDiagnosis?:string;shopSupplierProductCount?:number;
 shopVariantProductCount?:number;shopMatchingPrintAreaCount?:number;
 printAreaDiagnostics?:Array<{
   privateRecord:boolean;reason:string;
   expectedPrintPosition:string;expectedDecorationMethod:string;
   matchingAreaGroupCount:number;
   recordedPlaceholders:Array<{
     position:string;decorationMethod:string;imageCount:number;identifiableImageCount:number
   }>;
   supplierCostSeenButNotVerifiedCents:number[];
 }>;
 variantCoverage?:{
   availableVariants:number;printableVariants:number;
   usShippingVerifiedVariants:number;exactCostVerifiedVariants:number;
   withinPlanningPriceVariants:number;overPlanningPriceVariants:number;
   conflictingCostVariants:number;embroideryVariants:number;
   printedShippableVariants:number;verifiedPrintedVariants:number;
   highestVerifiedManufacturingCostCents:number|null;
   minimumUniformRetailForVerifiedPrintedOptionsCents:number|null;
   uniformRetailForAllPrintedOptionsCents:number|null;
   examplesOverPlan:Array<{variantId:number;option:string;
     exactManufacturingCostCents:number;minimumRetailCents:number|null}>;
   examplesMissingExactCosts:Array<{variantId:number;option:string;
     maxAllowedManufacturingCostCents:number|null}>;
 };
};
type PrivateBabyCostOption={
  variantId:number;option:string;costCents:number|null;
  usShippingCents:number;planningPriceCents:number|null;
  maxAllowedManufacturingCostCents:number|null;
  modeledContributionCents:number|null;decorationMethod:string;
  printPosition:string;status:string;
};
type PrivateBabyBatch={
  index:number;title:string;part:number;partsTotal?:number;
  totalShippableVariants?:number;processed?:number;
  exactCostVerified?:number;withinTarget?:number;overTarget?:number;
  embroideryHold?:number;hiddenTemplateCreated?:boolean;
  hiddenTemplateVerified?:boolean;variants?:PrivateBabyCostOption[];
  status?:string;error?:string;reason?:string;
};
export default function AdminPage() {
  const [neckFixBusy,setNeckFixBusy]=useState(false);
  const [neckFixStatus,setNeckFixStatus]=useState("");
  const [babyPrepBusy,setBabyPrepBusy]=useState(false);
  const [babyPrepStatus,setBabyPrepStatus]=useState("");
  const [babyPrepResults,setBabyPrepResults]=useState<PrivateBabyBatch[]>([]);
  const [babyPrepCopied,setBabyPrepCopied]=useState(false);
  const [babyActivationBusy,setBabyActivationBusy]=useState(false);
  const [babyActivationReport,setBabyActivationReport]=useState("");
  const [babyPathAuditBusy,setBabyPathAuditBusy]=useState(false);
  const [babyPathAuditRows,setBabyPathAuditRows]=useState<Array<{
    title:string;variantId:number;status:"PASS"|"HOLD";
    priceCents:number;shippingMethod:string;reason:string;editorUrl:string;
  }>>([]);
  const [babyPathAuditSummary,setBabyPathAuditSummary]=useState("");
  const [apparelReviewBusy,setApparelReviewBusy]=useState(false);
  const [apparelReviewStatus,setApparelReviewStatus]=useState("");
  const [apparelReviewRows,setApparelReviewRows]=useState<ApparelReview[]>([]);
  const [apparelReviewCopied,setApparelReviewCopied]=useState(false);
  async function checkBabyKidsCosts(){
    if(apparelReviewBusy)return;
    setApparelReviewBusy(true);
    setApparelReviewRows([]);
    setApparelReviewCopied(false);
    setApparelReviewStatus("Checking 15 Baby & Kids styles. Read-only supplier and shop cost verification.");
    const collected:ApparelReview[]=[];
    try{
      for(const offset of [0,3,6,9,12]){
        const answer=await authorizedRequest(
          "/api/admin/apparel-cost-readiness?offset="+offset);
        if(answer.readOnly!==true||answer.ownerOnly!==true||
          answer.offset!==offset||answer.total!==15||
          !Array.isArray(answer.results)||answer.results.length!==3)
          throw new Error("Unexpected supplier review response. No costs were approved.");
        collected.push(...answer.results);
        setApparelReviewRows([...collected]);
        setApparelReviewStatus("Reviewed "+collected.length+" of 15 styles.");
      }
      const verified=collected.filter(x=>
        x.status==="COST_VERIFIED_PRICE_PROPOSED").length;
      const variantTotal=collected.reduce((n,x)=>n+
        (x.variantCoverage?.usShippingVerifiedVariants??0),0);
      const costsFound=collected.reduce((n,x)=>n+
        (x.variantCoverage?.exactCostVerifiedVariants??0),0);
      const printed=collected.reduce((n,x)=>n+
        (x.variantCoverage?.printedShippableVariants??0),0);
      const printedVerified=collected.reduce((n,x)=>n+
        (x.variantCoverage?.verifiedPrintedVariants??0),0);
      setApparelReviewStatus(
        "Review complete. "+verified+" selected SKU costs verified; "+
        printedVerified+" of "+printed+" printable (non-embroidery) options"+
        " have exact Printify manufacturing costs. "+
        (costsFound-printedVerified)+" embroidery-only cost records are excluded. "+
        "No prices are yet approved for customer checkout."
      );
    }catch(error){
      setApparelReviewStatus(
        (error instanceof Error?error.message:"Cost lookup failed.")+
        " "+collected.length+" styles completed; all customer sales remain unchanged."
      );
    }finally{setApparelReviewBusy(false);}
  }
  // Explicit owner action only: creates unpublished DO NOT PRINT Printify cost
  // records, at most 90 exact size/color variants per record.
  async function prepareBabyKidsPrivateCosts(){
    if(babyPrepBusy||apparelReviewBusy)return;
    if(!window.confirm(
      "Prepare private DO NOT PRINT Printify cost records for 15 Baby & Kids styles? "+
      "These are unpublished supplier records (up to 90 variants each). "+
      "No customer checkout, orders, payments, or manufacturing will be started."
    ))return;
    setBabyPrepBusy(true);
    setBabyPrepStatus("Starting private Printify cost-only preparation...");
    setBabyPrepResults([]);
    setBabyPrepCopied(false);
    const gathered:PrivateBabyBatch[]=[];
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw new Error("Sign in as the NOVÉA owner.");
      let complete=0;
      for(let index=0;index<15;index++){
        let part=0;
        for(let attempt=0;attempt<10;attempt++){
          let answer:PrivateBabyBatch;
          try{
            const response=await fetch("/api/admin/apparel-cost-readiness",{
              method:"POST",headers:{
                "Authorization":"Bearer "+session.access_token,
                "Content-Type":"application/json"
              },
              body:JSON.stringify({
                confirmed:"prepare_private_baby_kids_costs_only",
                index,part
              }),
              cache:"no-store"
            });
            answer=await response.json() as PrivateBabyBatch;
            if(!response.ok||answer.index!==index||answer.part!==part||
              !Array.isArray(answer.variants))
              throw new Error(answer.error??"Supplier cost record was not verified.");
            if(answer.status==="EXCLUDED_EMBROIDERY_NOT_OFFERED"){
              gathered.push(answer);
              setBabyPrepResults([...gathered]);
              break;
            }
            if(answer.hiddenTemplateVerified!==true)
              throw new Error(answer.error??"Private supplier cost record was not verified.");
            gathered.push(answer);
            setBabyPrepResults([...gathered]);
            setBabyPrepStatus("Prepared "+(complete+1)+
              " of 15 styles; "+gathered.reduce((n,x)=>n+(x.exactCostVerified??0),0)+
              " exact size/color costs found so far.");
            if((answer.partsTotal??0)<=part+1)break;
            part++;
          }catch(error){
            gathered.push({index,part,title:"Baby & Kids style "+(index+1),
              status:"HOLD",error:error instanceof Error?error.message:
                "Printify supplier cost request failed."});
            setBabyPrepResults([...gathered]);
            setBabyPrepStatus("A supplier cost batch was blocked. Continuing other styles...");
            break;
          }
        }
        complete++;
      }
      const exact=gathered.reduce((n,x)=>n+(x.exactCostVerified??0),0);
      const blocked=gathered.filter(x=>x.status==="HOLD").length;
      setBabyPrepStatus("Private cost preparation complete: "+exact+
        " exact variant costs obtained; "+blocked+
        " blocked batches. Nothing approved for checkout. "+
        "Run the read-only review below for the updated price coverage.");
      // Refresh the standard report using the new shop cost records.
      void checkBabyKidsCosts();
    }catch(error){
      setBabyPrepStatus((error instanceof Error?error.message:
        "Private supplier review stopped.")+
        " No purchases or production were started.");
    }finally{setBabyPrepBusy(false);}
  }
  // Owner-controlled private Printify cost-template correction only.
  // Never run from a passive page view, GET audit, or customer flow.
  async function clearPrivateNeckArtwork(){
    if(neckFixBusy||babyPrepBusy||apparelReviewBusy)return;
    if(!window.confirm(
      "Remove extra neck artwork from the THREE unpublished DO NOT PRINT "+
      "Baby & Kids supplier cost records only? The original selected front "+
      "test artwork stays in place. Printify may reject a removal. "+
      "No products are published; no orders, payments or manufacturing."
    ))return;
    setNeckFixBusy(true);
    setNeckFixStatus("Checking three unpublished supplier cost records...");
    const results:string[]=[];
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw new Error("NOVÉA owner sign-in required.");
      for(const [index,title] of [
        [1,"Youth Jersey Long Sleeve Tee"],
        [13,"Youth DryBlend T-Shirt"]
      ] as const){
        try{
          const response=await fetch("/api/admin/apparel-cost-readiness",{
            method:"POST",headers:{
              Authorization:"Bearer "+session.access_token,
              "Content-Type":"application/json"
            },
            body:JSON.stringify({
              confirmed:"remove_neck_from_private_cost_templates_only",
              index,part:0
            }),
            cache:"no-store"
          });
          const result=await response.json();
          if(!response.ok||result.neckArtworkCleared!==true||
             result.hiddenTemplateVerified!==true||
             result.index!==index)
            throw new Error(result.error??
              "Neck print remains or supplier cost still unverified.");
          results.push(title+": "+result.exactCostVerified+
            "/"+result.processed+" private supplier costs verified.");
        }catch(error){
          results.push(title+": HOLD — "+(error instanceof Error?
            error.message:"Supplier declined the private correction."));
        }
        setNeckFixStatus(results.join("\n"));
      }
      // Recheck from scratch; no supplier record is considered sellable.
      await checkBabyKidsCosts();
      setNeckFixStatus(results.join("\n")+
        "\nAll customer checkout and retail prices unchanged.");
    }catch(error){
      setNeckFixStatus((error instanceof Error?error.message:
        "Private supplier correction was blocked.")+
        "\nNo orders, payments or manufacturing started.");
    }finally{setNeckFixBusy(false);}
  }
  function privateBabyReportText(){
    const money=(n:number|null|undefined)=>typeof n==="number"?
      "$"+(n/100).toFixed(2):"Not verified";
    return [
      "NOVÉA — PRIVATE BABY & KIDS EXACT SUPPLIER COST PREPARATION",
      "Unpublished DO NOT PRINT supplier templates only. No customer orders, charges, manufacturing, or checkout approval.",
      ...babyPrepResults.map(r=>[
        r.title+" | Cost batch "+(r.part+1)+"/"+(r.partsTotal??"?"),
        "Supplier cost verified: "+(r.exactCostVerified??0)+"/"+(r.processed??0)+
          " | within planned price: "+(r.withinTarget??0)+
          " | above plan: "+(r.overTarget??0)+
          " | embroidery hold: "+(r.embroideryHold??0),
        "Internal record: "+(r.hiddenTemplateVerified?
          (r.hiddenTemplateCreated?"CREATED PRIVATE":"EXISTING PRIVATE"):
          "NOT VERIFIED"),
        ...(r.error?["HOLD reason: "+r.error]:[]),
        ...(r.reason?["Excluded: "+r.reason]:[]),
        ...(r.variants??[]).map(v=>
          "SKU "+v.variantId+" "+v.option+" | exact cost "+money(v.costCents)+
          " | US basic shipping "+money(v.usShippingCents)+
          " | retail plan "+money(v.planningPriceCents)+
          " | manufacturing ceiling "+money(v.maxAllowedManufacturingCostCents)+
          " | modeled contribution "+money(v.modeledContributionCents)+
          " | print "+v.printPosition+"/"+v.decorationMethod+
          " | "+v.status)
      ].join("\n"))
    ].join("\n\n");
  }
  async function activateYouthLightCottonOnly(){
    if(babyActivationBusy||apparelReviewBusy||neckFixBusy)return;
    if(!window.confirm(
      "Check and activate ONLY Youth Light Cotton Tee (Black / XS) at "+
      "the UNCHANGED $25.99 retail, with free basic U.S. shipping. "+
      "The extra supplier shipping is absorbed only if the exact manufacturing "+
      "cost and maximum U.S. economy shipping preserve at least $5 after fees. "+
      "No orders, charges or production."
    ))return;
    setBabyActivationBusy(true);
    setBabyActivationReport("Checking Youth Light Cotton Tee: exact supplier costs and shipping...");
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw new Error("NOVÉA owner sign-in required.");
      const response=await fetch("/api/admin/activate-baby-kids",{
        method:"POST",
        headers:{"Content-Type":"application/json",
          Authorization:"Bearer "+session.access_token},
        body:JSON.stringify({
          confirmed:"activate_verified_youth_light_cotton_only",
          expectedStyles:11,offset:3
        }),
        cache:"no-store"
      });
      const result=await response.json();
      if(!response.ok||!Array.isArray(result.results)||
         result.results.length!==1||
         result.results[0].title!=="Youth Light Cotton Tee"||
         result.results[0].variantId!==164633)
         throw new Error(result.error??"The selected supplier review did not complete.");
      const item=result.results[0] as {status:string;reason?:string};
      setBabyActivationReport("Youth Light Cotton Tee: "+item.status.toUpperCase()+
        (item.reason?" — "+item.reason:"")+
        "\nCustomer price unchanged at $25.99. No orders placed."+
        "\nOther 10 active Baby & Kids styles unchanged.");
    }catch(error){
      setBabyActivationReport("Youth Light Cotton Tee: HOLD — "+
        (error instanceof Error?error.message:"Supplier review unavailable.")+
        "\nAll existing customer products unchanged.");
    }finally{setBabyActivationBusy(false);}
  }
  /**
   * LIVE, READ-ONLY storefront pathway check. These are the SAME public
   * endpoints used by the shopper product card and in-editor printer:
   * /api/merch-availability and /api/baby-kids/catalog.
   * No auth-protected artwork upload, Stripe session, payment, or supplier
   * product/order is created. Run two SKUs at a time to avoid Printify bursts.
   */
  async function verifyBabyKidsCustomerPath(){
    if(babyPathAuditBusy||babyActivationBusy||apparelReviewBusy)return;
    setBabyPathAuditBusy(true);
    setBabyPathAuditRows([]);
    setBabyPathAuditSummary("Checking 11 live product and editor paths. Read-only.");
    const rows:Array<{
      title:string;variantId:number;status:"PASS"|"HOLD";
      priceCents:number;shippingMethod:string;reason:string;editorUrl:string;
    }>=[];
    const normalized=(v:string)=>v.toLowerCase().replace(/[()]/g,"")
      .split("/").map(x=>x.trim().replace(/\s+/g," ")).sort().join("|");
    try{
      const editorResponse=await fetch(
        "/creative-studio/products/editor?variant=61430",{cache:"no-store"});
      if(!editorResponse.ok||
        !(editorResponse.headers.get("content-type")??"").includes("text/html"))
        throw new Error("Creative Studio product editor page is unavailable.");
      // Each pair is concurrent; the pairs are sequential to limit
      // independent Printify catalog and exact supplier calls.
      for(let i=0;i<BABY_KIDS_SALE_OPTIONS.length;i+=2){
        const pair=await Promise.all(BABY_KIDS_SALE_OPTIONS.slice(i,i+2).map(
          async option=>{
            const editorUrl="/creative-studio/products/editor?variant="+
              option.variantId+"&babyStyle="+option.style;
            const result={
              title:option.title,variantId:option.variantId,
              status:"HOLD" as "PASS"|"HOLD",priceCents:option.retailCents,
              shippingMethod:"",reason:"",editorUrl
            };
            try{
              const [stockResponse,designResponse]=await Promise.all([
                fetch("/api/merch-availability?variantId="+option.variantId,
                  {cache:"no-store"}),
                fetch("/api/baby-kids/catalog?style="+option.style,
                  {cache:"no-store"})
              ]);
              if(!stockResponse.ok||!designResponse.ok)
                throw new Error("Live price or printer's editor dimensions are unavailable.");
              const [stock,design]=await Promise.all([
                stockResponse.json(),designResponse.json()
              ]);
              if(stock.available!==true||stock.variantId!==option.variantId||
                stock.includedBasicUSShipping!==true||
                stock.itemPriceCents!==option.retailCents||
                !["economy","standard"].includes(stock.shippingMethod))
                throw new Error("Exact live SKU, included shipping or .99 retail verification failed.");
              if(design.style!==option.style||design.title!==option.title||
                design.blueprintId!==option.blueprintId||
                design.providerId!==option.providerId||
                !Array.isArray(design.variants))
                throw new Error("Product editor's real supplier catalog did not match.");
              const matched=design.variants.filter((v:{
                variantId:number;option:string;width:number;height:number;
                position:string;decorationMethod:string;
              })=>v.variantId===option.variantId);
              if(matched.length!==1||
                normalized(matched[0].option)!==normalized(option.option)||
                !Number.isSafeInteger(matched[0].width)||
                !Number.isSafeInteger(matched[0].height)||
                matched[0].width<100||matched[0].height<100||
                !["dtg","dtf"].includes(matched[0].decorationMethod)||
                !matched[0].position||
                typeof design.sourceImage!=="string"||
                !design.sourceImage.startsWith("https://images.printify.com/"))
                throw new Error("Exact size/color, artwork dimensions or real supplier image missing.");
              result.status="PASS";result.shippingMethod=stock.shippingMethod;
              result.reason="Live product price and checkout eligibility, printer size/color, full-resolution print area, official photo and editor route verified. Payment not attempted.";
            }catch(err){
              result.reason=err instanceof Error?err.message:
                "One or more live customer prerequisites could not be verified.";
            }
            return result;
          }
        ));
        rows.push(...pair);
        setBabyPathAuditRows([...rows]);
        setBabyPathAuditSummary(rows.length+" of 11 paths checked; "+
          rows.filter(r=>r.status==="PASS").length+" passing.");
      }
      setBabyPathAuditSummary(rows.filter(r=>r.status==="PASS").length+
        " of 11 live customer product/editor paths PASS. "+
        "Read-only: signed-in artwork upload, Stripe session creation, "+
        "payment and Printify production are NOT tested.");
    }catch(err){
      setBabyPathAuditSummary("Customer path audit could not complete: "+
        (err instanceof Error?err.message:"Editor unreachable."));
    }finally{setBabyPathAuditBusy(false);}
  }
  async function activateVerifiedBabyKids(){
    if(babyActivationBusy||apparelReviewBusy||neckFixBusy)return;
    if(!window.confirm(
      "Enable real customer checkout for the eleven exact approved Baby & Kids "+
      "size/color variants at existing planned .99 retail prices, with basic "+
      "U.S. shipping included and manual fulfillment? The three neck-print "+
      "styles, embroidery, and all other unapproved variants remain OFF. "+
      "This creates active NOVÉA store registrations but no orders or charges."
    ))return;
    setBabyActivationBusy(true);
    const lines:string[]=[];
    let verified=0;
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw new Error("Sign in as NOVÉA owner.");
      for(let offset=0;offset<11;offset+=2){
        const response=await fetch("/api/admin/activate-baby-kids",{
          method:"POST",headers:{"Content-Type":"application/json",
            Authorization:"Bearer "+session.access_token},
          body:JSON.stringify({
            confirmed:"activate_11_reviewed_baby_kids_us_supplier_skus",
            expectedStyles:11,offset
          }),
          cache:"no-store"
        });
        const result=await response.json();
        if(!response.ok||!Array.isArray(result.results))
          throw new Error(result.error??"Baby & Kids activation batch could not be verified.");
        for(const item of result.results as Array<{
          title:string;variantId:number;status:string;reason?:string
        }>){
          if(item.status==="activated"||item.status==="already_active")verified++;
          lines.push(item.title+": "+item.status.toUpperCase()+
            (item.reason?" — "+item.reason:""));
        }
        setBabyActivationReport(lines.join("\n"));
      }
      setBabyActivationReport(lines.join("\n")+
        "\n"+verified+" of 11 exact size/color SKUs registered ACTIVE."+
        "\nOnly live supplier-verified options can take payment. No orders placed.");
    }catch(error){
      setBabyActivationReport(lines.join("\n")+
        "\nACTIVATION STOPPED: "+(error instanceof Error?error.message:
          "Owner activation unavailable."));
    }finally{setBabyActivationBusy(false);}
  }
  function apparelReportText(){
    const money=(c:number|null|undefined)=>typeof c==="number"?
      "$"+(c/100).toFixed(2):"Not verified";
    return [
      "NOVÉA — PRIVATE BABY & KIDS SUPPLIER COST REVIEW",
      "Read-only. No customer checkout, supplier products or charges changed.",
      ...apparelReviewRows.map(r=>[
        r.title+" | "+(r.providerName??"Provider not verified"),
        "Variant "+(r.variantId??"unknown")+" "+(r.variantName??""),
        "Cost "+money(r.productionCostCents)+" | USA shipping "+money(r.shippingCents),
        "EXACT-COST retail proposal "+money(r.proposedRetailCents)+
          " | status "+r.status,
        "Owner PLANNING retail (not approved): "+money(r.planningRetailCents),
        "Maximum allowable exact manufacturing cost for that plan: "+
          money(r.maxActualManufacturingCostCents),
        "Starting catalog cost (NOT exact): "+money(r.catalogStartingCostCents),
        "Cost verification: "+(r.costDiagnosis??"Supplier review incomplete"),
        ...(r.blackPoloSizes?.length?[
          "SWIFTPOD BLACK POLO — EXACT SIZE-BY-SIZE API COMPARISON",
          "Uses SwiftPOD only, blueprint 1947 / print provider 39; this is not the lowest-price Printify Choice quote or a Premium quote.",
          "Owner retail PLAN: $24.99 shipping included; minimum modeled contribution: $5; no retail prices approved.",
          ...(r.blackPoloSizes??[]).map(x=>
            "Black / "+x.size+" | variant "+(x.variantId??"not found")+
            " | exact Printify manufacturing: "+money(x.exactSwiftPODManufacturingCostCents)+
            " | economy US shipping: "+money(x.economyUSShippingCents)+
            " | standard US shipping: "+money(x.standardUSShippingCents)+
            " | contribution at $24.99: "+money(x.modelContributionAt2499Cents)+
            " | minimum retail meeting $5 target: "+
              money(x.minimumRetailForFiveDollarContributionCents)+
            " | print: "+(x.printPosition??"unknown")+"/"+(x.printMethod??"unknown")+
            " | "+x.costVerificationStatus+
            (x.blockingPrintLayoutReasons?.length?
              " | layout hold: "+x.blockingPrintLayoutReasons.join("; "):""))
        ]:[]),
        ...(r.printAreaDiagnostics??[]).map((d,i)=>[
          "Supplier record "+(i+1)+": "+(d.privateRecord?
            "PRIVATE DO NOT PRINT":"OTHER SHOP RECORD"),
          "Exact mismatch: "+d.reason,
          "Expected front print: "+d.expectedPrintPosition+" / "+d.expectedDecorationMethod,
          "Supplier full-record layout groups for selected SKU: "+d.matchingAreaGroupCount,
          ...(d.recordedPlaceholders??[]).map((p,k)=>
            "Supplier area "+(k+1)+": "+p.position+" / "+p.decorationMethod+
            " | artwork placements "+p.imageCount+
            " | identifiable artwork "+p.identifiableImageCount),
          "Raw manufacturing costs present in supplier record but NOT VERIFIED for this layout: "+
            (d.supplierCostSeenButNotVerifiedCents?.length?
              d.supplierCostSeenButNotVerifiedCents.map(money).join(", "):
              "Not present")
        ].join("\n")),
        "All size/color cost coverage: "+
          (r.variantCoverage?
            (r.variantCoverage.exactCostVerifiedVariants+" / "+
             r.variantCoverage.usShippingVerifiedVariants+
             " shippable options have exact manufacturing costs; "+
             r.variantCoverage.withinPlanningPriceVariants+" within planned price; "+
             r.variantCoverage.overPlanningPriceVariants+" over planned price; "+
             r.variantCoverage.conflictingCostVariants+" conflicting quotes."):"Not checked"),
        "Printed options verified: "+(r.variantCoverage?
          r.variantCoverage.verifiedPrintedVariants+" / "+
          r.variantCoverage.printedShippableVariants:"Not checked")+
          " | embroidery options excluded",
        "Lowest uniform .99 retail for ALL verified printed size/color options: "+
          money(r.variantCoverage?.uniformRetailForAllPrintedOptionsCents),
        "Highest verified manufacturing cost: "+
          money(r.variantCoverage?.highestVerifiedManufacturingCostCents),
        "Highest minimum retail from verified printed options (not approved): "+
          money(r.variantCoverage?.minimumUniformRetailForVerifiedPrintedOptionsCents),
        ...(r.variantCoverage?.examplesOverPlan??[]).map(x=>
          "Above planning price: SKU "+x.variantId+" "+x.option+
          " | exact manufacturing "+money(x.exactManufacturingCostCents)+
          " | lowest retail for $5 modeled contribution "+money(x.minimumRetailCents)),
        ...(r.variantCoverage?.examplesMissingExactCosts??[]).map(x=>
          "Needs exact Printify cost: SKU "+x.variantId+" "+x.option+
          " | maximum allowed at planning price "+money(x.maxAllowedManufacturingCostCents)),
      ].join("\n"))
    ].join("\n\n");
  }
  const [twoSidedActivationLoading,setTwoSidedActivationLoading]=useState(false);
  const [twoSidedActivationResult,setTwoSidedActivationResult]=useState("");
  async function activateTwoSidedCeramic(){
    if(twoSidedActivationLoading)return;
    if(!window.confirm("Activate four TWO-SIDED ceramic ornaments at $21.99 each, including basic US shipping? The same approved design prints front and back. No purchase or manufacturing occurs."))return;
    setTwoSidedActivationLoading(true);setTwoSidedActivationResult("");
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw new Error("Please sign in as the NOVÉA owner.");
      const r=await fetch("/api/admin/activate-two-sided-ceramic",{
        method:"POST",headers:{Authorization:"Bearer "+session.access_token,
        "Content-Type":"application/json"},
        body:JSON.stringify({confirmed:true,priceCents:2199,variants:[111546,111547,111548,111549],
          sameArtworkBothSides:true,noSupplierOrder:true}),
        cache:"no-store"
      });
      const result=await r.json();
      if(!r.ok)throw new Error(result.error||"Could not register the two-sided ceramic ornaments.");
      if(result.success!==true||result.activatedVariants!==4)
        throw new Error("Registration has not been verified.");
      setTwoSidedActivationResult("SUCCESS: Two-sided ceramic ornaments registered. 4 shapes — Circle, Heart, Oval, Star — $21.99 with basic US shipping. "+
        "New products: "+result.newProducts+". No payment or manufacturing. Live checkout still checks the exact supplier.");
    }catch(e){setTwoSidedActivationResult("ACTIVATION NEEDS ATTENTION: "+(e instanceof Error?e.message:"Unavailable"))}
    finally{setTwoSidedActivationLoading(false)}
  }
  const [ceramicCostLoading,setCeramicCostLoading]=useState(false);
  const [ceramicCostResult,setCeramicCostResult]=useState("");
  async function reviewCeramicSwitch(){
    if(ceramicCostLoading)return;
    if(!window.confirm("Review the four two-sided ceramic ornament shapes and U.S. shipping? This may create one HIDDEN DO NOT PRINT cost-review template, but no purchase or customer order."))return;
    setCeramicCostLoading(true);setCeramicCostResult("");
    try{
      const {data}=await supabase.auth.getSession();
      if(!data.session?.access_token)throw new Error("Please sign in as the NOVÉA owner.");
      const response=await fetch("/api/admin/review-two-sided-ceramic",{
        method:"POST",headers:{Authorization:"Bearer "+data.session.access_token,
          "Content-Type":"application/json"},
        body:JSON.stringify({confirmNoPurchaseReview:true}),cache:"no-store"
      });
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Ceramic two-sided price review is unavailable.");
      const rows=(result.variants??[]).map((x:{
        shape:string;variantId:number;option:string;productionCostCents:number;
        basicUSShippingCents:number;minimumRetailDollars:string;printPositions:string[];
        printWidth:number;printHeight:number;shippingMethod:string
      })=>[x.shape+" — "+x.option,"Variant "+x.variantId,
        "Print "+x.printPositions.join("+")+" "+x.printWidth+"×"+x.printHeight,
        "Cost $"+(x.productionCostCents/100).toFixed(2),
        "US shipping $"+(x.basicUSShippingCents/100).toFixed(2)+" ("+x.shippingMethod+")",
        "Minimum shipping-included retail "+x.minimumRetailDollars].join(" | "));
      setCeramicCostResult([
        result.status,"Four shapes verified: "+result.allFourShapesVerified,
        "Blueprint "+result.blueprintId+" / Print provider "+result.providerId,
        ...rows,
        "NO CUSTOMER CHARGE / NO MANUFACTURING. Not yet offered for purchase.",
        "All four approved $21.99 options can be registered with the activation button in this panel."
      ].join("\n"));
    }catch(e){setCeramicCostResult("Ceramic switch review: "+(e instanceof Error?e.message:"Unavailable"))}
    finally{setCeramicCostLoading(false)}
  }
  const [specialtyActivationLoading,setSpecialtyActivationLoading]=useState(false);
  const [specialtyActivationResult,setSpecialtyActivationResult]=useState("");
  async function activateSpecialtyProducts(){
    if(specialtyActivationLoading)return;
    setSpecialtyActivationLoading(true);setSpecialtyActivationResult("");
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session)throw new Error("Sign in as the verified NOVÉA owner.");
      const response=await fetch("/api/admin/activate-specialty-merch",{
        method:"POST",headers:{Authorization:"Bearer "+session.access_token,
          "Content-Type":"application/json"},cache:"no-store",
        body:JSON.stringify({confirmed:true,expectedStyles:14,expectedVariants:67,
          sameArtworkBothSides:true,engravingMonochromeAcknowledged:true})
      });
      const data=await response.json();
      if(!response.ok||data.success!==true)
        throw new Error(data.error||"Specialty registration needs review.");
      setSpecialtyActivationResult(
        "SUCCESS: "+data.activatedStyles+" styles / "+data.eligibleVariants+
        " variants registered. Newly created: "+data.registered+
        "; already active: "+data.alreadyActive+
        ". Each purchase still requires current supplier verification and manual fulfillment.");
    }catch(err){setSpecialtyActivationResult(err instanceof Error?err.message:
      "Product registration did not complete.");}
    finally{setSpecialtyActivationLoading(false);}
  }
  const [specialtyPricingLoading,setSpecialtyPricingLoading]=useState(false);
  const [specialtyPricingProgress,setSpecialtyPricingProgress]=useState("");
  const [specialtyPricingReport,setSpecialtyPricingReport]=useState("");
  async function prepareSpecialtyPrices(){
    if(specialtyPricingLoading)return;
    setSpecialtyPricingLoading(true);
    setSpecialtyPricingReport("");
    const report:string[]=[];
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session)throw new Error("Sign in to your owner account.");
      for(let offset=0;offset<14;offset+=2){
        setSpecialtyPricingProgress("Reviewing supplier costs for "+
          Math.min(offset+2,14)+" of 14 styles…");
        const response=await fetch("/api/admin/prepare-specialty-cost-templates",{
          method:"POST",
          headers:{Authorization:"Bearer "+session.access_token,
            "Content-Type":"application/json"},
          cache:"no-store",body:JSON.stringify({confirmed:true,offset})
        });
        const data=await response.json();
        if(!response.ok)throw new Error(data.error||
          "Could not check Printify's current manufacturing costs.");
        for(const item of data.items as Array<{
          title:string;status:string;error?:string;variantCount?:number;
          rows?:Array<{variantId:number;option:string;
            productionCostCents:number|null;usShippingCents:number;
            proposedTotalCents:number|null;shippingMethod:string;
            printWidth:number;printHeight:number;printPositions:string[]}>;
        }>){
          report.push(item.title+" | "+item.status+
            (item.error?" | "+item.error:""));
          for(const v of item.rows??[]){
            const dollars=(n:number|null)=>n===null?"NOT VERIFIED":
              "$"+(n/100).toFixed(2);
            report.push("  "+v.variantId+" | "+v.option+" | Production "+
              dollars(v.productionCostCents)+" | "+v.shippingMethod+
              " US ship "+dollars(v.usShippingCents)+" | Proposed retail "+
              dollars(v.proposedTotalCents)+" incl. basic US shipping"+
              " | "+v.printPositions.join("+")+" "+
              v.printWidth+"×"+v.printHeight);
          }
          report.push("");
        }
        setSpecialtyPricingReport(report.join("\n"));
      }
      report.push("Proposals are NOT live prices or approved checkouts.");
      report.push("Hidden Printify cost-review templates are NOT customer products.");
      report.push("No orders, customer payments, production or shipping were created.");
      setSpecialtyPricingReport(report.join("\n"));
      setSpecialtyPricingProgress("Supplier cost review finished.");
    }catch(err){
      setSpecialtyPricingProgress(err instanceof Error?err.message:
        "Cost verification requires review.");
    }finally{setSpecialtyPricingLoading(false);}
  }
  const [newStyleAuditLoading,setNewStyleAuditLoading]=useState(false);
  const [newStyleAuditProgress,setNewStyleAuditProgress]=useState("");
  const [newStyleAuditReport,setNewStyleAuditReport]=useState("");
  async function auditNewOrnamentsAndMousePads(){
    if(newStyleAuditLoading)return;
    setNewStyleAuditLoading(true);
    setNewStyleAuditReport("");
    setNewStyleAuditProgress("Checking the 14 new ornament and mouse-pad styles…");
    const lines:string[]=[];
    try{
      for(let offset=0;offset<14;offset+=2){
        const result=await authorizedRequest(
          "/api/admin/ornament-mousepad-audit?offset="+offset);
        if(result.readOnly!==true||!Array.isArray(result.results))
          throw new Error("Unexpected supplier verification response.");
        for(const product of result.results as Array<{
          title:string;status:string;blueprintId:number;checkoutEnabled:boolean;
          candidates:Array<{providerName:string;providerId:number;
            usShippableVariants:number;printableVariants:number;
            samples:Array<{variantId:number;option:string;
              printWidth:number;printHeight:number;basicUSShippingCents:number;
              shippingMethod:string}>}>;
        }>){
          lines.push(product.title+" | "+product.status);
          if(product.candidates.length){
            const best=product.candidates[0];
            lines.push("  Supplier: "+best.providerName+" (ID "+best.providerId+")"+
              " | Printable: "+best.printableVariants+
              " | US shippable: "+best.usShippableVariants);
            for(const v of best.samples.slice(0,3))
              lines.push("  Variant "+v.variantId+" | "+v.option+
                " | print "+v.printWidth+"×"+v.printHeight+
                " | "+v.shippingMethod+" US shipping $"+
                (v.basicUSShippingCents/100).toFixed(2));
          }
          lines.push("");
        }
        setNewStyleAuditReport(lines.join("\n"));
        setNewStyleAuditProgress(
          "Reviewed "+Math.min(offset+2,14)+" of 14 newer styles.");
      }
      lines.push("Supplier candidates are NOT authorized merchandise listings.");
      lines.push("Remaining: approve exact variants, costs, prices, artwork areas, "+
        "Printify templates, product registration and fulfillment.");
      lines.push("This review did not create a purchase, supplier order or manufacturing charge.");
      setNewStyleAuditReport(lines.join("\n"));
      setNewStyleAuditProgress("Read-only supplier review complete.");
    }catch(err){
      setNewStyleAuditProgress(err instanceof Error?err.message:
        "Supplier verification did not complete.");
    }finally{
      setNewStyleAuditLoading(false);
    }
  }
  const [expansionLoading,setExpansionLoading]=useState(false);
  const [expansionProgress,setExpansionProgress]=useState("");
  const [expansionReport,setExpansionReport]=useState("");
  async function reviewExpansion(){
    if(expansionLoading)return;
    setExpansionLoading(true);setExpansionReport("");
    setExpansionProgress("Reviewing 13 new product styles...");
    const lines:string[]=["NOVÉA — NEW PUZZLES, STICKERS & TOTES",
      "Live supplier & US-shipping checks — NO PURCHASES",""];
    try{
      for(let offset=0;offset<13;offset+=2){
        const result=await authorizedRequest(
          "/api/admin/audit-product-expansion?offset="+offset);
        if(result.readOnly!==true||!Array.isArray(result.results))
          throw new Error("The supplier check returned incomplete data.");
        for(const item of result.results as Array<{
          title:string;error?:string;readyForPricing:boolean;
          candidates:Array<{provider:string;providerId:number;
            providerCountry:string|null;printableVariants:number;
            usShippableVariants:number;samples:Array<{
              variantId:number;option:string;position:string;
              width:number;height:number;shippingMethod:string;usShippingCents:number}>}>
        }>){
          lines.push(item.title+" — "+
            (item.readyForPricing?"SUPPLIER CANDIDATES FOUND":"NEEDS SUPPLIER REVIEW"));
          if(item.error)lines.push("  "+item.error);
          for(const supplier of item.candidates.slice(0,2)){
            lines.push("  "+supplier.provider+" (#"+supplier.providerId+")"+
              " | US shippable: "+supplier.usShippableVariants+
              " | manufacturing location: "+(supplier.providerCountry??"not verified"));
            for(const v of supplier.samples.slice(0,2))
              lines.push("    SKU "+v.variantId+" — "+v.option+
                " — "+v.position+" "+v.width+"×"+v.height+
                " — "+v.shippingMethod+" US shipping $"+
                (v.usShippingCents/100).toFixed(2));
          }
          lines.push("");
        }
        setExpansionProgress("Reviewed "+Math.min(offset+2,13)+"/13...");
        setExpansionReport(lines.join("\n"));
      }
      lines.push("NO SKUS ACTIVATED. To approve: confirm US origin, exact supplier"+
        " costs, retail prices, print area, checkout and fulfillment.");
      setExpansionProgress("Read-only supplier review finished.");
      setExpansionReport(lines.join("\n"));
    }catch(err){
      setExpansionReport(lines.join("\n"));
      setExpansionProgress(err instanceof Error?err.message:
        "Supplier audit could not finish.");
    }finally{setExpansionLoading(false);}
  }
  const [masterAuditLoading,setMasterAuditLoading]=useState(false);
  const [masterAuditStatus,setMasterAuditStatus]=useState("");
  const [masterAuditReport,setMasterAuditReport]=useState("");
  async function auditFullOwnerList(){
    if(masterAuditLoading)return;
    setMasterAuditLoading(true);
    setMasterAuditReport("");
    setMasterAuditStatus("Checking all 26 screenshot selections...");
    const lines:string[]=["NOVÉA — ALL 26 SCREENSHOT PRODUCT SELECTIONS",
      "Read-only supplier + shipping check; no orders or approval.",""];
    try{
      for(let offset=0;offset<26;offset+=2){
        const r=await authorizedRequest(
          "/api/admin/audit-product-expansion?scope=owner&offset="+offset);
        if(r.readOnly!==true||r.scope!=="owner"||!Array.isArray(r.results))
          throw new Error("Incomplete master supplier review.");
        for(const item of r.results as Array<{
          title:string;readyForPricing:boolean;error?:string;
          candidates:Array<{provider:string;providerId:number;
            usShippableVariants:number;providerReturnAddressCountry?:string|null}>}>){
          lines.push(item.title+" — "+(item.readyForPricing?
            "US SHIPPING CANDIDATE FOUND":"SUPPLIER VERIFICATION NEEDED"));
          if(item.error)lines.push("  "+item.error);
          for(const c of (item.candidates??[]).slice(0,2))
            lines.push("  "+c.provider+" #"+c.providerId+
              " | US shippable variants "+c.usShippableVariants+
              " | provider return country "+(c.providerReturnAddressCountry??"unknown"));
          lines.push("");
        }
        setMasterAuditStatus("Reviewed "+Math.min(offset+2,26)+" of 26 selected products.");
        setMasterAuditReport(lines.join("\n"));
      }
      lines.push("No prices or checkout activated. Supplier origin and cost checks remain.");
      setMasterAuditReport(lines.join("\n"));
      setMasterAuditStatus("Read-only 26-product supplier review complete.");
    }catch(error){
      setMasterAuditReport(lines.join("\n"));
      setMasterAuditStatus(error instanceof Error?error.message:"Supplier lookup unavailable.");
    }finally{setMasterAuditLoading(false);}
  }
  const [finalSixActivationLoading,setFinalSixActivationLoading]=useState(false);
  const [finalSixActivationStatus,setFinalSixActivationStatus]=useState("");
  const [finalSixActivationReport,setFinalSixActivationReport]=useState("");
  async function activateFinalSix(){
    if(finalSixActivationLoading)return;
    if(!window.confirm(
      "Approve these shipping-inclusive retail prices for REAL customer ordering? "+
      "Paper Gift Bag $17.99; Ribbon $20.99; PU Leather Wallet $30.99; "+
      "Mobile Display Stand $19.99; Phone Grip $29.99; ClickIt Phone Stand $26.99. "+
      "Activation will occur ONLY when the current fixed supplier's U.S. "+
      "address, exact Printify costs, print area and U.S. shipping rates pass. "+
      "Printify provider U.S. address is NOT a factory origin certificate. "+
      "Customer payments are possible for activated items; Printify "+
      "manufacturing stays MANUAL. This activation does not charge anyone "+
      "or place any production orders. Continue?"
    ))return;
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token){
      setFinalSixActivationStatus("Sign in as NOVÉA owner first.");
      return;
    }
    setFinalSixActivationLoading(true);
    setFinalSixActivationReport("");
    const lines:string[]=[
      "NOVÉA — FINAL SIX LIVE PRODUCT ACTIVATION",
      "Owner-approved shipping-inclusive .99 prices; fixed US providers.",
      "No purchases or manufacturing; real customer checkout enabled only after validation.",
      "Provider US address does not independently certify US factory location.",""
    ];
    try{
      for(let offset=0;offset<6;offset+=2){
        const response=await fetch("/api/admin/activate-final-six",{
          method:"POST",headers:{"Content-Type":"application/json",
            Authorization:"Bearer "+session.access_token},
          cache:"no-store",
          body:JSON.stringify({confirmed:"activate_final_six_fixed_provider_styles",
            expectedStyles:6,offset})
        });
        const data=await response.json();
        if(!response.ok||!Array.isArray(data.results)||
          data.processed!==data.results.length)
          throw new Error(data.error||"The supplier activation response is incomplete.");
        for(const row of data.results as Array<{
          title:string;status:string;reason?:string;
          firstVariant?:number;allVariants?:number
        }>){
          lines.push(row.title+" — "+row.status.toUpperCase());
          if(row.reason)lines.push("  "+row.reason);
          if(row.allVariants)lines.push("  "+row.allVariants+
            " exact supplier options registered");
          lines.push("");
        }
        setFinalSixActivationStatus("Checked "+Math.min(offset+2,6)+" of 6 products.");
        setFinalSixActivationReport(lines.join("\n"));
      }
      lines.push("Check live availability after activation and before promoting.",
        "Manual Printify fulfillment remains in effect.",
        "NO payments or supplier orders created by this activation.");
      setFinalSixActivationReport(lines.join("\n"));
      setFinalSixActivationStatus("Final six supplier activation review complete.");
    }catch(error){
      const message=error instanceof Error?error.message:
        "Cannot verify the final supplier activation.";
      lines.push("STOPPED — "+message,
        "Previous activated batches remain; you can retry safely.");
      setFinalSixActivationReport(lines.join("\n"));
      setFinalSixActivationStatus("Activation needs attention: "+message);
    }finally{setFinalSixActivationLoading(false);}
  }
  const [lastSixLoading,setLastSixLoading]=useState(false);
  const [lastSixStatus,setLastSixStatus]=useState("");
  const [lastSixReport,setLastSixReport]=useState("");
  async function reviewLastSixCosts(){
    if(lastSixLoading)return;
    if(!window.confirm(
      "Prepare SIX additional gifts and phone accessories for REAL supplier "+
      "cost review? This may create hidden, unpublished Printify DO NOT PRINT "+
      "records with $199.99 INTERNAL placeholder prices, solely to retrieve "+
      "exact production costs. No customer checkout, payment, publishing or "+
      "manufacturing will occur. Exact U.S. supplier rates and print areas "+
      "will be checked again. Continue?"
    ))return;
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token){
      setLastSixStatus("Sign in to your NOVÉA owner account first.");
      return;
    }
    setLastSixLoading(true);
    setLastSixReport("");
    const lines:string[]=[
      "NOVÉA — FINAL SIX SUPPLIER COST REVIEW",
      "Gifts and phone accessories; hidden DO NOT PRINT cost records only.",
      "No purchases, payments, product activation or manufacturing.",
      "Provider U.S. address does not independently prove factory origin.",""
    ];
    try{
      for(let offset=0;offset<6;offset+=2){
        const response=await fetch("/api/admin/prepare-last-six-costs",{
          method:"POST",headers:{
            Authorization:"Bearer "+session.access_token,
            "Content-Type":"application/json"
          },cache:"no-store",body:JSON.stringify({
            confirmed:"prepare_six_hidden_cost_records_only",
            expectedCount:6,offset
          })
        });
        const result=await response.json();
        if(!response.ok||result.hiddenInternalRecordsOnly!==true||
           !Array.isArray(result.results)||result.processed!==result.results.length)
          throw new Error(result.error||"The supplier response needs review.");
        for(const item of result.results as Array<{
          title:string;status:string;providerName?:string;providerId?:number;
          reason?:string;variants?:Array<{variantId:number;option:string;
            productionCostCents:number|null;basicUSShippingCents:number;
            proposedRetailCents:number|null;modeledContributionCents:number|null;
            printAreas?:Array<{position?:string;width?:number;height?:number}>}>
        }>){
          lines.push(item.title+" — "+item.status);
          if(item.reason)lines.push("  "+item.reason);
          if(item.providerId)
            lines.push("  Fixed supplier: "+(item.providerName??"Printify")+" #"+item.providerId);
          for(const v of item.variants??[]){
            lines.push("  SKU "+v.variantId+" — "+v.option);
            lines.push("    Actual production cost "+(v.productionCostCents===null?"HOLD":
              "$"+(v.productionCostCents/100).toFixed(2))+
              " | U.S. shipping $"+(v.basicUSShippingCents/100).toFixed(2));
            lines.push("    Tentative shipping-included retail "+
              (v.proposedRetailCents===null?"HOLD":
               "$"+(v.proposedRetailCents/100).toFixed(2))+
              " | modeled contribution "+
              (v.modeledContributionCents===null?"HOLD":
               "$"+(v.modeledContributionCents/100).toFixed(2)));
            for(const p of v.printAreas??[])
              lines.push("    Print area "+p.position+" — "+p.width+" x "+p.height);
          }
          lines.push("");
        }
        setLastSixStatus("Checked "+Math.min(offset+2,6)+" of 6 products.");
        setLastSixReport(lines.join("\n"));
      }
      lines.push("NO ITEMS ACTIVATED. Exact costs and US shipping checked.",
        "Approve final pricing and editor/checkout before customer sales.",
        "UK-only wrapping rolls, exact AS Colour tote, and Choice-only eco tote remain on hold.");
      setLastSixReport(lines.join("\n"));
      setLastSixStatus("Supplier cost review complete. See PRICE/HOLD results.");
    }catch(error){
      const reason=error instanceof Error?error.message:
        "Supplier verification interrupted.";
      lines.push("STOPPED — "+reason,
        "Earlier hidden cost records may already exist; the action is safe to repeat.");
      setLastSixReport(lines.join("\n"));
      setLastSixStatus("Supplier review stopped: "+reason);
    }finally{setLastSixLoading(false);}
  }
  const [next11Loading,setNext11Loading]=useState(false);
  const [next11Status,setNext11Status]=useState("");
  const [next11Report,setNext11Report]=useState("");
  async function activateNext11ScreenProducts(){
    if(next11Loading)return;
    if(!window.confirm(
      "Enable real customer checkout for the 11 next screenshot products "+
      "ONLY where a current U.S.-address fixed supplier, the exact Printify "+
      "cost, complete artwork positions and U.S. shipping all pass? "+
      "Prices already include basic U.S. shipping. This step registers "+
      "eligible items ACTIVE for real purchases; manufacturing stays "+
      "MANUAL and requires separate approval. NO payment or production "+
      "order is created by this activation. A U.S. provider return address "+
      "does not independently certify manufacturing origin. Continue?"
    ))return;
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token){
      setNext11Status("Sign in to your NOVÉA owner account.");
      return;
    }
    setNext11Loading(true);
    setNext11Status("Verifying next batch supplier records...");
    const lines:string[]=[
      "NOVÉA — NEXT 11 LIVE PRODUCT ACTIVATION",
      "Only verified exact Printify products; manual fulfillment; no purchases.",
      "Provider U.S. address + U.S. delivery verified, not a factory-origin certificate.",""
    ];
    try{
      for(let offset=0;offset<11;offset+=2){
        const response=await fetch("/api/admin/activate-next-screen-11",{
          method:"POST",
          headers:{"Content-Type":"application/json",
            Authorization:"Bearer "+session.access_token},
          body:JSON.stringify({
            confirmed:"activate_next_verified_us_provider_styles",
            expectedStyles:11,offset
          }),
          cache:"no-store"
        });
        const data=await response.json();
        if(!response.ok||!Array.isArray(data.results)||
          data.processed!==data.results.length)
          throw new Error(data.error||"Supplier activation response incomplete.");
        for(const row of data.results as Array<{
          title:string;status:string;reason?:string;
          allVariants?:number;firstVariant?:number
        }>){
          lines.push(row.title+" — "+row.status.toUpperCase());
          if(row.reason)lines.push("  "+row.reason);
          if(row.allVariants)lines.push("  "+row.allVariants+" exact design/checkout variant(s)");
          lines.push("");
        }
        setNext11Status("Checked "+Math.min(offset+2,11)+" / 11 products.");
        setNext11Report(lines.join("\n"));
      }
      lines.push("Check live availability before promoting products.",
        "Customer orders require separate MANUAL manufacturing approval.",
        "No payments or supplier production orders were created.");
      setNext11Report(lines.join("\n"));
      setNext11Status("Activation review finished. Inspect ACTIVATE/HOLD results.");
    }catch(error){
      const reason=error instanceof Error?error.message:
        "Owner activation stopped.";
      lines.push("STOPPED — "+reason,
        "Earlier verified batches may be active; rerunning is safe.");
      setNext11Report(lines.join("\n"));
      setNext11Status("Activation stopped: "+reason);
    }finally{setNext11Loading(false);}
  }


  const [caseActivationLoading,setCaseActivationLoading]=useState(false);
  const [caseActivationStatus,setCaseActivationStatus]=useState("");
  const [caseActivationReport,setCaseActivationReport]=useState("");
  async function activatePhoneCases(){
    if(caseActivationLoading)return;
    if(!window.confirm(
      "Approve 12 phone-case styles and 13 verified device-model variants at "+
      "shipping-inclusive .99 prices? Verified customers may then purchase "+
      "these specific options. Manufacturing remains manual. This action "+
      "makes no purchases, card charges, or supplier manufacturing orders."
    ))return;
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token){
      setCaseActivationStatus("Sign in to your NOVÉA owner account.");return;
    }
    setCaseActivationLoading(true);
    const lines=["NOVÉA PHONE CASES — VERIFIED RETAIL ACTIVATION",""];
    try{
      for(let offset=0;offset<12;offset+=2){
        const response=await fetch("/api/admin/activate-phone-cases",{
          method:"POST",headers:{Authorization:"Bearer "+session.access_token,
            "Content-Type":"application/json"},cache:"no-store",
          body:JSON.stringify({offset,expectedStyles:12,
            confirmed:"activate_verified_phone_case_styles"})
        });
        const result=await response.json();
        if(!response.ok||!Array.isArray(result.results)||result.results.length!==2)
          throw new Error(result.error||"Activation batch incomplete.");
        for(const r of result.results as Array<{title:string;status:string;
          reason?:string;allVariants?:number}>)lines.push(
            r.title+" — "+r.status+(r.reason?" — "+r.reason:"")+
            (r.allVariants?" / "+r.allVariants+" exact option(s)":""));
        setCaseActivationStatus("Reviewed "+(offset+2)+" of 12 styles.");
        setCaseActivationReport(lines.join("\n"));
      }
      lines.push("Only verified ACTIVE items can enter customer checkout.",
        "No charges or Printify orders created by this review.");
      setCaseActivationReport(lines.join("\n"));
      setCaseActivationStatus("Phone-case activation review complete.");
    }catch(error){
      const reason=error instanceof Error?error.message:"Owner activation unavailable";
      lines.push("STOPPED — "+reason);
      setCaseActivationReport(lines.join("\n"));
      setCaseActivationStatus("Activation needs review: "+reason);
    }finally{setCaseActivationLoading(false);}
  }

  const [phoneCostLoading,setPhoneCostLoading]=useState(false);
  const [phoneCostStatus,setPhoneCostStatus]=useState("");
  const [phoneCostReport,setPhoneCostReport]=useState("");
  async function preparePhoneCaseCosts(){
    if(phoneCostLoading)return;
    if(!window.confirm(
      "Prepare exact supplier manufacturing costs for 12 phone-case styles? "+
      "This may create HIDDEN, UNPUBLISHED Printify cost-review products "+
      "with a large DO NOT PRINT placeholder and a non-retail $199.99 price. "+
      "It does NOT make purchases, charge cards, submit orders, activate "+
      "customer checkout, or authorize manufacturing. Continue?"
    ))return;
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token){
      setPhoneCostStatus("Sign in as the NOVÉA owner first.");return;
    }
    setPhoneCostLoading(true);
    const lines=["NOVÉA PHONE CASES — PRIVATE SUPPLIER COST REVIEW",
      "Only U.S.-address fixed Printify suppliers; no checkout or manufacturing.", ""];
    setPhoneCostReport(lines.join("\n"));
    try{
      for(let offset=0;offset<12;offset+=2){
        const res=await fetch("/api/admin/prepare-phone-case-costs",{
          method:"POST",
          headers:{Authorization:"Bearer "+session.access_token,
            "Content-Type":"application/json"},
          cache:"no-store",
          body:JSON.stringify({offset,expectedCount:12,
            confirmed:"make_hidden_phone_case_cost_records_only"})
        });
        const result=await res.json();
        if(!res.ok||result.hiddenInternalRecordsOnly!==true||
           !Array.isArray(result.results)||result.results.length!==2)
          throw new Error(result.error||"Incomplete phone-case cost review.");
        for(const item of result.results as Array<{
          title:string;status:string;reason?:string;
          candidates?:Array<{provider?:string;providerId:number;
            variantId:number;option:string;status:string;
            shippingMethod:string;shippingCents:number;
            productionCostCents:number|null;proposedRetailCents:number|null;
            modeledContributionCents:number|null}>
        }>){
          lines.push(item.title+" — "+item.status);
          if(item.reason)lines.push("  "+item.reason);
          for(const candidate of item.candidates??[]){
            lines.push("  "+candidate.provider+" / "+candidate.option+
              " / "+candidate.status);
            lines.push("    US "+candidate.shippingMethod+" shipping $"+
              (candidate.shippingCents/100).toFixed(2));
            if(candidate.productionCostCents!==null)
              lines.push("    Supplier manufacture: $"+
                (candidate.productionCostCents/100).toFixed(2)+
                " | tentative finished retail: "+
                (candidate.proposedRetailCents===null?"HOLD":
                  "$"+(candidate.proposedRetailCents/100).toFixed(2))+
                " | contribution: "+
                (candidate.modeledContributionCents===null?"not verified":
                  "$"+(candidate.modeledContributionCents/100).toFixed(2)));
          }
          lines.push("");
        }
        setPhoneCostStatus("Reviewed "+(offset+2)+" of 12 phone-case styles.");
        setPhoneCostReport(lines.join("\n"));
      }
      lines.push("COST PREPARATION ONLY — not yet authorized for customer checkout.",
        "Next: approve retail prices and exact eligible device-model SKUs.");
      setPhoneCostReport(lines.join("\n"));
      setPhoneCostStatus("Phone case supplier cost review finished.");
    }catch(error){
      const reason=error instanceof Error?error.message:"Review unavailable";
      lines.push("STOPPED: "+reason,
        "Existing hidden records are preserved. No customer orders made.");
      setPhoneCostReport(lines.join("\n"));
      setPhoneCostStatus("Cost review stopped: "+reason);
    }finally{setPhoneCostLoading(false);}
  }
  const [next13Loading,setNext13Loading]=useState(false);
  const [next13Status,setNext13Status]=useState("");
  const [next13Report,setNext13Report]=useState("");
  async function prepareScreenshotNext13(){
    if(next13Loading)return;
    const confirmed=window.confirm(
      "Prepare the next 13 screenshot-selected products for real cost review? "+
      "NOVÉA will inspect fixed supplier locations and exact U.S. rates, "+
      "and may create up to two HIDDEN INTERNAL Printify cost-only records "+
      "per style using a large DO NOT PRINT image and an internal $199.99 "+
      "non-retail placeholder. This does NOT activate checkout, "+
      "publish a supplier listing, charge anyone, or manufacture anything. "+
      "UK/unknown-location providers are excluded. Continue?"
    );
    if(!confirmed)return;
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token){
      setNext13Status("Please sign in as the NOVÉA owner first.");
      return;
    }
    setNext13Loading(true);
    setNext13Report("");
    const lines:string[]=[
      "NOVÉA — NEXT 13 SCREENSHOT PRODUCTS",
      "Hidden internal supplier-cost records only; NO sales, orders or production.",
      "US provider return address + US shipping are not final proof of US manufacturing.",""
    ];
    try{
      for(let offset=0;offset<13;offset+=2){
        const response=await fetch("/api/admin/prepare-owner-next-costs",{
          method:"POST",
          headers:{Authorization:"Bearer "+session.access_token,
            "Content-Type":"application/json"},
          cache:"no-store",
          body:JSON.stringify({offset,expectedCount:13,
            confirmed:"make_internal_us_cost_templates_only"})
        });
        const report=await response.json();
        if(!response.ok)throw new Error(report.error||
          "Owner supplier preparation stopped.");
        if(report.hiddenInternalRecordsOnly!==true||
          !Array.isArray(report.results)||report.results.length===0)
          throw new Error("Incomplete supplier-cost confirmation.");
        for(const item of report.results as Array<{
          title:string;status:string;reason?:string;
          candidates?:Array<{status:string;provider?:string;providerId:number;
            variantId:number;option:string;productionCostCents:number|null;
            shippingCents:number;proposedRetailCents:number|null;
            modeledContributionCents:number|null;shippingMethod:string}>
        }>){
          lines.push(item.title+" — "+item.status);
          if(item.reason)lines.push("  "+item.reason);
          for(const candidate of item.candidates??[]){
            lines.push("  "+(candidate.provider??"Supplier")+" #"+
              candidate.providerId+" — "+candidate.status);
            lines.push("    Variant "+candidate.variantId+" ("+
              candidate.option+") | "+candidate.shippingMethod+" shipping $"+
              (candidate.shippingCents/100).toFixed(2));
            if(candidate.productionCostCents!==null){
              lines.push("    Supplier cost $"+
                (candidate.productionCostCents/100).toFixed(2)+
                " | tentative shipping-inclusive retail "+
                (candidate.proposedRetailCents===null?"HOLD":
                  "$"+(candidate.proposedRetailCents/100).toFixed(2))+
                " | modeled contribution "+
                (candidate.modeledContributionCents===null?"unknown":
                  "$"+(candidate.modeledContributionCents/100).toFixed(2)));
            }
          }
          lines.push("");
        }
        setNext13Status("Reviewed "+Math.min(offset+2,13)+" of 13 products.");
        setNext13Report(lines.join("\n"));
      }
      lines.push("No products activated by this step.",
        "US factory origin, customer design previews and exact checkout "+
        "registration remain required before selling.");
      setNext13Report(lines.join("\n"));
      setNext13Status("Cost research complete. Review the ACTUAL costs and holds.");
    }catch(error){
      const reason=error instanceof Error?error.message:
        "Supplier cost review interrupted.";
      lines.push("STOPPED — "+reason,
        "Earlier hidden records may exist; rerunning is idempotent.");
      setNext13Report(lines.join("\n"));
      setNext13Status("Review stopped: "+reason);
    }finally{
      setNext13Loading(false);
    }
  }
  const [costPrepRunning,setCostPrepRunning]=useState(false);
  const [costPrepStatus,setCostPrepStatus]=useState("");
  const [costPrepReport,setCostPrepReport]=useState("");
  async function prepareExpansionCosts(){
    if(costPrepRunning)return;
    const allowed=window.confirm(
      "To retrieve exact Printify manufacturing costs, create up to 12 "+
      "HIDDEN internal cost-only product records with large DO NOT PRINT "+
      "placeholder artwork? These are not public and do not create "+
      "customer purchases, production or charges. "+
      "No checkout prices will be approved. Continue?"
    );
    if(!allowed)return;
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token){
      setCostPrepStatus("Please sign in to your NOVÉA owner account.");
      return;
    }
    setCostPrepRunning(true);
    setCostPrepReport("");
    const lines:string[]=["NOVÉA — VERIFIED SUPPLIER COST PREPARATION",
      "Owner-approved hidden INTERNAL DO NOT PRINT records only; NO purchases.",""];
    try{
      for(let offset=0;offset<13;offset+=2){
        const response=await fetch("/api/admin/prepare-expansion-cost-records",{
          method:"POST",headers:{
            Authorization:"Bearer "+session.access_token,
            "Content-Type":"application/json"
          },body:JSON.stringify({
            offset,confirmed:"create_hidden_cost_records_only"
          }),cache:"no-store"
        });
        const data=await response.json();
        if(!response.ok)throw new Error(data.error||"Supplier cost lookup failed.");
        if(data.hiddenPrintifyRecordsOnly!==true||
          !Array.isArray(data.results)||data.results.length===0)
          throw new Error("Supplier record confirmation is incomplete.");
        for(const result of data.results as Array<{
          title:string;status:string;reason?:string;providerId?:number;
          costs?:Array<{variantId:number;costCents:number|null}>
        }>){
          lines.push(result.title+" — "+result.status);
          if(result.reason)lines.push("  "+result.reason);
          if(result.providerId)lines.push("  Fixed supplier ID "+result.providerId);
          for(const cost of result.costs??[])
            lines.push("  Variant "+cost.variantId+" — cost "+
              (cost.costCents===null?"unavailable":
                "$"+(cost.costCents/100).toFixed(2)));
          lines.push("");
        }
        setCostPrepStatus("Reviewed "+Math.min(offset+2,13)+" of 13 products.");
        setCostPrepReport(lines.join("\n"));
      }
      lines.push("No checkout activation, orders, production, or customer payments.",
        "Now run the .99 price review using the recorded supplier costs.");
      setCostPrepReport(lines.join("\n"));
      setCostPrepStatus("Internal cost records reviewed. Proceed to .99 pricing.");
    }catch(error){
      const reason=error instanceof Error?error.message:"Supplier cost review interrupted.";
      lines.push("COST PREPARATION INTERRUPTED: "+reason,
        "Earlier batches may have saved hidden records. Re-running is idempotent;",
        "do not create a customer order to verify production costs.");
      setCostPrepReport(lines.join("\n"));
      setCostPrepStatus("Some supplier costs need review: "+reason);
    }finally{setCostPrepRunning(false);}
  }
  const [expansionActivationLoading,setExpansionActivationLoading]=useState(false);
  const [expansionActivationStatus,setExpansionActivationStatus]=useState("");
  const [expansionActivationReport,setExpansionActivationReport]=useState("");
  async function activateExpansionProducts(){
    if(expansionActivationLoading)return;
    if(!window.confirm(
      "Activate up to 11 new puzzles, stickers and tote styles for REAL customer"+
      " purchases only when their supplier location is US-based and their"+
      " exact Printify costs, sizes and US shipping all pass?"+
      " Payments can be accepted on verified styles, but manufacturing"+
      " remains MANUAL and requires separate approval."+
      " No order or charge is created by this action."
    ))return;
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token){setExpansionActivationStatus("Sign in as NOVÉA owner.");return;}
    setExpansionActivationLoading(true);
    setExpansionActivationReport("");
    const lines:string[]=[
      "NOVÉA — NEW PRODUCT LIVE CHECKOUT ACTIVATION",
      "U.S.-supplier origin and exact SKU checked. No payments or production.",""
    ];
    try{
      for(let offset=0;offset<11;offset+=2){
        const response=await fetch("/api/admin/activate-expansion-products",{
          method:"POST",headers:{"Content-Type":"application/json",
            Authorization:"Bearer "+session.access_token},
          body:JSON.stringify({confirmed:"activate_exact_verified_us_styles",
            expectedStyles:11,offset}),cache:"no-store"
        });
        const info=await response.json();
        if(!response.ok)throw new Error(info.error||"Unable to verify expansion products.");
        if(!Array.isArray(info.results)||info.processed!==info.results.length)
          throw new Error("Incomplete supplier activation response.");
        for(const row of info.results as Array<{
          title:string;status:string;reason?:string;allVariants?:number
        }>){
          lines.push(row.title+" — "+row.status.toUpperCase());
          if(row.reason)lines.push("  "+row.reason);
          if(row.allVariants)lines.push("  Registered "+row.allVariants+" exact SKU choices");
        }
        setExpansionActivationStatus("Reviewed "+Math.min(offset+2,11)+" of 11 products.");
        setExpansionActivationReport(lines.join("\n"));
      }
      lines.push("Verify live product options in the shop before promoting.",
        "Paid customer orders remain MANUAL FULFILLMENT. No supplier orders or charges created.");
      setExpansionActivationReport(lines.join("\n"));
      setExpansionActivationStatus("Activation review complete. See ACTIVE/HOLD results.");
    }catch(error){
      const reason=error instanceof Error?error.message:"Activation interrupted";
      lines.push("STOPPED — "+reason,
        "Earlier verified batches may already be active; retry is safe.");
      setExpansionActivationReport(lines.join("\n"));
      setExpansionActivationStatus("Activation needs attention: "+reason);
    }finally{setExpansionActivationLoading(false);}
  }
  const [pricingLoading,setPricingLoading]=useState(false);
  const [pricingStatus,setPricingStatus]=useState("");
  const [pricingReport,setPricingReport]=useState("");
  async function reviewExpansionPricing(){
    if(pricingLoading)return;
    setPricingLoading(true);setPricingStatus("Checking real supplier costs...");
    setPricingReport("");
    const lines:string[]=["NOVÉA — NEW PRODUCT COSTS & .99 PRICING",
      "READ-ONLY. Nothing approved or ordered.",""];
    try{
      for(let offset=0;offset<13;offset+=2){
        const r=await authorizedRequest(
          "/api/admin/expansion-price-proposals?offset="+offset);
        if(r.readOnly!==true||!Array.isArray(r.results))
          throw new Error("Supplier pricing response needs review.");
        for(const p of r.results as Array<{
          title:string;status:string;hiddenCostRecords:number;
          candidateReports:Array<{providerId?:number;providerName?:string;
            status:string;returnCountry?:string|null;pricedVariants?:number;
            samples?:Array<{variantId:number;option:string;
              proposedRetailCents:number;productionCostCents:number;
              basicUSShippingCents:number;modeledContributionCents:number}>}>
        }>){
          lines.push(p.title+" — "+p.status);
          if(!p.hiddenCostRecords)
            lines.push("  Verified cost record missing; cannot approve a price.");
          for(const c of p.candidateReports){
            lines.push("  "+(c.providerName??"Provider #"+c.providerId)+
              " | "+c.status+" | return address "+(c.returnCountry??"unknown"));
            for(const v of c.samples??[]){
              lines.push("    SKU "+v.variantId+" "+v.option+
                " | cost $"+(v.productionCostCents/100).toFixed(2)+
                " | US ship $"+(v.basicUSShippingCents/100).toFixed(2)+
                " | proposed $"+(v.proposedRetailCents/100).toFixed(2)+
                " | modeled profit $"+(v.modeledContributionCents/100).toFixed(2));
            }
          }
          lines.push("");
        }
        setPricingStatus("Checked "+Math.min(offset+2,13)+" of 13 new styles.");
        setPricingReport(lines.join("\n"));
      }
      lines.push("NEITHER PRICING NOR CHECKOUT IS APPROVED.",
        "Any missing supplier costs require verified cost-bearing shop records.",
        "US return-address and artwork previews need final verification.",
        "No purchases, Printify orders, or production.");
      setPricingReport(lines.join("\n"));
      setPricingStatus("Finished 13-style cost and pricing review.");
    }catch(error){
      const reason=error instanceof Error?error.message:"Supplier pricing check unavailable.";
      lines.push("PRICING REVIEW STOPPED BEFORE COMPLETION.",
        "Reason: "+reason,
        "No products or prices were approved.",
        "This report may contain only partial product results.");
      setPricingReport(lines.join("\n"));
      setPricingStatus("Pricing review needs attention: "+reason);
    }finally{setPricingLoading(false);}
  }
  const [health, setHealth] = useState<Health | null>(null);
  const [liveMousePadAuditLoading, setLiveMousePadAuditLoading] = useState(false);
  const [liveMousePadAudit, setLiveMousePadAudit] = useState("");
  const [paidMousePadOrders, setPaidMousePadOrders] = useState<Array<{
    orderId: string; time: string; amountCents: number;
    artworkVerified: boolean; shippingRecorded: boolean;
    excludedFromProduction: boolean; fulfillmentStatus: string | null;
  }>>([]);
  async function checkMorningMousePadPurchase() {
    if (liveMousePadAuditLoading) return;
    setLiveMousePadAuditLoading(true);
    setLiveMousePadAudit("");
    setPaidMousePadOrders([]);
    try {
      const result = await authorizedRequest("/api/admin/review-live-mousepad-purchases");
      if (result.readOnly !== true || !Array.isArray(result.results))
        throw new Error("Unexpected live payment review result.");
      const matched = result.results as Array<{
        sessionId: string; time: string; amountCents: number|null;
        stripePaymentStatus: string; orderRecorded: boolean;
        orderId: string|null; artworkVerified: boolean;
        excludedFromProduction: boolean; shippingRecorded: boolean;
        fulfillmentStatus: string|null; supplierOrderCreated: boolean;
        requiresReview: boolean;
      }>;
      setPaidMousePadOrders(matched.filter(item => item.orderRecorded &&
        item.stripePaymentStatus === "paid" && typeof item.orderId === "string" &&
        item.amountCents !== null).map(item => ({
          orderId: item.orderId!, time: item.time,
          amountCents: item.amountCents!,
          artworkVerified: item.artworkVerified === true,
          shippingRecorded: item.shippingRecorded === true,
          excludedFromProduction: item.excludedFromProduction === true,
          fulfillmentStatus: item.fulfillmentStatus ?? null
      })));
      const lines = matched.map(item => [
        new Date(item.time).toLocaleString("en-US", {dateStyle:"short",timeStyle:"short"}),
        "Stripe " + (item.amountCents == null ? "unknown amount" :
          "$" + (item.amountCents / 100).toFixed(2)),
        "Payment " + item.stripePaymentStatus,
        "NOVÉA order " + (item.orderRecorded ? "SAVED" : "NOT FOUND"),
        "Shipping " + (item.shippingRecorded ? "SAVED" : "NOT FOUND"),
        ...(item.orderRecorded ? ["Approved print file " +
          (item.artworkVerified ? "VERIFIED" : "NEEDS REVIEW")] : []),
        ...(item.excludedFromProduction ? ["This verification order is excluded from production"] : []),
        "Fulfillment " + (item.fulfillmentStatus ?? "not recorded"),
        item.supplierOrderCreated ? "Supplier order exists" : "No supplier order recorded",
        item.requiresReview ? "ACTION: PAID ORDER REQUIRES REVIEW" : ""
      ].filter(Boolean).join(" | "));
      setLiveMousePadAudit([
        "LIVE MOUSE PAD PURCHASE REVIEW — READ ONLY",
        "Recent Stripe sessions: " + result.matchingStripeSessions,
        "Paid sessions requiring review: " + result.paidButNotRecorded,
        result.incompleteScan ? "WARNING: Older sessions may be omitted" : "",
        "",
        ...(lines.length ? lines : ["No recent live mouse pad Stripe sessions found."]),
        "",
        "No new payment was collected, and no Printify order was created by this review."
      ].filter(Boolean).join("\n"));
    } catch (err) {
      setLiveMousePadAudit(err instanceof Error ? err.message :
        "Live Stripe purchase review is unavailable.");
    } finally {
      setLiveMousePadAuditLoading(false);
    }
  }


  const [emailDiagnosticLoading,setEmailDiagnosticLoading]=useState(false);
  const [emailDiagnosticResult,setEmailDiagnosticResult]=useState("");
  const [emailDiagnosticId,setEmailDiagnosticId]=useState("");
  async function testOwnerEmailDelivery() {
    if(emailDiagnosticLoading)return;
    if(!window.confirm("Send one NOVÉA email delivery check to your owner inbox? No payments or Printify orders will be created."))return;
    setEmailDiagnosticLoading(true);
    setEmailDiagnosticResult("");
    setEmailDiagnosticId("");
    try {
      const {data}=await supabase.auth.getSession();
      if(!data.session?.access_token)throw new Error("Please sign in to the NOVÉA owner account.");
      const response=await fetch("/api/admin/resend-diagnostic",{
        method:"POST",
        headers:{Authorization:"Bearer "+data.session.access_token,"Content-Type":"application/json"},
        body:JSON.stringify({confirmEmailDiagnostic:true}),
        cache:"no-store"
      });
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||
        "Resend could not accept the diagnostic email.");
      if(result.accepted!==true)throw new Error("Resend did not confirm acceptance.");
      if(typeof result.emailId==="string" && /^[0-9a-f-]{36}$/i.test(result.emailId))
        setEmailDiagnosticId(result.emailId);
      setEmailDiagnosticResult(
        "Resend accepted the send request for "+result.recipient+
        ", but delivery is NOT verified. Open Resend  Emails to look for this subject "+
        "and check whether it shows Delivered, Bounced, or Suppressed. "+
        "Check Gmail All Mail, Spam, and the correct account."
      );
    } catch(err) {
      setEmailDiagnosticResult("Email check needs attention: "+
        (err instanceof Error?err.message:"Could not complete the email check."));
    } finally {
      setEmailDiagnosticLoading(false);
    }
  }

  const [productionAuditLoading,setProductionAuditLoading]=useState(false);
  async function checkFullProductionReadiness(){
    setProductionAuditLoading(true);setCatalogError("");setCatalogCopied(false);
    try{
      const data=await authorizedRequest("/api/admin/merch-production-readiness");
      if(data.readOnly!==true||!Array.isArray(data.checks))
        throw new Error("Unexpected production audit response.");
      const report=[
        data.canAcceptLiveOrders
          ?"LIVE CHECKOUT CONFIGURED FOR ELIGIBLE ITEMS — PRODUCTION REMAINS MANUAL"
          :"LIVE CHECKOUT NOT CURRENTLY VERIFIED FOR MERCHANDISE",
        "Eligible for checkout by current store settings: "+(data.eligibleVariants??0)+" variants / "+(data.eligibleStyles??0)+" styles",
        "Approved supplier/pricing data: "+(data.totalPriceApprovedVariants??data.approvedVariants)+
          " variants across "+(data.totalPriceApprovedStyles??data.approvedStyles)+" styles",
        "Additional price-approved products: "+(data.additionalApprovedVariants??0)+
          " variants / "+(data.additionalApprovedStyles??0)+" styles",
        "Resend sender: "+(data.emailSenderStatus??"Not checked"),
        "End-to-end Printify manufacturing and delivery remain unverified until the first genuine customer order completes.",
        "",
        ...data.checks.map((check:{name:string;ready:boolean;details:string})=>
          (check.ready?"PASS":"BLOCKED")+" | "+check.name+" | "+check.details),
        "",
        "High-cost styles held: "+(data.heldStyles||[]).join(", "),
        "Supplier-unverified styles ("+(data.unverifiedStyles||[]).length+" of "+(data.totalCatalogStyles||"all")+"): "+(data.unverifiedStyles||[]).join(", "),
        "Unpriced styles: "+(data.unpricedStyles||[]).join(", "),
        "",
        "Read-only; this action does not charge customers, publish products or start Printify production."
      ].join("\n");
      setCatalog(report);
    }catch(error){
      setCatalogError(error instanceof Error?error.message:"Readiness check unavailable.");
    }finally{setProductionAuditLoading(false);}
  }
  const [catalog, setCatalog] = useState<string>("");
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState("");
  const [catalogCopied, setCatalogCopied] = useState(false);

  const [testCheckoutSession, setTestCheckoutSession] = useState("");
  const [testVerifyLoading, setTestVerifyLoading] = useState(false);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("merch_test_session");
    if (id && /^cs_test_[a-zA-Z0-9]{8,255}$/.test(id)) setTestCheckoutSession(id);
  }, []);
  async function verifyTestPayment() {
    if (!testCheckoutSession || testVerifyLoading) return;
    setTestVerifyLoading(true);setCatalogError("");
    try {
      const result = await authorizedRequest("/api/admin/merch-test-payment-status?session_id=" +
        encodeURIComponent(testCheckoutSession));
      if (result.testMode !== true) throw new Error("Not a Stripe test checkout.");
      setCatalog([
        "STRIPE TEST CHECKOUT — NO REAL CHARGE",
        "Stripe test payment: " + (result.paymentPassed ? "PASS" : "NOT COMPLETE"),
        "Signed webhook / test order recorded: " + (result.webhookRecorded ? "PASS" : "PENDING"),
        "Shipping details saved: " + (result.shippingRecorded ? "PASS" : "PENDING"),
        "",
        result.fullyVerified ? "TEST COMPLETE — test payment and order storage verified" :
          "NOT YET COMPLETE — do not enable live checkout",
        "",
        result.note ?? "",
        "No Printify production was authorized."
      ].join("\n"));
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Test verification unavailable.");
    } finally {setTestVerifyLoading(false);}
  }


  async function loadCatalog(discovery: boolean | "checkout-readiness" = false) {
    setCatalogLoading(true);
    setCatalogError("");
    setCatalog("");
    setCatalogCopied(false);
    try {
      const result = await authorizedRequest("/api/admin/keepsake-catalog" + (discovery === "checkout-readiness" ? "?mode=checkout-readiness" : discovery ? "?mode=discovery" : ""));
      if (discovery === "checkout-readiness" && Array.isArray(result.products)) {
        setCatalog(result.products.map((p: {id: string; name: string; price: number}) => `${p.id} | ${p.name} | ${p.price}`).join("\n"));
      } else if (discovery && Array.isArray(result.categories)) {
        const lines = result.categories.map((category: {name: string; products: {id: number; title: string}[]}) =>
          category.name + ": " + category.products.map(p => p.id + " " + p.title).join("; "));
        setCatalog(lines.join("\n"));
      } else {
        setCatalog(JSON.stringify(result, null, 2));
      }
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Catalog lookup failed.");
    } finally {
      setCatalogLoading(false);
    }
  }

  const [auditingSupplier, setAuditingSupplier] = useState(false);
  const [supplierAuditProgress, setSupplierAuditProgress] = useState("");
  async function verifySupplierWithoutPurchases() {
    if (auditingSupplier) return;
    setAuditingSupplier(true);
    setSupplierAuditProgress("Checking approved supplier variants...");
    setCatalogError("");
    try {
      const readiness = await authorizedRequest("/api/admin/merch-production-readiness");
      const ids: number[] = readiness.approvedVariantIds;
      if (!Array.isArray(ids) || ids.length !== readiness.approvedVariants ||
          ids.length < 1 || ids.length > 100 ||
          new Set(ids).size !== ids.length ||
          ids.some(id => !Number.isSafeInteger(id) || id <= 0))
        throw new Error("Approved supplier list could not be verified.");
      const results: Array<{verified: boolean; variantId: number; style?: string; reason?: string}> = [];
      // Two concurrent, read-only GET requests per batch. Nothing is ordered.
      for (let index = 0; index < ids.length; index += 2) {
        const checks = await Promise.all(ids.slice(index, index + 2).map(async variantId => {
          try {
            return await authorizedRequest("/api/admin/verify-merch-sku?variantId=" + variantId);
          } catch (err) {
            return { verified: false, variantId,
              reason: err instanceof Error ? err.message : "Supplier check unavailable." };
          }
        }));
        results.push(...checks);
        setSupplierAuditProgress("Checked " + results.length + " / " + ids.length +
          " variants; " + results.filter(x => x.verified === true).length + " verified.");
      }
      const failed = results.filter(x => x.verified !== true);
      setCatalog([
        "NO-PURCHASE SUPPLIER AUDIT",
        "Verified: " + (results.length - failed.length) + " / " + ids.length,
        "Needs review: " + failed.length,
        "",
        ...failed.map(item => (item.style ?? "Variant") + " #" + item.variantId +
          ": " + (item.reason ?? "Supplier verification failed.")),
        "",
        "No payments, purchases, Printify writes, or production orders were made."
      ].join("\n"));
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Supplier review failed.");
    } finally {
      setAuditingSupplier(false);
    }
  }

  const [reviewingRemaining, setReviewingRemaining] = useState(false);
  const [remainingReviewProgress, setRemainingReviewProgress] = useState("");
  async function reviewRemainingWithoutPurchases() {
    if (reviewingRemaining) return;
    setReviewingRemaining(true);
    setCatalogError("");
    setRemainingReviewProgress("Reviewing remaining supplier options...");
    try {
      const summaries: string[] = [];
      let variantsVerified = 0;
      let allVariants = 0;
      let stylesWithCompletePricing = 0;
      for (let index = 0; index < 11; index++) {
        let outcome: {
          title?: string; totalStyles?: number; variantsChecked?: number;
          variantsWithPriceProposals?: number; incompleteVariants?: number;
          allVariantsReadyForOwnerPriceReview?: boolean; variants?: Array<{
            variantId: number; option: string; proposedRetailCents: number | null;
            productionCostCents: number | null; usShippingCents: number | null;
            modeledContributionCents: number | null; eligibleForOwnerPriceReview: boolean;
          }>
        };
        try {
          outcome = await authorizedRequest("/api/admin/review-remaining-merch?styleIndex=" + index);
          if (outcome.totalStyles !== 11 ||
              !Array.isArray(outcome.variants) ||
              outcome.variants.length !== outcome.variantsChecked)
            throw new Error("Supplier returned incomplete data.");
        } catch (error) {
          summaries.push("NEEDS REVIEW | Style " + (index + 1) + " | " +
            (error instanceof Error ? error.message : "Supplier check unavailable"));
          setRemainingReviewProgress("Reviewed " + (index + 1) + " / 11 styles");
          continue;
        }
        const prices = (outcome.variants ?? []).map(v => v.proposedRetailCents)
          .filter((value): value is number => value !== null && Number.isSafeInteger(value));
        const lowest = prices.length ? Math.min(...prices) : 0;
        const highest = prices.length ? Math.max(...prices) : 0;
        const complete = outcome.allVariantsReadyForOwnerPriceReview === true;
        if (complete) stylesWithCompletePricing++;
        variantsVerified += outcome.variantsWithPriceProposals ?? 0;
        allVariants += outcome.variantsChecked ?? 0;
        summaries.push((complete ? "READY FOR PRICE REVIEW" : "NEEDS SUPPLIER DATA") +
          " | " + outcome.title +
          " | " + outcome.variantsWithPriceProposals + "/" + outcome.variantsChecked +
          " variants" + (prices.length ?
            " | Indicative retail $" + (lowest / 100).toFixed(2) +
            "–$" + (highest / 100).toFixed(2) : ""));
        const missing = (outcome.variants ?? []).filter(v => !v.eligibleForOwnerPriceReview);
        if (missing.length) summaries.push("  Missing: " +
          missing.slice(0, 10).map(v => "#" + v.variantId).join(", ") +
          (missing.length > 10 ? " (plus " + (missing.length - 10) + " others)" : ""));
        setRemainingReviewProgress("Reviewed " + (index + 1) +
          " / 11 styles; " + variantsVerified + " supplier variants verified so far.");
      }
      setCatalog([
        "REMAINING MERCHANDISE — NO-PURCHASE SUPPLIER AUDIT",
        "Fully verified styles: " + stylesWithCompletePricing + "/11",
        "Variants with current costs and pricing proposals: " +
          variantsVerified + "/" + allVariants + " checked",
        "",
        ...summaries,
        "",
        "Still no confirmed supplier mapping:",
        "MDF Square Coaster; Ceramic Ornaments, 1-Side Print",
        "",
        "Prices above are planning proposals only. Nothing was published, charged, or sent to Printify."
      ].join("\n"));
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Remaining supplier review failed.");
    } finally {
      setReviewingRemaining(false);
    }
  }

  const [activatingApprovedMerch, setActivatingApprovedMerch] = useState(false);
  async function activateApprovedMerch() {
    if (!window.confirm("Register and publish all 20 approved merchandise styles as ACTIVE now? This does not enable payments or start Printify production.")) return;
    setActivatingApprovedMerch(true);
    setCatalogError("");
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session?.access_token) throw new Error("Please sign in to the owner account.");
      const response = await fetch("/api/admin/activate-approved-merch", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${data.session.access_token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ confirmed: true, expectedStyles: 20 }),
        cache: "no-store"
      });
      const result = await response.json();
      if (!response.ok || result.success !== true)
        throw new Error(result.error || "Product publication could not be verified.");
      setCatalog(`${result.activeStyles} merchandise styles published; ${result.approvedVariants} validated variants. Payment and Printify production remain gated pending final checks.`);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Activation failed.");
    } finally {
      setActivatingApprovedMerch(false);
    }
  }

  const [publishingAdditionalMerch,setPublishingAdditionalMerch] = useState(false);
  async function publishAdditionalMerch() {
    if(publishingAdditionalMerch)return;
    if(!window.confirm("Publish the 11 additional styles and their 430 owner-approved retail prices? Shipping stays separate. This does NOT make a purchase or send any Printify orders."))return;
    setPublishingAdditionalMerch(true);setCatalogError("");setCatalog("");
    try{
      const {data}=await supabase.auth.getSession();
      if(!data.session?.access_token)throw new Error("Sign in with your owner account first.");
      const response=await fetch("/api/admin/publish-additional-merch",{
        method:"POST",headers:{
          Authorization:`Bearer ${data.session.access_token}`,
          "Content-Type":"application/json",
        },
        body:JSON.stringify({confirmed:true,expectedStyles:11,expectedVariants:430}),
        cache:"no-store",
      });
      const result=await response.json();
      if(!response.ok||result.success!==true)
        throw new Error(result.error||"Additional merchandise publication could not be verified.");
      setCatalog(
        "PUBLISHED — 11 additional merchandise styles / 430 price-approved variants.\n"+
        "Registered: "+result.registered+"; previously registered and activated: "+result.activatedExisting+".\n"+
        "Checkout is available only while each exact supplier variant passes the live Printify cost, print size and shipping checks.\n"+
        "No purchases, Printify orders or manufacturing authorizations were created."
      );
    }catch(err){
      setCatalogError(err instanceof Error?err.message:"Publication failed.");
    }finally{setPublishingAdditionalMerch(false);}
  }

  const [customerShippingAuditLoading, setCustomerShippingAuditLoading] = useState(false);
  async function reviewCustomerPaidShipping() {
    setCustomerShippingAuditLoading(true);
    setCatalogError("");
    setCatalog("");
    setCatalogCopied(false);
    try {
      const result = await authorizedRequest("/api/admin/shipping-method-price-review");
      if (result.pricingMode !== "customer-paid-shipping" || !Array.isArray(result.products))
        throw new Error("Unexpected separate-shipping audit response.");
      const money = (cents: number) => "$" + (cents / 100).toFixed(2);
      const rows = result.products.map((p: {
        title:string;variants:number;quoted:number;economyCount:number;standardCount:number;
        varyingUSRates:number;belowFiveDollarCount:number;worstMarginCents:number|null;
        bestMarginCents:number|null;warnings:string[];
        priceReview:Array<{
          name:string;id:number;method:string;shippingCents:number;
          productionCents:number;currentPriceCents:number;checkoutTotalCents:number;
          assumedPaymentFeeCents:number;contributionCents:number;
          breakEvenPriceCents:number;threeDollarPriceCents:number;fiveDollarPriceCents:number;
        }>;
      }) => [
        p.title,
        `  Cost + shipping verified: ${p.quoted}/${p.variants}; Economy: ${p.economyCount}, Standard fallback: ${p.standardCount}`,
        `  Modeled margin (customer pays shipping separately): ${p.worstMarginCents == null ? "pending verified costs" : money(p.worstMarginCents) + " to " + money(p.bestMarginCents ?? p.worstMarginCents)}`,
        `  Variants below illustrative $5 margin: ${p.belowFiveDollarCount}`,
        ...(p.priceReview?.length ? [
          `  Pricing review (NOT applied):`,
          ...p.priceReview.map(v=>
            `    #${v.id} ${v.name}: item ${money(v.currentPriceCents)} + ${v.method} shipping ${money(v.shippingCents)} = ${money(v.checkoutTotalCents)} before tax; manufacturing ${money(v.productionCents)}, assumed payment fee ${money(v.assumedPaymentFeeCents)}, contribution ${money(v.contributionCents)}; $3-margin item price ${money(v.threeDollarPriceCents)}; $5-margin item price ${money(v.fiveDollarPriceCents)}`
          )
        ] : []),
        ...(p.warnings?.length ? [`  Warnings: ${p.warnings.join("; ")}`] : [])
      ].join("\n")).join("\n\n");
      setCatalog(`Customer-paid shipping review — ${result.reviewedVariants}/430 variants checked\nExisting unpublished Printify templates: ${result.inspectedTemplates}\nVariants under $5 target: ${result.adjustmentsSuggested} (NO PRICE CHANGES)\n${result.shippingPolicy}\n${result.explanation}\n${result.note}\n\n${rows}`);
      if (!result.complete) setCatalogError("Some Economy/Standard shipping rates could not be verified. Review warnings before approving prices.");
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Customer-paid shipping audit failed.");
    } finally {
      setCustomerShippingAuditLoading(false);
    }
  }

    async function showRemainingPriceProposals(){
    setCatalogError("");setCatalogCopied(false);
    try{
      const result=await authorizedRequest("/api/admin/proposed-unpriced-retail");
      if(!result.readOnly||!Array.isArray(result.styles)||result.styles.length!==20)
        throw new Error("Unexpected draft price review response.");
      const list=result.styles.map((style:{
        title:string;status:string;variants:Array<{
          option:string;productionCents:number;shippingCents:number;
          proposedRetailCents:number;estimatedTotalCents:number;
          contributionCents:number;shippingMethod:string
        }>
      })=>[
        style.title+(style.status==="hold-for-cost-review"?" — HOLD FOR COST REVIEW":" — approved retail price"),
        ...style.variants.map(v=>"  "+v.option+": item $"+(v.proposedRetailCents/100).toFixed(2)+
          " + "+v.shippingMethod+" shipping $"+(v.shippingCents/100).toFixed(2)+
          " = $"+(v.estimatedTotalCents/100).toFixed(2)+" before tax"+
          "; supplier cost $"+(v.productionCents/100).toFixed(2)+
          "; modeled contribution $"+(v.contributionCents/100).toFixed(2))
      ].join("\n"));
      setCatalog("PROPOSED merchandise prices — NOT approved or published\n"+
        "20 styles / 50 variants. Five styles flagged for high cost.\n"+
        "The calculations assume one US item and 2.9% + $0.30 processing fee; "+
        "they exclude taxes, surcharges, returns and actual delivery changes.\n\n"+
        list.join("\n\n"));
    }catch(error){setCatalogError(error instanceof Error?error.message:"Could not review prices.");}
  }
    const [costTemplatesLoading,setCostTemplatesLoading]=useState(false);
  const [costTemplatesOffset,setCostTemplatesOffset]=useState(0);
  const [costTemplatesResults,setCostTemplatesResults]=useState<string[]>([]);
  async function prepareUnpricedTemplates(){
    if(costTemplatesLoading)return;
    setCostTemplatesLoading(true);setCatalogError("");setCatalogCopied(false);
    let offset=costTemplatesOffset;
    const reports=offset===0?[]:[...costTemplatesResults];
    try{
      for(let page=0;page<10 && offset<20;page++){
        const {data}=await supabase.auth.getSession();
        if(!data.session)throw new Error("Please sign in to your owner account.");
        const response=await fetch("/api/admin/prepare-unpriced-cost-templates",{
          method:"POST",
          headers:{Authorization:"Bearer "+data.session.access_token,"Content-Type":"application/json"},
          body:JSON.stringify({offset,confirmed:true}),cache:"no-store"
        });
        const result=await response.json();
        if(!response.ok)throw new Error(result.error||"Template review failed.");
        if(!Array.isArray(result.items)||result.offset!==offset||
           result.processed<1||result.processed>2||result.templatesUnpublished!==true)
          throw new Error("Unexpected pricing template response.");
        reports.push(...result.items.map((entry:{
          title:string;status:string;templateId?:string;error?:string;
          costs?:Array<{variantId:number;costCents:number|null}>
        })=>[
          entry.title+" — "+entry.status,
          ...(entry.costs||[]).map(c=>"  Variant "+c.variantId+
            ": "+(c.costCents!==null?"supplier production $"+(c.costCents/100).toFixed(2):
              "supplier cost not returned")),
          ...(entry.error?["  "+entry.error]:[])
        ].join("\n")));
        offset+=result.processed;
        setCostTemplatesOffset(offset);
        setCostTemplatesResults([...reports]);
        setCatalog("UNPUBLISHED Printify supplier cost templates — "+offset+"/20 styles\n"+
          "DO NOT PRINT. Internal $199.99 placeholder is NOT a selling price.\n"+
          "No checkout, payments, production or publishing.\n\n"+reports.join("\n\n"));
        if(result.items.some((entry:{status:string})=>entry.status==="blocked"))
          throw new Error("A supplier template needs review before continuing.");
        if(result.nextOffset===null)break;
        if(result.nextOffset!==offset)throw new Error("Cost template sequence changed.");
      }
      if(offset===20)setCostTemplatesOffset(0);
    }catch(error){
      setCatalogError((error instanceof Error?error.message:"Supplier cost review failed.")+
        " Previous results remain below.");
    }finally{setCostTemplatesLoading(false);}
  }
  const [unpricedShippingLoading,setUnpricedShippingLoading]=useState(false);
  const [unpricedShippingOffset,setUnpricedShippingOffset]=useState(0);
  const [unpricedShippingReports,setUnpricedShippingReports]=useState<string[]>([]);
  async function reviewRemainingShipping(){
    if(unpricedShippingLoading)return;
    setUnpricedShippingLoading(true);setCatalogError("");setCatalogCopied(false);
    let offset=unpricedShippingOffset;
    const reports=offset===0?[]:[...unpricedShippingReports];
    try {
      for(let page=0;page<10&&offset<20;page++){
        const result=await authorizedRequest("/api/admin/audit-unpriced-shipping?offset="+offset);
        if(!result.readOnly||!Array.isArray(result.results)||result.offset!==offset||
           result.processed<1||result.processed>2)
          throw new Error("Unexpected shipping review response.");
        reports.push(...result.results.map((item:{
          title:string;provider:string;blueprintId:number;providerId:number;
          shippingReady:boolean;costStatus:string;
          variants:Array<{option:string;printAreaValid:boolean;available:boolean;
            shippingMethod:string|null;shippingCents:number|null;multipleUSRates:boolean}>
        })=>[
          item.title+" — "+item.provider+" ("+item.blueprintId+"/"+item.providerId+")",
          "  "+(item.shippingReady?"US catalog shipping verified":"Shipping needs review"),
          ...item.variants.map(v=>"  "+v.option+": "+(v.printAreaValid?"print area OK":"print area mismatch")+
            ", "+(v.available?"available":"availability check needed")+
            ", "+(v.shippingCents!==null?(v.shippingMethod+" shipping estimate $"+(v.shippingCents/100).toFixed(2)):"shipping unverified")+
            (v.multipleUSRates?" (multiple US rates)":"")),
          "  "+item.costStatus
        ].join("\n")));
        offset+=result.processed;
        setUnpricedShippingOffset(offset);
        setUnpricedShippingReports([...reports]);
        setCatalog("Remaining merchandise shipping review — "+offset+"/20 supplier-matched styles\n"+
          "Read-only — 2 styles still need supplier matching; no prices or checkout enabled.\n\n"+
          reports.join("\n\n"));
        if(result.nextOffset===null)break;
        if(result.nextOffset!==offset)throw new Error("Review batch sequence changed.");
      }
      if(offset===20)setUnpricedShippingOffset(0);
    }catch(error){
      setCatalogError((error instanceof Error?error.message:"Shipping review failed.")+
        " Results so far are saved here. Click again to continue.");
    }finally{setUnpricedShippingLoading(false);}
  }
    const [unpricedAuditLoading, setUnpricedAuditLoading] = useState(false);
  const [unpricedAuditOffset, setUnpricedAuditOffset] = useState(0);
  const [unpricedAuditReports, setUnpricedAuditReports] = useState<string[]>([]);
  async function auditUnpricedStyles() {
    if (unpricedAuditLoading) return;
    setUnpricedAuditLoading(true);
    setCatalogError("");
    setCatalogCopied(false);
    let offset=unpricedAuditOffset;
    const reports=offset===0?[]:[...unpricedAuditReports];
    try {
      // Two styles per request. Progress is preserved if the next supplier
      // request fails; no price, product or manufacturing writes occur.
      for(let page=0;page<11 && offset<22;page++) {
        const result=await authorizedRequest("/api/admin/audit-unpriced-styles?offset="+offset);
        if(!result.readOnly || !Array.isArray(result.results) || result.offset!==offset ||
           result.processed<1 || result.processed>2)
          throw new Error("Unexpected supplier audit response.");
        const next=result.results.map((p:{
          title:string;category:string;desiredVariants:number;
          checkedBlueprints:number;checkedProviders:number;lookupErrors:number;
          providerCandidates:Array<{blueprintId:number;blueprint:string;providerId:number;
            provider:string;variantsMatched:number;usShippable:number;allVariants:number;
            variantIds:number[]}>;
          status:string;
        })=> [
          p.title+" ("+p.category+")",
          "  Editor variants: "+p.desiredVariants,
          "  Candidate suppliers: "+p.providerCandidates.length,
          ...p.providerCandidates.slice(0,3).map(c=>
            "    "+c.blueprintId+"/"+c.providerId+" "+c.provider+" — "+c.variantsMatched+"/"+c.allVariants+
            " print areas, "+c.usShippable+"/"+c.allVariants+" US shipping"),
          "  Status: "+p.status,
          "  Catalog checks: "+p.checkedBlueprints+" blueprints / "+p.checkedProviders+
            " providers; lookup errors: "+p.lookupErrors
        ].join("\n")).join("\n\n");
        reports.push(next);
        offset+=result.processed;
        setUnpricedAuditOffset(offset);
        setUnpricedAuditReports([...reports]);
        setCatalog("Unpriced product supplier review — "+offset+"/22 styles reviewed\n"+
          "Read-only: no price, checkout or production changes.\n\n"+reports.join("\n\n"));
        if(result.nextOffset===null)break;
        if(result.nextOffset!==offset)throw new Error("Supplier audit batch sequence changed.");
      }
      if(offset===22)setUnpricedAuditOffset(0);
    }catch(err){
      setCatalogError((err instanceof Error?err.message:"Supplier review failed.")+
        " Completed results are shown below; use the button to continue.");
    }finally{
      setUnpricedAuditLoading(false);
    }
  }

    const [supplierAuditLoading, setSupplierAuditLoading] = useState(false);
  async function auditSupplierCheckout() {
    setSupplierAuditLoading(true);
    setCatalogError("");
    setCatalog("");
    setCatalogCopied(false);
    try {
      const result = await authorizedRequest("/api/admin/checkout-supplier-audit");
      if (!Array.isArray(result.products)) throw new Error("Unexpected audit response.");
      const report = result.products.map((p: {
        title: string;
        databaseId: string | null;
        blueprintId: number | null;
        providerId: number | null;
        providerName: string | null;
        editorVariants: number;
        inStockVariantsMatched: number;
        usShippingVariantsMatched: number;
        manufacturingCostsMatched: number;
        marginsCalculated: number;
        lowestMarginCents: number | null;
        highestMarginCents: number | null;
        belowFiveDollarMarginCount: number;
        suggestedPriceAdjustments: Array<{
          variantId:number; option:string; currentPriceCents:number;
          productionCents:number; highestUsShippingCents:number;
          marginBeforeCents:number; minimumPriceCents:number;
          suggestedPriceCents:number; marginAfterCents:number;
        }>;
        variantsWithMultipleShippingRates: number;
        retailFloorForFiveDollarContributionCents: number | null;
        historicCostsMatched: number;
        provisionalMarginsCalculated: number;
        lowestProvisionalMarginCents: number | null;
        highestProvisionalMarginCents: number | null;
        blockers: string[];
      }) => [
        p.title,
        `  Database: ${p.databaseId ? "Registered" : "Missing"}`,
        `  Supplier: ${p.blueprintId ?? "?"}/${p.providerId ?? "?"} ${p.providerName ?? "(unverified)"}`,
        `  Variants: ${p.inStockVariantsMatched}/${p.editorVariants} matched; US shipping: ${p.usShippingVariantsMatched}/${p.editorVariants}`,
        `  Manufacturing costs: ${p.manufacturingCostsMatched ?? 0}/${p.editorVariants}; margins calculable: ${p.marginsCalculated ?? 0}/${p.editorVariants}`,
        `  Planning margin range: ${p.lowestMarginCents === null ? "pending cost or US shipping data" : `${(p.lowestMarginCents / 100).toFixed(2)} to ${((p.highestMarginCents ?? p.lowestMarginCents) / 100).toFixed(2)}`} (worst to best listed US shipping; before adjustments)`,
        `  Multiple US shipping rates: ${p.variantsWithMultipleShippingRates ?? 0} variants; below $5 target in conservative scenario: ${p.belowFiveDollarMarginCount ?? 0}`,
        `  Planning price floor for $5 contribution: ${p.retailFloorForFiveDollarContributionCents == null ? "not available" : "$" + (p.retailFloorForFiveDollarContributionCents / 100).toFixed(2)} (upper bound across variants, not an automatic price change)`,
        `  Historic cost coverage (planning only): ${p.historicCostsMatched ?? 0}/${p.editorVariants} variants`,
        `  Provisional margin range: ${p.lowestProvisionalMarginCents == null ? "not available" : `${(p.lowestProvisionalMarginCents / 100).toFixed(2)}–${((p.highestProvisionalMarginCents ?? p.lowestProvisionalMarginCents) / 100).toFixed(2)}`} (${p.provisionalMarginsCalculated ?? 0} variants; not approved)`,
        ...(p.suggestedPriceAdjustments?.length ? [
          `  Suggested price review — ${p.suggestedPriceAdjustments.length} affected variants (NOT applied):`,
          ...p.suggestedPriceAdjustments.map(v => `    #${v.variantId} ${v.option}: ${(v.currentPriceCents/100).toFixed(2)}  ${(v.suggestedPriceCents/100).toFixed(2)} (modeled margin ${(v.marginBeforeCents/100).toFixed(2)}  ${(v.marginAfterCents/100).toFixed(2)})`)
        ] : []),
        `  Blockers: ${p.blockers.join("; ")}`
      ].join("\n")).join("\n\n");
      setCatalog(`Checkout readiness audit — ${result.registered}/${result.total} styles registered\nPrice adjustments suggested: ${result.adjustmentsNeeded ?? 0} variants (none applied)\nExisting Printify shop templates inspected: ${result.scannedShopProducts ?? 0}${result.shopCostsWarning ? " (" + result.shopCostsWarning + ")" : ""}\n${result.marginAssumption ?? ""}\n${result.historicCostNote ?? ""}\n\n${report}`);
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Checkout audit failed.");
    } finally {
      setSupplierAuditLoading(false);
    }
  }

  const [resolvingSuppliers, setResolvingSuppliers] = useState(false);
  async function resolveSupplierMappings() {
    setResolvingSuppliers(true);
    setCatalogError("");
    setCatalog("");
    setCatalogCopied(false);
    try {
      const result = await authorizedRequest("/api/admin/resolve-supplier-mappings");
      if (!Array.isArray(result.products)) throw new Error("Invalid supplier mapping results.");
      const report = result.products.map((p: {
        title:string; desiredVariants:number; blueprintsChecked:number; providersChecked:number;
        results:Array<{blueprintId:number;blueprintName:string;providerId:number;providerName:string;
          matchedVariants:number;availableVariants:number;printAreaCompatible:number;matchingIds:number[]}>;
        lookupErrors:number; status:string;
      }) => [
        p.title + " — " + p.status,
        `  Searched ${p.blueprintsChecked} blueprints, ${p.providersChecked} providers; lookup errors: ${p.lookupErrors}`,
        ...p.results.map(v => `  ${v.blueprintId}/${v.providerId} ${v.blueprintName} / ${v.providerName}: ${v.availableVariants}/${p.desiredVariants} available, ${v.printAreaCompatible} print-area matches (IDs: ${v.matchingIds.join(", ")})`)
      ].join("\n")).join("\n\n");
      setCatalog(report || "No matching mappings found.");
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : "Supplier lookup failed.");
    } finally {
      setResolvingSuppliers(false);
    }
  }

  const [templatesLoading, setTemplatesLoading] = useState(false);
  async function createInternalTemplates() {
    if (!window.confirm("Create the remaining UNPUBLISHED Printify templates? Large T-shirt styles will be split into groups of 100 variants or fewer. No orders, charges, publishing, or production.")) return;
    setTemplatesLoading(true);
    setCatalogError("");
    setCatalog("");
    setCatalogCopied(false);
    try {
      const {data} = await supabase.auth.getSession();
      if (!data.session) throw new Error("Please sign in to the owner account.");
      const outputs: string[] = [];
      let totalCreated = 0;
      let remaining = 14;
      let interrupted = false;
      // One explicit owner confirmation runs bounded sequential batches.
      for (let pass = 1; pass <= 6 && remaining > 0 && !interrupted; pass++) {
        const response = await fetch("/api/admin/create-printify-templates", {
          method:"POST",
          headers:{
            Authorization:"Bearer " + data.session.access_token,
            "Content-Type":"application/json",
          },
          body:JSON.stringify({confirmed:true}),
          cache:"no-store",
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Template creation was not completed.");
        totalCreated += Number(result.created ?? 0);
        remaining = Number(result.remaining ?? 0);
        interrupted = result.interrupted === true;
        const report = Array.isArray(result.results) ? result.results.map((row:{
          title:string;status:string;id?:string;variants?:number;reason?:string
        }) => [
          row.title + ": " + row.status,
          row.id ? "  Printify template: " + row.id : "",
          row.variants ? "  Variants: " + row.variants : "",
          row.reason ? "  Reason: " + row.reason : "",
        ].filter(Boolean).join("\n")).join("\n\n") : "";
        outputs.push("Batch " + pass + ":\n" + report);
        setCatalog("Internal templates: " + totalCreated + " new; " + remaining +
          " remaining.\nAll unpublished; no manufacturing.\n\n" + outputs.join("\n\n"));
        if (Number(result.created ?? 0) === 0 && remaining > 0) interrupted = true;
      }
      if (interrupted) setCatalogError("Template setup stopped after a supplier or validation error. Review the result before trying again.");
    } catch(err) {
      setCatalogError(err instanceof Error ? err.message : "Template creation failed.");
    } finally {
      setTemplatesLoading(false);
    }
  }

  async function copyCatalog() {
    try {
      await navigator.clipboard.writeText(catalog);
      setCatalogCopied(true);
    } catch {
      setCatalogError("Copy failed. Select and copy the results manually.");
    }
  }

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [error, setError] = useState("");
  const [ordersError, setOrdersError] = useState("");
  const [filter, setFilter] = useState("all");
  const [focusedOrderId, setFocusedOrderId] = useState<string | null>(null);
  useEffect(() => {
    if (!ordersLoaded || !focusedOrderId) return;
    const target = document.getElementById("order-card-" + focusedOrderId);
    target?.scrollIntoView({behavior:"smooth",block:"center"});
  }, [ordersLoaded, orders, focusedOrderId]);

  const [preview, setPreview] = useState<{ orderId: string; url: string } | null>(null);
  const [previewLoading, setPreviewLoading] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<{ orderId: string; message: string } | null>(null);

  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview.url); };
  }, [preview]);

  const [approving, setApproving] = useState<string | null>(null);
  const [approvalMessage, setApprovalMessage] = useState<{ orderId: string; message: string; error: boolean } | null>(null);

  const [fulfillmentMode, setFulfillmentMode] = useState("disabled");
  const [transferring, setTransferring] = useState<string | null>(null);
  const [transferMessage, setTransferMessage] = useState<{ orderId: string; message: string; error: boolean } | null>(null);

  const [creating, setCreating] = useState<string | null>(null);
  const [creationMessage, setCreationMessage] = useState<{ orderId: string; message: string; error: boolean } | null>(null);

  const [authorizing, setAuthorizing] = useState<string | null>(null);
  const [productionMessage, setProductionMessage] = useState<{ orderId: string; message: string; error: boolean } | null>(null);

  const [syncing, setSyncing] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<{ orderId: string; message: string; error: boolean } | null>(null);

  async function syncTracking(order: Order) {
    if (syncing || authorizing || creating || transferring || approving || ordersLoading || order.is_test || !order.printify_order_id) return;
    setSyncing(order.id);
    setSyncMessage(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Please sign in to your owner account.");
      const response = await fetch("/api/admin/sync-tracking", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id }),
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Tracking update failed.");
      setSyncMessage({ orderId: order.id, message: "Tracking information updated.", error: false });
    } catch (err) {
      setSyncMessage({ orderId: order.id, message: err instanceof Error ? err.message : "Tracking update failed.", error: true });
    } finally {
      await loadOrders();
      setSyncing(null);
    }
  }

  async function authorizeProduction(order: Order) {
    if (syncing || authorizing || creating || transferring || approving || ordersLoading || order.is_test || !order.canAuthorizeProduction || fulfillmentMode === "disabled") return;
    if (!window.confirm("FINAL AUTHORIZATION: Have you reviewed the actual artwork, shipping address and total manufacturing and shipping cost in Printify? Continuing requests production and may charge your Printify payment method. This cannot be safely undone. Proceed?")) return;
    setAuthorizing(order.id);
    setProductionMessage(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Please sign in to your owner account.");
      const response = await fetch("/api/admin/authorize-production", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, confirmed: true }),
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success || (!result.productionRequested && !result.alreadyAuthorized)) throw new Error(result.error || "Production submission could not be confirmed.");
      setProductionMessage({ orderId: order.id, message: "Production authorization recorded. Check Printify for manufacturing progress.", error: false });
    } catch (err) {
      setProductionMessage({ orderId: order.id, message: (err instanceof Error ? err.message : "Production submission could not be confirmed.") + " Review Stripe and Printify before taking further action. Do not retry blindly.", error: true });
    } finally {
      await loadOrders();
      setAuthorizing(null);
    }
  }

  async function createOrder(order: Order) {
    if (syncing || authorizing || creating || transferring || approving || ordersLoading || order.is_test || !order.canCreatePrintifyOrder || fulfillmentMode === "disabled") return;
    if (!window.confirm("Create this live order in Printify? Customer artwork and shipping details will be sent to Printify. Proceed only if manual order submission is enabled in Printify. This action does not explicitly request production.")) return;
    setCreating(order.id);
    setCreationMessage(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Please sign in to your owner account.");
      const response = await fetch("/api/admin/create-printify-order", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, confirmed: true }),
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Order creation could not be confirmed.");
      setCreationMessage({ orderId: order.id, message: "Printify order recorded. Review its status in Printify before authorizing production.", error: false });
    } catch (err) {
      setCreationMessage({ orderId: order.id, message: (err instanceof Error ? err.message : "Order creation could not be confirmed.") + " Review Printify before retrying.", error: true });
    } finally {
      await loadOrders();
      setCreating(null);
    }
  }

  // Owner 12/26: finish an order held while Printify was still adding tax.
  const [finishing, setFinishing] = useState<string | null>(null);
  const [finishMessage, setFinishMessage] = useState<{ orderId: string; message: string; error: boolean } | null>(null);
  async function finishPrintifyOrder(order: Order) {
    if (finishing) return;
    setFinishing(order.id); setFinishMessage(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Please sign in to your owner account.");
      const r = await fetch("/api/admin/finish-printify-order", { method: "POST", cache: "no-store",
        headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(String(j.error ?? "Couldn't finish this order."));
      setFinishMessage({ orderId: order.id, message: String(j.message ?? "Done."), error: false });
    } catch (e) {
      setFinishMessage({ orderId: order.id, message: e instanceof Error ? e.message : "Couldn't finish this order.", error: true });
    } finally { setFinishing(null); }
  }
  async function transferArtwork(order: Order) {
    if (syncing || authorizing || creating || transferring || order.is_test || !order.canTransferArtwork || fulfillmentMode === "disabled") return;
    if (!window.confirm("Transfer the approved customer artwork to Printify? This uploads artwork only and does not create a production order.")) return;
    setTransferring(order.id);
    setTransferMessage(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Please sign in to your owner account.");
      const response = await fetch("/api/admin/transfer-artwork", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, confirmed: true }),
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Transfer could not be confirmed.");
      setTransferMessage({ orderId: order.id, message: "Artwork received by Printify. No production order submitted.", error: false });
    } catch (err) {
      setTransferMessage({ orderId: order.id, message: (err instanceof Error ? err.message : "Transfer could not be confirmed.") + " Review the current status before retrying.", error: true });
    } finally {
      await loadOrders();
      setTransferring(null);
    }
  }

  async function approveOrder(order: Order) {
    if (syncing || authorizing || creating || approving || order.is_test || order.excludedFromProduction || preview?.orderId !== order.id) return;
    if (!window.confirm("Approve this reviewed artwork and shipping information for production? This records approval only and does not submit or charge the order.")) return;
    setApproving(order.id);
    setApprovalMessage(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Please sign in to your owner account.");
      const response = await fetch("/api/admin/approve-order", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, confirmed: true }),
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok || !result.success || !result.approvedAt) throw new Error(result.error || "Approval failed.");
      setOrders(current => current.map(item => item.id === order.id ? { ...item, fulfillment_approved_at: result.approvedAt } : item));
      setApprovalMessage({ orderId: order.id, message: "Production approval recorded. Nothing submitted to Printify.", error: false });
      await loadOrders();
    } catch (err) {
      setApprovalMessage({ orderId: order.id, message: err instanceof Error ? err.message : "Approval failed.", error: true });
    } finally {
      setApproving(null);
    }
  }

  async function viewArtwork(orderId: string) {
    setPreview(null);
    setPreviewError(null);
    setPreviewLoading(orderId);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Please sign in to your owner account.");
      const response = await fetch(`/api/admin/artwork?orderId=${encodeURIComponent(orderId)}`, {
        headers: { Authorization: `Bearer ${data.session.access_token}` },
        cache: "no-store",
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || "Artwork could not be loaded.");
      }
      if (!response.headers.get("content-type")?.startsWith("image/png")) {
        throw new Error("Unexpected artwork format.");
      }
      setPreview({ orderId, url: URL.createObjectURL(await response.blob()) });
    } catch (err) {
      setPreviewError({ orderId, message: err instanceof Error ? err.message : "Artwork could not be loaded." });
    } finally {
      setPreviewLoading(null);
    }
  }

  async function checkConnection() {
    setLoading(true);
    setError("");
    setHealth(null);

    try {
      setHealth(
        await authorizedRequest("/api/keepsake-health")
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Connection failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadOrders() {
    setPreview(null);
    setPreviewError(null);
    setOrdersLoading(true);
    setOrdersError("");
    setOrders([]);
    setOrdersLoaded(false);

    try {
      const result = await authorizedRequest("/api/admin/orders");
      setOrders(result.orders || []);
      setFulfillmentMode(result.fulfillmentMode || "disabled");
      setOrdersLoaded(true);
    } catch (err) {
      setOrdersError(
        err instanceof Error ? err.message : "Unable to load orders."
      );
    } finally {
      setOrdersLoading(false);
    }
  }

  // Keep the genuine Dec 5 live-payment verification in audit history, not
  // the active sales queue. API supplies the exact exclusion flag and also
  // disables supplier fulfillment eligibility for that record.
  const verificationOrderCount = orders.filter(order => order.excludedFromProduction).length;
  // Display only (owner 12/22): once Printify has the order and is making or shipping it,
  // there is nothing for the owner to do, so it stops showing as "waiting".
  const atPrintify = (o: Order) => !!o.printify_order_id && (!!o.printify_production_at ||
    ["in-production","fulfilled","partially-fulfilled","shipped","delivered"].includes((o.printify_status || "").toLowerCase()));
  const delivered = (o: Order) => (o.printify_status || "").toLowerCase() === "delivered" ||
    ((o.printify_shipments || []).length > 0 && (o.printify_shipments || []).every(sh => !!sh.delivered_at));
  const stageOf = (o: Order) => delivered(o) ? "Delivered" : (o.printify_fulfilled_at || (o.printify_shipments || []).length > 0) ? "Shipped" : "Being made";
  const needsYou = (o: Order) => !o.is_test && !o.excludedFromProduction && o.status === "paid" &&
    !atPrintify(o) && !["submitted","shipped","delivered"].includes(o.fulfillment_status);
  const visibleOrders = orders.filter(order => {
    if (filter === "verification") return order.excludedFromProduction === true;
    if (order.excludedFromProduction) return false;
    if (filter === "test") return order.is_test;
    if (filter === "live") return !order.is_test;
    if (filter === "sent") return !order.is_test && atPrintify(order);
    if (filter === "everything") return true;
    return needsYou(order);
  });

  return (
    <main style={{
      minHeight: "100vh",
      background: "#FCF5EB",
      padding: "40px 20px",
      color: "#493B43",
      fontFamily: "Arial, sans-serif",
      overflowWrap: "anywhere"
    }}>
      <div style={{ maxWidth: 1000, margin: "auto" }}>
        <a href="/">Home</a>

        <h1>NOVÉA Management</h1>
        <p style={{display:"flex",flexWrap:"wrap",gap:10,margin:"0 0 18px"}}>
          <a href="/admin/health" style={{background:"#2F6B3E",color:"#fff",padding:"9px 14px",borderRadius:18,fontWeight:700,textDecoration:"none"}}>✅ Site check (one button)</a>
          <a href="/admin/checks" style={{background:"#652C46",color:"#fff",padding:"9px 14px",borderRadius:18,fontWeight:700,textDecoration:"none"}}>Store checks</a>
          <a href="/admin/print-areas" style={{background:"#652C46",color:"#fff",padding:"9px 14px",borderRadius:18,fontWeight:700,textDecoration:"none"}}>Print area check</a>
          <a href="/admin/price-preview" style={{background:"#652C46",color:"#fff",padding:"9px 14px",borderRadius:18,fontWeight:700,textDecoration:"none"}}>New prices (Printify + $5)</a>
          <a href="/admin/logo-photos" style={{background:"#652C46",color:"#fff",padding:"9px 14px",borderRadius:18,fontWeight:700,textDecoration:"none"}}>Find Printify logo photos</a>
          <a href="/admin/clean-previews" style={{background:"#652C46",color:"#fff",padding:"9px 14px",borderRadius:18,fontWeight:700,textDecoration:"none"}}>Clean preview pictures</a>
          <a href="/admin/printify-pull" style={{background:"#652C46",color:"#fff",padding:"9px 14px",borderRadius:18,fontWeight:700,textDecoration:"none"}}>Pull designs from Printify</a>
          <a href="/admin/artists" style={{background:"#652C46",color:"#fff",padding:"9px 14px",borderRadius:18,fontWeight:700,textDecoration:"none"}}>Artist submissions</a>
          <a href="/admin/bulk-requests" style={{background:"#652C46",color:"#fff",padding:"9px 14px",borderRadius:18,fontWeight:700,textDecoration:"none"}}>Bulk order requests</a>
          <a href="/admin/artist-earnings" style={{background:"#652C46",color:"#fff",padding:"9px 14px",borderRadius:18,fontWeight:700,textDecoration:"none"}}>Artist earnings</a>
          <a href="/admin/fix-product" style={{background:"#fff",color:"#652C46",border:"2px solid #652C46",padding:"7px 14px",borderRadius:18,fontWeight:700,textDecoration:"none"}}>Fix a product / change prices</a>
        </p>
        <p style={{background:"#EEF6EF",border:"1px solid #4F8A5E",borderRadius:10,padding:"10px 12px",margin:"0 0 10px",fontSize:14}}>
          <b>✅ Safe to press anytime:</b> Site check and Store checks only look. They never change anything.</p>
        <p role="note" style={{background:"#FDECEF",border:"2px solid #8a1f3d",borderRadius:10,padding:"10px 12px",margin:"0 0 18px",fontSize:15,color:"#5c1428"}}>
          <b>⚠️ Everything below this line can make changes</b> (hide or show products and photos, set prices, turn products on).
          Read the confirmation before saying yes. If you&apos;re not sure, ask first.</p>
        <HiddenPhotosPanel/>
        <HiddenProductsPanel/>
        <section style={{...panelStyle,background:"#EEF6EF",border:"2px solid #4F8A5E"}}>
          <h2 style={{marginTop:0,color:"#2F5E3B"}}>Price &amp; Activate Everything</h2>
          <p>One click: turns on every already-priced product, then checks U.S. suppliers,
            reads real Printify costs for every size and color, sets $5-profit prices with
            free U.S. shipping included, and turns on checkout for everything that passes.
            No orders, charges or production. Approved prices are never changed.</p>
          <button type="button" style={{...buttonStyle,background:"#4F8A5E",color:"white",
            fontSize:17,padding:"13px 20px"}} onClick={()=>{
              if(!window.confirm("Price & activate everything? Checkout turns on for every "+
                "product that passes its U.S. supplier, exact cost, shipping and $5 profit "+
                "checks. Hidden DO NOT PRINT Printify cost records are created where a cost "+
                "is missing. No orders, charges or production. Approved prices are not changed. "+
                "Keep the next page open until it says Finished."))return;
              window.location.href="/admin/expansion-288?auto=everything";
            }}>
            Price &amp; Activate Everything
          </button>
          <p style={{marginBottom:0}}>One product missing sizes, colors or photos?{" "}
            <a href="/admin/fix-product" style={{color:"#2F5E3B",fontWeight:700}}>
              Fix a product or change prices →</a> · <a href="/admin/shop-check" style={{color:"#2f6b3f",fontWeight:700}}>Shop check →</a>
            {" · "}<a href="/admin/checks" style={{color:"#2f6b3f",fontWeight:700}}>Low profits &amp; new products →</a></p>
        </section>
        <section style={{...panelStyle,background:"#F7EDF1"}}>
          <h2 style={{marginTop:0}}>Fixed-Price Review</h2>
          <p>Review all product prices and find missing supplier costs without changing customer prices.</p>
          <a href="/admin/fixed-prices" style={{...buttonStyle,display:"inline-block",textDecoration:"none",color:"#342d36"}}>
            Check All Product Prices &amp; Find Missing Prices
          </a>
        </section>
        <section style={panelStyle} aria-labelledby="live-orders-queue">
          <h2 id="live-orders-queue">Your paid orders</h2>
          <p>Good orders go to Printify automatically. If something looks wrong (artwork, address, payment or cost), the order waits here and you get an email.</p>
          <button type="button" style={buttonStyle}
            disabled={ordersLoading}
            onClick={() => {
              setFilter("all");
              void loadOrders();
              document.getElementById("order-management")?.scrollIntoView({behavior:"smooth",block:"start"});
            }}>
            {ordersLoading ? "Loading paid orders..." : "Show my paid orders"}
          </button>
          {ordersLoaded && (
            <p role="status" style={{fontWeight:700,color:"#652C46",marginBottom:0}}>
              {orders.filter(needsYou).length}
              {" "}paid order(s) waiting for you
              {orders.filter(o=>!o.is_test&&atPrintify(o)&&!delivered(o)).length>0&&<> · {orders.filter(o=>!o.is_test&&atPrintify(o)&&!delivered(o)).length} at Printify (nothing to do)</>}.
            </p>
          )}
          <p style={{fontSize:13,lineHeight:1.7,color:"#604F55"}}>
            For an order that's waiting: check the picture and address, approve it, then send it to Printify.
            The last step can charge your Printify card. Test orders are never made.
          </p>
          <a href="/creative-studio/products" style={{color:"#652C46",fontWeight:700}}>
            See the shop as customers do
          </a>
        </section>        <section style={{
          ...panelStyle,
          background: "#E0E6D9"
        }}>
          <h2 id="order-management">Order Management</h2>          <div style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            alignItems: "center"
          }}>
            <button
              onClick={loadOrders}
              disabled={syncing !== null || authorizing !== null || creating !== null || transferring !== null || ordersLoading || previewLoading !== null || approving !== null}
              style={buttonStyle}
            >
              {ordersLoading ? "Loading..." : "Load Orders"}
            </button>

            <select
              value={filter}
              onChange={(e) => { setPreview(null); setPreviewError(null); setFilter(e.target.value); }}
              disabled={syncing !== null || authorizing !== null || previewLoading !== null || approving !== null}
              aria-label="Filter orders"
              style={{
                padding: 12,
                borderRadius: 8,
                border: "1px solid #B9B9B9"
              }}
            >
              <option value="all">Needs you</option>
              <option value="sent">At Printify (nothing to do)</option>
              <option value="live">All customer orders</option>
              <option value="everything">Everything</option>
              <option value="test">Test Orders</option>
              <option value="verification">Owner Verification History</option>
            </select>
          </div>

          {ordersError && (
            <p style={{ color: "#A33" }}>{ordersError}</p>
          )}

          {ordersLoaded && (
            <>
              <p>
                Showing {visibleOrders.length} {filter === "verification" ? "owner verification " : filter === "all" ? "" : ""}order(s){filter === "all" ? " that need you" : ""}
                {verificationOrderCount > 0 && filter !== "verification" && (
                  <> · {verificationOrderCount} historical verification purchase{verificationOrderCount === 1 ? "" : "s"} excluded from this queue</>
                )}
              </p>
              {verificationOrderCount > 0 && filter !== "verification" && (
                <p style={{fontSize:14,color:"#6B5E62"}}>
                  The December 5 owner verification payment remains in the accounting history,
                  but is excluded from production. To view it, choose <strong>Owner Verification History</strong>.
                </p>
              )}

              {visibleOrders.length === 0 && (
                <p>{filter === "all" ? "✅ Nothing needs you right now. Orders already at Printify are under \"At Printify (nothing to do)\"." : "No orders found."}</p>
              )}

              {visibleOrders.map((order) => {
                const total =
                  order.amount_paid_cents !== null
                    ? order.amount_paid_cents / 100
                    : Number(order.item_price) * order.quantity
                      + Number(order.shipping_amount || 0);

                const costs = [order.printify_production_cost_cents, order.printify_shipping_cost_cents, order.printify_tax_cents];
                const verified = costs.every(v => typeof v === "number" && Number.isSafeInteger(v) && v >= 0) && typeof order.printify_total_cost_cents === "number" && costs.reduce<number>((sum, v) => sum + (v ?? 0), 0) === order.printify_total_cost_cents;
                const fee = Math.round(total * 100 * 0.029) + 30;
                const profit = verified && !order.is_test && order.currency === "usd" ? (Math.round(total * 100) - fee - order.printify_total_cost_cents!) / 100 : null;
                const money = (v?: number | null) => typeof v === "number" && Number.isFinite(v) ? `$${(v / 100).toFixed(2)}` : "Pending";
                const shippingName = ({1: "Standard", 2: "Priority", 3: "Express", 4: "Economy"} as Record<number, string>)[order.printify_shipping_method ?? 0] || "Pending";
                return (
                  <article key={order.id} id={"order-card-" + order.id} style={{
                    background: focusedOrderId === order.id ? "#FFFCF0" : "#FFF",
                    outline: focusedOrderId === order.id ? "2px solid #A58D79" : "none",
                    borderRadius: 12,
                    padding: 20,
                    marginTop: 15,
                    lineHeight: 1.8
                  }}>
                    <div style={{
                      display: "flex",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 10
                    }}>
                      <strong>
                        {order.product_name || "Keepsake Order"}
                      </strong>

                      <span style={{
                        background: order.excludedFromProduction || order.is_test
                          ? "#EEE5D8"
                          : "#E0E6D9",
                        padding: "4px 12px",
                        borderRadius: 20
                      }}>
                        {order.excludedFromProduction ? "OWNER VERIFICATION — NO PRODUCTION" : order.is_test ? "TEST ORDER" : "LIVE ORDER"}
                      </span>
                      {!order.is_test && atPrintify(order) && <span style={{background:"#EEF6EF",color:"#2F5E3B",border:"1px solid #4F8A5E",padding:"4px 12px",borderRadius:20,fontWeight:700}}>✅ {stageOf(order)} · nothing to do</span>}
                    </div>

                    {order.excludedFromProduction && (
                      <p role="note" style={{border:"1px solid #D7B9AC",background:"#FCF5EB",padding:12,borderRadius:9,fontWeight:700,color:"#652C46"}}>
                        Historical live-payment verification purchase. The payment record is retained, but this order must never be fulfilled or submitted to Printify.
                      </p>
                    )}
                    <p>
                      {new Date(order.created_at).toLocaleString()}
                    </p>

                    <div>Order ID: {order.id}</div>
                    <div>Quantity: {order.quantity}</div>
                    <div>
                      Amount paid: ${total.toFixed(2)}{" "}
                      {(order.currency || "usd").toUpperCase()}
                    </div>
                    <div>Payment status: {order.status}</div>
                    <div>
                      Design approved: {order.design_approved_at ? "Yes" : "No"}
                    </div>
                    <div>
                      Fulfillment: {order.fulfillment_status || "not_submitted"}
                    </div>

                    <hr />

                    <strong>Approved Artwork</strong>
                    <div style={{ margin: "12px 0" }}>
                      <button style={buttonStyle}
                        disabled={syncing !== null || authorizing !== null || !order.design_approved_at || previewLoading !== null || approving !== null}
                        onClick={() => viewArtwork(order.id)}>
                        {previewLoading === order.id ? "Loading artwork..." : "View Approved Artwork"}
                      </button>
                    </div>
                    {previewError?.orderId === order.id && (
                      <p role="alert" style={{ color: "#A33" }}>{previewError.message}</p>
                    )}
                    {preview?.orderId === order.id && (
                      <div style={{ marginBottom: 16 }}>
                        <p style={{ color: "#426747" }}>Artwork matches recorded customer approval.</p>
                        <img src={preview.url} alt="Approved customer print artwork" style={{ display: "block", width: "100%", height: "auto", border: "1px solid #DDD5CC", borderRadius: 8 }} />
                        <button style={{ ...buttonStyle, marginTop: 12 }} onClick={() => setPreview(null)}>Close Preview</button>
                      </div>
                    )}
                    <hr />

                    <strong>Shipping Information</strong>

                    {order.shipping ? (
                      <div>
                        <div>{order.shipping.recipient_name}</div>
                        <div>{order.shipping.address_line1}</div>
                        {order.shipping.address_line2 && (
                          <div>{order.shipping.address_line2}</div>
                        )}
                        <div>
                          {order.shipping.city}, {order.shipping.state}{" "}
                          {order.shipping.postal_code}
                        </div>
                        <div>{order.shipping.country}</div>
                        <div>{order.shipping.email}</div>
                        <div>{order.shipping.phone || "No phone recorded"}</div>
                      </div>
                    ) : (
                      <p>No shipping record available.</p>
                    )}

                    <hr />

                    <strong>Production Approval</strong>
                    {order.excludedFromProduction ? (
                      <p>Owner verification purchase — production permanently disabled.</p>
                    ) : order.is_test ? (
                      <p>Test order — production approval disabled.</p>
                    ) : order.fulfillment_approved_at ? (
                      <p style={{ color: "#426747" }}>Approved for production: {new Date(order.fulfillment_approved_at).toLocaleString()}</p>
                    ) : (
                      <div>
                        <p><strong>Customer approval is already recorded.</strong> This is a separate owner decision to release the paid order for production. First click <strong>View Approved Artwork</strong> above and compare the exact stored print file with what the customer ordered. Do not approve if the artwork differs.</p>
                        {preview?.orderId !== order.id && <p style={{color:"#8B3149",fontWeight:700}}>Production approval remains locked until you open and inspect this order's saved artwork.</p>}
                        <button style={buttonStyle} disabled={syncing !== null || authorizing !== null || creating !== null || transferring !== null || approving !== null || ordersLoading || previewLoading !== null || preview?.orderId !== order.id || order.status !== "paid" || !order.shipping || !order.design_approved_at || order.fulfillment_status !== "not_submitted" || !!order.printify_order_id} onClick={() => approveOrder(order)}>
                          {approving === order.id ? "Recording approval..." : "Approve for Production"}
                        </button>
                      </div>
                    )}
                    {approvalMessage?.orderId === order.id && <p role="status" style={{ color: approvalMessage.error ? "#A33" : "#426747" }}>{approvalMessage.message}</p>}
                    <hr />
                    <strong>Artwork Transfer</strong>
                    <div>Status: {({ not_uploaded: "Not uploaded", uploading: "Uploading — review if interrupted", uploaded: "Uploaded", review_required: "Review required" } as Record<string, string>)[order.artwork_transfer_status] || order.artwork_transfer_status || "Not uploaded"}</div>
                    {order.printify_artwork_id && <div>Printify artwork ID: {order.printify_artwork_id}</div>}
                    {order.artwork_transferred_at && <div>Transferred: {new Date(order.artwork_transferred_at).toLocaleString()}</div>}
                    {order.artwork_transfer_error && <p role="alert" style={{ color: "#A33" }}>{order.artwork_transfer_error}</p>}
                    {order.excludedFromProduction ? <p>Owner verification purchase — artwork transfer permanently disabled.</p> : order.is_test ? <p>Test order — artwork transfer disabled.</p> : fulfillmentMode === "disabled" ? <p>Fulfillment is disabled.</p> : order.canTransferArtwork ? (
                      <button style={buttonStyle} disabled={syncing !== null || authorizing !== null || creating !== null || transferring !== null || approving !== null || ordersLoading} onClick={() => transferArtwork(order)}>{transferring === order.id ? "Transferring..." : "Transfer Artwork to Printify"}</button>
                    ) : <p>Artwork transfer is not currently available for this order.</p>}
                    {transferMessage?.orderId === order.id && <p role="status" style={{ color: transferMessage.error ? "#A33" : "#426747" }}>{transferMessage.message}</p>}
                    <hr />
                    <strong>Printify Order Creation</strong>
                    <div>Status: {order.fulfillment_status === "created" ? "Created — review in Printify" : order.fulfillment_status === "processing" ? "Creation in progress — review if interrupted" : order.fulfillment_status === "review_required" ? (atPrintify(order) ? "At Printify — " + stageOf(order).toLowerCase() : "Manual review required") : order.fulfillment_status || "not_submitted"}</div>
                    {order.fulfillment_error && !atPrintify(order) && <p role="alert" style={{ color: "#A33" }}>{order.fulfillment_error}</p>}
                    {order.printify_order_id && order.fulfillment_status === "review_required" && !order.production_authorized_at && !atPrintify(order) && !order.is_test && !order.excludedFromProduction && <div>
                      <button style={buttonStyle} disabled={finishing !== null} onClick={() => finishPrintifyOrder(order)}>
                        {finishing === order.id ? "Checking…" : "Finish Printify order"}</button>
                      <p style={{fontSize:12,color:"#666",margin:"4px 0 0"}}>Checks the payment and Printify&apos;s final cost, then puts it back in line. It never makes a second Printify order.</p>
                      {finishMessage?.orderId === order.id && <p role="status" style={{ color: finishMessage.error ? "#A33" : "#426747" }}>{finishMessage.message}</p>}
                    </div>}
                    {order.excludedFromProduction ? <p>Owner verification purchase — Printify order creation permanently disabled.</p> : order.is_test ? <p>Test order — Printify order creation disabled.</p> : order.printify_order_id ? <p>{atPrintify(order) ? "Printify has this order. Nothing to do." : "Printify order already recorded. Review its status before production."}</p> : fulfillmentMode === "disabled" ? <p>Fulfillment is disabled.</p> : order.canCreatePrintifyOrder ? (
                      <button style={buttonStyle} disabled={syncing !== null || authorizing !== null || creating !== null || transferring !== null || approving !== null || ordersLoading} onClick={() => createOrder(order)}>{creating === order.id ? "Creating order..." : "Create Printify Order"}</button>
                    ) : <p>Order creation is not currently available.</p>}
                    {creationMessage?.orderId === order.id && <p role="status" style={{ color: creationMessage.error ? "#A33" : "#426747" }}>{creationMessage.message}</p>}
                    <div>
                      Printify order: {order.printify_order_id || "Not submitted"}
                    </div>
                    <div>
                      Carrier: {order.shipping_carrier || "Pending"}
                    </div>
                    <div>
                      Tracking: {order.tracking_number || "Pending"}
                    </div>
                    <hr />
                    <strong>Shipping & Tracking</strong>
                    <div>Printify status: {order.printify_status || "Pending"}</div>
                    {order.tracking_synced_at && <div>Last updated: {new Date(order.tracking_synced_at).toLocaleString()}</div>}
                    {order.printify_production_at && <div>Production requested: {new Date(order.printify_production_at).toLocaleString()}</div>}
                    {order.printify_fulfilled_at && <div>Fulfilled: {new Date(order.printify_fulfilled_at).toLocaleString()}</div>}
                    {order.tracking_sync_error && <p role="alert" style={{ color: "#A33" }}>{order.tracking_sync_error}</p>}
                    {(order.printify_shipments || []).map((shipment, index) => (
                      <div key={index} style={{ margin: "10px 0" }}>
                        <strong>Package {index + 1}</strong>
                        <div>Carrier: {shipment.carrier || "Pending"}</div>
                        <div>Tracking: {shipment.tracking_number || "Pending"}</div>
                        {shipment.tracking_url?.startsWith("https://") && <a href={shipment.tracking_url} target="_blank" rel="noopener noreferrer">Track package</a>}
                        {shipment.delivered_at && <div>Delivered: {new Date(shipment.delivered_at).toLocaleString()}</div>}
                      </div>
                    ))}
                    {order.is_test ? <p>Test order — tracking synchronization disabled.</p> : !order.printify_order_id ? <p>Tracking becomes available after a Printify order is recorded.</p> : (
                      <button style={buttonStyle} disabled={syncing !== null || authorizing !== null || creating !== null || transferring !== null || approving !== null || ordersLoading || previewLoading !== null} onClick={() => syncTracking(order)}>{syncing === order.id ? "Updating tracking..." : "Refresh Shipping & Tracking"}</button>
                    )}
                    {syncMessage?.orderId === order.id && <p role="status" style={{ color: syncMessage.error ? "#A33" : "#426747" }}>{syncMessage.message}</p>}


                    <hr />
                    <strong>Fulfillment Costs & Estimated Profit</strong>
                    <div>Personalized product: {order.product_creation_status || "Not created"}</div>
                    {order.printify_product_id && <div>Printify product ID: {order.printify_product_id}</div>}
                    {order.product_creation_error && <p role="alert" style={{ color: "#A33" }}>{order.product_creation_error}</p>}
                    {order.is_test ? <p>Test order — no actual fulfillment costs or profit.</p> : (
                      <div style={{ background: "#FCF5EB", padding: 16, borderRadius: 10, margin: "12px 0" }}>
                        <div>Selected shipping: {shippingName}</div>
                        <div>Manufacturing: {money(order.printify_production_cost_cents)}</div>
                        <div>Shipping: {money(order.printify_shipping_cost_cents)}</div>
                        <div>Supplier tax: {money(order.printify_tax_cents)}</div>
                        <div><strong>Total fulfillment: {verified ? money(order.printify_total_cost_cents) : "Pending verification"}</strong></div>
                        <div>Approved cost limit: {money(order.maxFulfillmentCostCents)}</div>
                        {profit !== null && <><div>Estimated Stripe fee: {money(fee)}</div><div><strong>Estimated profit: ${profit.toFixed(2)}</strong></div><p style={{ fontSize: 13 }}>Assumes 2.9% + $0.30 card fee; excludes other taxes, refunds and overhead.</p></>}
                        {!verified && <p>Final costs must be verified before manufacturing.</p>}
                      </div>
                    )}
                    <hr />
                    <strong>Final Manufacturing Authorization</strong>
                    {order.production_authorization_started_at && <div>Authorization started: {new Date(order.production_authorization_started_at).toLocaleString()}</div>}
                    {order.production_authorized_at && <div>Authorized: {new Date(order.production_authorized_at).toLocaleString()}</div>}
                    {order.fulfillment_submitted_at && <div>Submitted: {new Date(order.fulfillment_submitted_at).toLocaleString()}</div>}
                    {order.excludedFromProduction ? <p>Owner verification purchase — manufacturing authorization permanently disabled.</p> : order.is_test ? <p>Test order — manufacturing authorization disabled.</p> : atPrintify(order) ? (
                      <p style={{ color: "#426747" }}>Printify is {stageOf(order) === "Being made" ? "making" : stageOf(order) === "Shipped" ? "shipping" : "done with"} this order. Nothing to do. Do not submit again.</p>
                    ) : order.fulfillment_status === "review_required" || order.fulfillment_status === "authorizing" ? (
                      <p role="alert" style={{ color: "#A33" }}>Manual review required if interrupted. Check Stripe and Printify before taking further action. Do not submit again.</p>
                    ) : order.production_authorized_at || order.fulfillment_submitted_at ? (
                      <p style={{ color: "#426747" }}>Production authorization recorded. Check Printify for current manufacturing status.</p>
                    ) : fulfillmentMode === "disabled" ? <p>Fulfillment is disabled.</p> : order.canAuthorizeProduction && verified && typeof order.maxFulfillmentCostCents === "number" && order.printify_total_cost_cents! <= order.maxFulfillmentCostCents ? (
                      <div>
                        <p>Review print-ready artwork, shipping details and actual manufacturing and shipping costs in Printify first. Authorization may charge your payment method.</p>
                        <button style={{ ...buttonStyle, background: "#EEE5D8" }} disabled={syncing !== null || authorizing !== null || creating !== null || transferring !== null || approving !== null || ordersLoading || previewLoading !== null} onClick={() => authorizeProduction(order)}>{authorizing === order.id ? "Authorizing..." : "Authorize Production"}</button>
                      </div>
                    ) : <p>Manufacturing authorization is not currently available.</p>}
                    {productionMessage?.orderId === order.id && <p role="status" style={{ color: productionMessage.error ? "#A33" : "#426747" }}>{productionMessage.message}</p>}
                  </article>
                );
              })}
            </>
          )}
        </section>

        {/* Old launch-time setup tools: hidden from the page (owner 12/22). Code kept; set SHOW_OLD_SETUP = true to bring back. */}
        {SHOW_OLD_SETUP && (
        <details style={{...panelStyle,marginTop:24}}><summary style={{cursor:"pointer",fontWeight:700}}>Advanced supplier setup &amp; diagnostics</summary>
        <SupplierRecoveryControl />
        <p>Private owner dashboard</p>
        <section style={{...panelStyle,background:"#EAF2F7",
          border:"2px solid #BFD3E3"}}>
          <h2 style={{marginTop:0}}>
            Activate Approved Products — Skip Four Problem Shirts
          </h2>
          <p style={{lineHeight:1.6}}>
            Move forward with already-approved merchandise and verified U.S.
            suppliers. The four neck-print apparel styles stay on HOLD.
            Register eligible product listings with one owner-only action;
            no payment or Printify order is created by activation.
            Each real checkout still verifies its exact supplier and cost.
          </p>
          <a href="/admin/activate-ready"
            style={{...buttonStyle,display:"inline-block",
              textDecoration:"none",color:"#342d36"}}>
            Open Approved Product Activation
          </a>
        </section>
        <section style={{...panelStyle,background:"#FFFDFB"}}>
          <h2 style={{marginTop:0}}>Remaining merchandise: U.S. supplier and pricing approval</h2>
          <p>Review unreleased clothing, totes, stickers, and accessories against
             fixed U.S. suppliers, real print areas, current basic shipping and
             private exact manufacturing costs. The review calculates proposed
             shipping-included .99 prices but cannot enable checkout or place orders.</p>
          <a href="/admin/supplier-pricing"
             style={{...buttonStyle,display:"inline-block",textDecoration:"none",color:"#342d36"}}>
            Open Supplier &amp; Pricing Approval Review
          </a>
        </section>
        <section style={panelStyle} aria-labelledby="apparel-owner-cost-audit">
          <h2 id="apparel-owner-cost-audit">Baby &amp; Kids — Exact Cost &amp; Price Review</h2>
          <p style={{lineHeight:1.6}}>
            Check 15 selected baby, toddler and youth clothing styles against
            fixed U.S. print providers, available variants, live U.S. shipping,
            and <strong>full individual Printify shop-product</strong> manufacturing
            costs. When a print layout cannot be matched, the private copied
            report includes the exact expected and recorded positions, methods,
            and image counts. This check is read-only: it makes no drafts,
            payments, production orders, listings, or checkout changes.
          </p>
          <div style={{padding:13,border:"1px solid #DCCBD4",borderRadius:10,
            margin:"15px 0",background:"#FAF6F8"}}>
            <p style={{margin:"0 0 10px"}}>
              <strong>Activate 11 supplier-verified Baby &amp; Kids options.</strong>
              This enables one exact approved size/color per style. Retail uses
              the previously planned .99 price with basic U.S. shipping included.
              All other variants and the three neck-artwork styles remain on hold.
              Every checkout rechecks current U.S. supplier prices and print
              dimensions. No supplier orders are placed by activation.
            </p>
            <button type="button" style={buttonStyle}
              onClick={()=>void activateVerifiedBabyKids()}
              disabled={babyActivationBusy||apparelReviewBusy||neckFixBusy}>
              {babyActivationBusy?"Activating verified styles...":
                "Activate 11 Verified Baby & Kids Options"}
            </button>
            <button type="button" style={{...buttonStyle,marginTop:10}}
              disabled={babyActivationBusy||apparelReviewBusy||neckFixBusy}
              onClick={()=>void activateYouthLightCottonOnly()}>
              {babyActivationBusy?"Checking selected supplier option...":
                "Finish Youth Light Cotton Tee — Keep $25.99"}
            </button>
            <div style={{marginTop:12,paddingTop:12,
              borderTop:"1px solid #DCCBD4"}}>
              <strong>11-Product Live Customer Path Audit — No Purchase</strong>
              <p style={{lineHeight:1.5,margin:"6px 0 10px"}}>
                Checks the same live product and editor data customers use:
                exact size/color, supplier image, print dimensions,
                confirmed shipping-included price, and active checkout eligibility.
                Does not upload customer artwork, create a Stripe session,
                charge a card, or place any Printify order.
              </p>
              <button type="button" style={buttonStyle}
                disabled={babyPathAuditBusy||babyActivationBusy||apparelReviewBusy}
                onClick={()=>void verifyBabyKidsCustomerPath()}>
                {babyPathAuditBusy?"Checking Live Customer Paths...":
                  "Verify All 11 — No Purchase"}
              </button>
              {babyPathAuditSummary&&<p role="status"
                style={{fontWeight:700,marginTop:10}}>
                {babyPathAuditSummary}
              </p>}
              {babyPathAuditRows.length>0&&
                <div style={{marginTop:10,fontSize:13,lineHeight:1.6}}>
                  {babyPathAuditRows.map(row=><div key={row.variantId}
                    style={{borderBottom:"1px solid #E6DCE0",padding:"7px 0"}}>
                    <strong>{row.status} — {row.title}</strong>
                    {" · $"+(row.priceCents/100).toFixed(2)}
                    {row.shippingMethod&&" · "+row.shippingMethod+" U.S. shipping"}
                    <div>{row.reason}</div>
                    {row.status==="PASS"&&
                      <a href={row.editorUrl} target="_blank"
                        rel="noopener noreferrer">Open this product editor</a>}
                  </div>)}
                  <button type="button" style={{...buttonStyle,marginTop:10}}
                    onClick={()=>void navigator.clipboard.writeText(
                      babyPathAuditSummary+"\n"+
                      babyPathAuditRows.map(row=>row.title+": "+
                        row.status+" — "+row.reason).join("\n")
                    )}>
                    Copy Customer Path Audit
                  </button>
                </div>}
            </div>
            {babyActivationReport&&
              <p role="status" style={{whiteSpace:"pre-wrap",fontSize:13}}>
                {babyActivationReport}
              </p>}
          </div>
          <button type="button" style={buttonStyle}
            disabled={apparelReviewBusy} onClick={()=>void checkBabyKidsCosts()}>
            {apparelReviewBusy?"Checking supplier cost records...":
              "Review Baby & Kids Costs — Read Only"}
          </button>
          <div style={{marginTop:12,padding:12,border:"1px solid #DDCBD4",
            borderRadius:10,background:"#FAF6F8"}}>
            <p style={{margin:"0 0 10px",lineHeight:1.6}}>
              <strong>Private supplier cost preparation.</strong> This creates
              unpublished Printify <strong>DO NOT PRINT</strong> cost-only
              records with conspicuous placeholder artwork, split into
              batches under the supplier's 100-variant limit. No product is
              published or made purchasable; it never places an order or charge.
              Exact prices still require owner approval before checkout.
            </p>
            <button type="button" style={buttonStyle}
              disabled={babyPrepBusy||apparelReviewBusy}
              onClick={()=>void prepareBabyKidsPrivateCosts()}>
              {babyPrepBusy?"Preparing private supplier cost records...":
                "Prepare Private Baby & Kids Costs — No Purchase"}
            </button>
            {babyPrepStatus&&<p role="status" style={{fontWeight:700,
              lineHeight:1.5,marginTop:10}}>{babyPrepStatus}</p>}
            {babyPrepResults.length>0&&<>
              <p style={{fontSize:13}}>
                {babyPrepResults.reduce((n,r)=>n+(r.exactCostVerified??0),0)} exact
                manufacturing costs found across{" "}
                {babyPrepResults.reduce((n,r)=>n+(r.processed??0),0)} reviewed variants.
                {" "}{babyPrepResults.filter(x=>x.status==="HOLD").length}
                {" "}preparation batches need attention.
              </p>
              <button type="button" style={{...buttonStyle,background:"#EEE5D8"}}
                onClick={async()=>{try{
                  await navigator.clipboard.writeText(privateBabyReportText());
                  setBabyPrepCopied(true);
                }catch{setBabyPrepCopied(false);}}}>
                Copy Private Variant-by-Variant Cost Results
              </button>
              {babyPrepCopied&&<span role="status" style={{marginLeft:10}}>
                Private cost report copied.
              </span>}
            </>}
          </div>
          <div style={{marginTop:12,padding:12,border:"1px solid #DDCBD4",
            borderRadius:10}}>
            <p style={{margin:"0 0 10px",lineHeight:1.5}}>
              <strong>Fix three extra neck prints.</strong> Printify's private
              templates still have an unexpected printed neck label. Remove
              only that artwork from the unpublished DO NOT PRINT supplier
              records, then verify the exact printing method, cost and
              U.S. shipping again. This does not change any customer product,
              price or checkout.
            </p>
            <button type="button" style={buttonStyle}
              disabled={neckFixBusy||babyPrepBusy||apparelReviewBusy}
              onClick={()=>void clearPrivateNeckArtwork()}>
              {neckFixBusy?"Checking private neck print records...":
                "Clear Extra Neck Artwork — 3 Private Records Only"}
            </button>
            {neckFixStatus&&<p role="status"
              style={{marginTop:10,whiteSpace:"pre-wrap",fontSize:13}}>
              {neckFixStatus}
            </p>}
          </div>
          {apparelReviewStatus&&<p role="status" style={{color:"#652C46",
            fontWeight:700,marginTop:15}}>{apparelReviewStatus}</p>}
          {apparelReviewRows.some(x=>x.blackPoloSizes?.length)&&<>
            <div style={{marginTop:15,padding:14,border:"1px solid #DDCBD4",
              borderRadius:10,background:"#FAF6F8"}}>
              <h3 style={{marginTop:0}}>DryBlend Youth Polo — SwiftPOD Black, All Four Sizes</h3>
              <p style={{fontSize:13,lineHeight:1.7}}>
                Read directly from NOVÉA's private Printify API connection. Uses
                fixed U.S. supplier SwiftPOD, not a changing Printify Choice
                provider. Manufacturing costs require the exact matching
                print location and method. Basic shipping and modeled
                contribution are checked for each size. The $11.61 price in
                the Printify catalog screenshot is not assumed to be SwiftPOD's
                configured manufacturing cost.
              </p>
              <div style={{overflowX:"auto"}}>
                <table style={{width:"100%",minWidth:660,borderCollapse:"collapse",
                  textAlign:"left",fontSize:13}}>
                  <thead><tr>
                    {["Black size","Exact supplier cost","Economy U.S.",
                      "Standard U.S.","Margin at $24.99","Lowest .99 retail",
                      "Status"].map(h=><th key={h} scope="col"
                        style={{padding:9,borderBottom:"1px solid #D8C7D0"}}>
                        {h}</th>)}
                  </tr></thead>
                  <tbody>{apparelReviewRows.flatMap(r=>r.blackPoloSizes??[]).map(v=>{
                    const money=(n:number|null|undefined)=>typeof n==="number"?
                      "$"+(n/100).toFixed(2):"Unverified";
                    return <tr key={v.size}>
                      <td style={{padding:9,borderBottom:"1px solid #eee"}}>
                        <strong>{v.size}</strong>
                        <div style={{fontSize:11}}>SKU {v.variantId??"—"}</div>
                      </td>
                      <td style={{padding:9,borderBottom:"1px solid #eee"}}>
                        {money(v.exactSwiftPODManufacturingCostCents)}
                      </td>
                      <td style={{padding:9,borderBottom:"1px solid #eee"}}>
                        {money(v.economyUSShippingCents)}
                      </td>
                      <td style={{padding:9,borderBottom:"1px solid #eee"}}>
                        {money(v.standardUSShippingCents)}
                      </td>
                      <td style={{padding:9,borderBottom:"1px solid #eee"}}>
                        {money(v.modelContributionAt2499Cents)}
                      </td>
                      <td style={{padding:9,borderBottom:"1px solid #eee"}}>
                        {money(v.minimumRetailForFiveDollarContributionCents)}
                      </td>
                      <td style={{padding:9,borderBottom:"1px solid #eee"}}>
                        {v.costVerificationStatus.replaceAll("_"," ")}
                      </td>
                    </tr>;
                  })}</tbody>
                </table>
              </div>
              <p style={{fontSize:12,lineHeight:1.5}}>
                Read-only cost research. Stripe fees estimated at 2.9% + $0.30,
                excluding tax, returns, overhead and any subscription.
                No supplier records, customer prices, or checkout permissions
                are changed. Copy Private Cost Review includes this table.
              </p>
            </div>
          </>}
          {apparelReviewRows.length>0&&<>
            <div style={{overflowX:"auto",maxWidth:"100%",marginTop:15}}>
              <table style={{borderCollapse:"collapse",width:"100%",
                fontSize:13,minWidth:700,textAlign:"left"}}>
                <thead><tr style={{background:"#F4EAEF"}}>
                  {["Style / supplier","Exact option","Catalog start (NOT exact)",
                    "Exact production cost","U.S. shipping",
                    "Size/color cost coverage",
                    "Planning retail (not approved)","Max allowed exact cost",
                    "Approval status"].map(h=>
                    <th key={h} scope="col" style={{padding:10,borderBottom:"1px solid #dccbd4"}}>{h}</th>)}
                </tr></thead>
                <tbody>{apparelReviewRows.map(row=>{
                  const money=(n:number|null|undefined)=>typeof n==="number"?
                    "$"+(n/100).toFixed(2):"Unverified";
                  return <tr key={row.index}>
                    <td style={{padding:10,borderBottom:"1px solid #eee"}}>
                      <strong>{row.title}</strong><div>{row.providerName||"Provider needs review"}</div>
                    </td>
                    <td style={{padding:10,borderBottom:"1px solid #eee"}}>
                      {row.variantName??"Unverified"}<div>SKU {row.variantId??"—"}</div>
                    </td>
                    <td style={{padding:10,borderBottom:"1px solid #eee"}}>
                      {money(row.catalogStartingCostCents)}
                    </td>
                    <td style={{padding:10,borderBottom:"1px solid #eee",fontWeight:700}}>
                      {money(row.productionCostCents)}
                    </td>
                    <td style={{padding:10,borderBottom:"1px solid #eee"}}>
                      {money(row.shippingCents)}
                    </td>
                    <td style={{padding:10,borderBottom:"1px solid #eee"}}>
                      {row.variantCoverage?<>
                        <strong>{row.variantCoverage.exactCostVerifiedVariants} / {row.variantCoverage.usShippingVerifiedVariants}</strong>
                        <div style={{fontSize:11,color:"#765E65"}}>
                          All exact costs / U.S.-shippable options
                        </div>
                        <div style={{fontSize:11,fontWeight:700}}>
                          {row.variantCoverage.verifiedPrintedVariants} /{" "}
                          {row.variantCoverage.printedShippableVariants} printed options verified
                        </div>
                        <div style={{fontSize:11}}>
                          {row.variantCoverage.withinPlanningPriceVariants} within planning price;{" "}
                          {row.variantCoverage.overPlanningPriceVariants} need higher retail
                        </div>
                        {row.variantCoverage.uniformRetailForAllPrintedOptionsCents!==null&&
                          <div style={{fontSize:11,fontWeight:700}}>
                            Minimum uniform retail for covered sizes/colors:{" "}
                            {money(row.variantCoverage.uniformRetailForAllPrintedOptionsCents)}
                            {" "}(proposal only)
                          </div>}
                        {row.variantCoverage.verifiedPrintedVariants<
                          row.variantCoverage.printedShippableVariants&&
                          <div style={{fontSize:11,color:"#912C3A"}}>
                            Exact pricing still missing for some printed options
                          </div>}
                        {row.variantCoverage.conflictingCostVariants>0&&
                          <div style={{fontSize:11,color:"#912C3A"}}>
                            {row.variantCoverage.conflictingCostVariants} conflicting cost records
                          </div>}
                        {row.variantCoverage.embroideryVariants>0&&
                          <div style={{fontSize:11}}>Embroidery is not offered for personalized artwork</div>}
                      </>:"Cost coverage unavailable"}
                    </td>
                    <td style={{padding:10,borderBottom:"1px solid #eee",fontWeight:700}}>
                      {money(row.planningRetailCents)}
                      <div style={{fontSize:11,color:"#765E65"}}>Not an approved price</div>
                    </td>
                    <td style={{padding:10,borderBottom:"1px solid #eee",fontWeight:700}}>
                      {money(row.maxActualManufacturingCostCents)}
                      <div style={{fontSize:11,color:"#765E65"}}>Required maximum to clear $5 modeled contribution</div>
                    </td>
                    <td style={{padding:10,borderBottom:"1px solid #eee"}}>
                      {row.status==="COST_VERIFIED_PRICE_PROPOSED"?
                        "Proposed — NOT approved":row.status.replaceAll("_"," ")}
                      {row.costDiagnosis&&<p style={{fontSize:12,color:"#66515a",lineHeight:1.5,margin:"6px 0 0"}}>
                        {row.costDiagnosis}
                      </p>}
                    </td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
            <p style={{fontSize:13,lineHeight:1.6}}>
              The size/color figures count all provider options with verified
              U.S. shipping and compare them against <strong>full individual
              Printify shop-product manufacturing costs</strong>. Missing costs remain
              unverified; nothing is inferred from catalog starting prices.
              The <strong>planning retail prices are not approved for sale</strong>.
              They use Printify's catalog starting price plus a $2 variant-cost
              allowance, verified U.S. shipping, an estimated 2.9% + 30¢ card
              fee, and at least $5 modeled contribution. The maximum actual
              supplier cost shows the ceiling required to retain that $5 contribution
              after shipping and fees. The exact cost, printing method and
              customer artwork fulfillment must still be verified for every SKU.
              Taxes, refunds, discounts and overhead are excluded.
              <strong> Nothing has been activated for checkout.</strong>
            </p>
            <button type="button" style={{...buttonStyle,marginTop:8,
              background:"#EEE5D8"}}
              onClick={async()=>{try{await navigator.clipboard.writeText(apparelReportText());
                setApparelReviewCopied(true);
              }catch{setApparelReviewCopied(false);}}}>
              Copy Private Cost Review
            </button>
            {apparelReviewCopied&&<span role="status" style={{marginLeft:10}}>
              Report copied. Keep supplier costs private.
            </span>}
          </>}
        </section>

        <section style={panelStyle}>
          <h2>Verify Your $14.99 Mouse Pad Purchase</h2>
          <p>Compare recent live Stripe payments with NOVÉA's saved orders.
             Read-only: no payments or Printify production.</p>
          <button type="button" style={buttonStyle}
            onClick={checkMorningMousePadPurchase}
            disabled={liveMousePadAuditLoading}>
            {liveMousePadAuditLoading ? "Checking live payments..." :
              "Check My Live Mouse Pad Purchase"}
          </button>
          <button type="button" style={{...buttonStyle,marginLeft:8}}
            disabled={ordersLoading}
            onClick={() => {
              setFilter("live");
              void loadOrders();
              document.getElementById("order-management")?.scrollIntoView({behavior:"smooth"});
            }}>
            {ordersLoading ? "Loading saved orders..." : "Find My Paid Mouse Pad & Artwork"}
          </button>
          <p style={{fontSize:13}}>A paid order is saved separately from Printify production. Finding or viewing artwork does not submit an order.</p>
          {paidMousePadOrders.map(order => (
            <div key={order.orderId} style={{
              marginTop:16,padding:14,border:"1px solid #B9B9B9",
              borderRadius:10,background:"#FFFCF8"
            }}>
              <strong>Paid mouse pad — ${(order.amountCents / 100).toFixed(2)}
                {" · "}{new Date(order.time).toLocaleString("en-US",{
                  dateStyle:"short",timeStyle:"short"
                })}</strong>
              <p style={{margin:"8px 0"}}>
                Approved print file: {order.artworkVerified ?
                  "Verified against the customer's saved design" :
                  "Needs review before printing"}.
                {" "}Shipping: {order.shippingRecorded ? "Saved" : "Needs review"}.
                {" "}Fulfillment: {order.fulfillmentStatus ?? "not recorded"}.
              </p>
              {order.excludedFromProduction && (
                <p role="alert" style={{color:"#A33"}}>
                  This order is marked as a live verification order and is
                  permanently excluded from Printify production. Do not
                  bypass this safety restriction or make another purchase;
                  review the payment and fulfillment options first.
                </p>
              )}
              <button type="button" style={buttonStyle}
                disabled={previewLoading !== null}
                onClick={() => void viewArtwork(order.orderId)}>
                {previewLoading === order.orderId ?
                  "Checking saved artwork..." : "View This Mouse Pad Artwork"}
              </button>
              {!order.excludedFromProduction && (
                <button type="button" style={{...buttonStyle,marginLeft:8}}
                  disabled={ordersLoading}
                  onClick={() => {
                    setFocusedOrderId(order.orderId);
                    setFilter("live");
                    void loadOrders();
                  }}>Open This Order's Fulfillment Controls</button>
              )}
              {previewError?.orderId === order.orderId && (
                <p role="alert" style={{color:"#A33"}}>{previewError.message}</p>
              )}
              {preview?.orderId === order.orderId && (
                <div style={{marginTop:12}}>
                  <p>Saved artwork, verified against customer approval hash.</p>
                  <img src={preview.url} alt="Approved mouse pad print artwork"
                    style={{maxWidth:"100%",height:"auto",borderRadius:8}}/>
                  <button type="button" style={{...buttonStyle,marginTop:8}}
                    onClick={() => setPreview(null)}>Close Artwork</button>
                </div>
              )}
            </div>
          ))}
          {liveMousePadAudit && (
            <pre role="status" style={{
              whiteSpace:"pre-wrap",overflowWrap:"anywhere",
              fontFamily:"inherit",fontSize:13,lineHeight:1.6,marginTop:14
            }}>{liveMousePadAudit}</pre>
          )}
        </section>

        {testCheckoutSession && (
          <section style={panelStyle}>
            <h2>Verify Your Stripe Test Checkout</h2>
            <p>Test-card payments are simulated. No live charge or Printify order.</p>
            <button type="button" style={buttonStyle} disabled={testVerifyLoading}
              onClick={verifyTestPayment}>
              {testVerifyLoading ? "Checking test payment..." :
                "Verify Test Payment and Order Record"}
            </button>
          </section>
        )}

        <section style={panelStyle} aria-labelledby="ornament-mousepad-audit">
          <h2 id="ornament-mousepad-audit">Ornaments & Mouse Pads — Supplier Readiness</h2>
          <p>We have 15 ornament styles and 6 mouse-pad/desk-mat styles on the site.
             Seven already use configured product paths; the 14 newer styles still
             need exact supplier variants, production costs, shipping and print areas
             approved before checkout can be enabled.</p>
          <button type="button" style={buttonStyle}
            disabled={newStyleAuditLoading} onClick={auditNewOrnamentsAndMousePads}>
            {newStyleAuditLoading?"Checking suppliers…":
              "Check All 14 New Styles — No Purchases"}
          </button>
          {newStyleAuditProgress&&<p role="status">{newStyleAuditProgress}</p>}
          {newStyleAuditReport&&<pre style={{
            whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:12,
            border:"1px solid #DDD5CC",borderRadius:8,background:"#FCF9F4",
            padding:14,lineHeight:1.7,maxHeight:480,overflowY:"auto"
          }}>{newStyleAuditReport}</pre>}
          <hr style={{border:0,borderTop:"1px solid #E1D8CF",margin:"20px 0"}}/>
          <h3>Manufacturing Costs & Shipping-Included Price Proposals</h3>
          <p>One owner-only action checks manufacturing costs for the new styles.
            It can create only hidden, unpublished Printify templates clearly marked
            DO NOT PRINT. These internal templates are not customer products, and
            the resulting .99 prices are proposals until approved and integrated
            into the guarded checkout workflow.</p>
          <button type="button" style={buttonStyle}
            disabled={specialtyPricingLoading||newStyleAuditLoading}
            onClick={prepareSpecialtyPrices}>
            {specialtyPricingLoading?"Checking manufacturing costs…":
              "Prepare 14 Cost Reviews — No Purchases"}
          </button>
          {specialtyPricingProgress&&<p role="status">{specialtyPricingProgress}</p>}
          {specialtyPricingReport&&<pre style={{
            whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:12,
            background:"#FCF9F4",borderRadius:8,padding:14,
            maxHeight:500,overflowY:"auto",lineHeight:1.6
          }}>{specialtyPricingReport}</pre>}
          <hr style={{border:0,borderTop:"1px solid #ddd5cc",margin:"20px 0"}}/>
          <h3>Activate 14 Cost-Verified Styles</h3>
          <p>Registers 67 exact merchandise options at the reviewed .99 prices,
            including basic US shipping. All variants still require a fresh
            supplier/template/US shipping and cost check before Stripe accepts
            payment. Production stays manual. The same design is applied to BOTH
            sides on two-sided ornaments; engraved leatherette is monochrome.</p>
          <button type="button" style={buttonStyle}
            disabled={specialtyActivationLoading||specialtyPricingLoading}
            onClick={activateSpecialtyProducts}>
            {specialtyActivationLoading?"Checking registrations…":
              "Activate 14 Reviewed Styles — No Purchase"}
          </button>
          {specialtyActivationResult&&<p role="status" style={{
            whiteSpace:"pre-wrap",fontWeight:700,
            color:specialtyActivationResult.startsWith("SUCCESS")?"#426747":"#A33"
          }}>{specialtyActivationResult}</p>}
          <p style={{fontSize:13}}>This is a read-only owner review. It never
             creates Printify products, charges customers or submits orders.
             Supplier candidates do not become sellable until the checkout
             and fulfillment requirements are verified.</p>
        </section>
        <section style={panelStyle}>
          <h2>Printify Connection</h2>

          <button
            onClick={checkConnection}
            disabled={loading}
            style={buttonStyle}
          >
            {loading ? "Checking..." : "Check Connection"}
          </button>

          {error && (
            <p style={{ color: "#A33" }}>{error}</p>
          )}

          {health && (
            <div style={{ marginTop: 20, lineHeight: 1.9 }}>
              <h3 style={{ color: "#426747" }}>
                ✓ Printify Connected
              </h3>

              <div>Store: {health.store}</div>
              <div>Store ID: {health.shopId}</div>
              <div>Store access: {health.storeAccess ? "✓" : "Failed"}</div>
              <div>Order access: {health.orderReadAccess ? "✓" : "Failed"}</div>
              <div>Artwork access: {health.artworkReadAccess ? "✓" : "Failed"}</div>
              <hr />
              <div>Ordering: {health.ordering}</div>
              <div>Fulfillment: {health.fulfillment}</div>
              <p>Read-only connection check.</p>
            </div>
          )}
        </section>

        <section style={panelStyle}>
          <h2>Printify Product Catalog</h2>
          <section id="phone-case-activation" style={{
            background:"#F6FBF7",border:"1px solid #B5D4BE",
            borderRadius:12,padding:18,margin:"14px 0 22px"}}>
            <h3 style={{margin:"0 0 10px",color:"#385D47"}}>
              Phone Cases — Activate 12 Verified Styles
            </h3>
            <p style={{fontSize:14,lineHeight:1.65}}>
              Your hidden Printify review verified 13 exact device-model
              variants across 12 phone-case styles. The finished retail
              prices include basic U.S. economy shipping.
              Activating rechecks manufacturing costs, print areas, U.S.
              providers, delivery and pricing, then registers eligible
              styles in NOVÉA's own store. Other models remain unavailable.
              <strong> No purchases, charges, or Printify orders.</strong>
              Manufacturing remains manual.
            </p>
            <button type="button" style={buttonStyle}
              disabled={caseActivationLoading} onClick={activatePhoneCases}>
              {caseActivationLoading?"Checking and activating phone cases…":
                "Approve & Activate 12 Phone Case Styles — No Purchase"}
            </button>
            {caseActivationStatus&&<p role="status">{caseActivationStatus}</p>}
            {caseActivationReport&&<>
              <textarea readOnly rows={16} value={caseActivationReport}
                aria-label="Phone case activation report"
                style={{display:"block",width:"100%",boxSizing:"border-box",
                  padding:12,borderRadius:8,marginTop:12,
                  border:"1px solid #B5D4BE",fontFamily:"monospace"}}/>
              <button type="button" style={{...buttonStyle,marginTop:8}}
                onClick={()=>navigator.clipboard?.writeText(caseActivationReport)}>
                Copy Activation Report
              </button>
            </>}
          </section>

          <section id="phone-case-costs" style={{
            background:"#F5F7FB",border:"1px solid #BDD1DE",
            borderRadius:12,padding:18,marginBottom:20}}>
            <h3 style={{marginTop:0,color:"#345B75"}}>
              Phone Cases — Approve Actual Supplier Costs
            </h3>
            <p style={{fontSize:14,lineHeight:1.6}}>
              All 12 shortlisted case styles passed initial U.S.-supplier,
              device variant, and basic U.S. shipping discovery.
              None has a private manufacturing-cost record yet.
              This owner-only step prepares unpublished, internal DO NOT PRINT
              records for review at fixed U.S.-address suppliers and
              proposes shipping-inclusive .99 retail prices.
              <strong> This does not charge anyone, publish products,
              or send products to manufacturing.</strong>
              Actual customer checkout stays off for cases until
              exact-variant costs, artwork, margins and registration pass.
            </p>
            <button type="button" style={buttonStyle}
              disabled={phoneCostLoading} onClick={preparePhoneCaseCosts}>
              {phoneCostLoading?"Reviewing supplier costs...":
                "Prepare 12 Phone Case Cost Reviews — No Purchases"}
            </button>
            {phoneCostStatus&&<p role="status" style={{fontSize:14}}>
              {phoneCostStatus}
            </p>}
            {phoneCostReport&&<>
              <textarea readOnly aria-label="Phone case manufacturing cost report"
                value={phoneCostReport} rows={15} style={{
                  display:"block",width:"100%",boxSizing:"border-box",
                  padding:12,borderRadius:8,marginTop:12,
                  border:"1px solid #BDD1DE",fontFamily:"monospace"}}/>
              <button type="button" style={{...buttonStyle,marginTop:8}}
                onClick={()=>navigator.clipboard?.writeText(phoneCostReport)}>
                Copy Phone Case Cost Report
              </button>
            </>}
          </section>

          <details style={{border:"1px solid #cab0be",borderRadius:12,
            padding:16,marginBottom:16,background:"#FFF9FC"}}>
            <summary style={{cursor:"pointer",fontWeight:700,fontSize:18,color:"#652C46"}}>
              All 26 products selected in screenshots — master review list
            </summary>
            <p style={{fontSize:14,lineHeight:1.5}}>
              These are all 26 different product tiles selected in your screenshots,
              including 9 totes, 4 sticker styles, 2 magnets, 1 bottle opener,
              6 gift-wrap products, and 4 phone accessories.
              Some already have a NOVÉA listing or an equivalent preview.
              The separate 13-product supplier audit below covers only newly
              added puzzles, stickers, and totes — not this complete list.
              Listed here does not mean approved for checkout.
            </p>
            {Array.from(new Set(OWNER_SELECTED_SCREENSHOT_PRODUCTS.map(p=>p.category)))
              .map(group=><div key={group} style={{marginBottom:12}}>
                <h4 style={{margin:"12px 0 6px",color:"#652C46"}}>{group}</h4>
                <ul style={{paddingLeft:23,margin:0}}>
                  {OWNER_SELECTED_SCREENSHOT_PRODUCTS.filter(p=>p.category===group)
                    .map(p=><li key={p.title} style={{fontSize:14,marginBottom:5}}>
                      <strong>{p.title}</strong>{" "}
                      <span style={{color:"#625660"}}>
                        {p.status==="already-in-catalog"?"— already in catalog":
                         p.status==="preview-match"?"— equivalent preview; confirm supplier SKU":
                         p.status==="existing-title-check-blueprint"?"— similar catalog title; confirm specific maker":
                         p.status==="possible-alternative-needs-check"?"— check differences from existing option":
                         p.status==="hold-uk-shipping"?"— supplier ships from UK; hold for US-only policy":
                         "— awaiting supplier and retail review"}
                      </span>
                    </li>)}
                </ul>
              </div>)}
          </details>
          <div style={{background:"#FFF9FC",border:"1px solid #D2B6C4",
            borderRadius:12,padding:16,marginBottom:18}}>
            <h3 style={{marginTop:0,color:"#652C46"}}>
              Step 1 — Verify all 26 screenshot-selected items
            </h3>
            <p>Check each owner's chosen catalog tile against the current
              Printify blueprint, available print areas and US shipping.
              Items missing an exact blueprint remain flagged for matching.
              This is a read-only check, not a purchase or product activation.</p>
            <button type="button" style={buttonStyle}
              disabled={masterAuditLoading} onClick={auditFullOwnerList}>
              {masterAuditLoading?"Checking all product suppliers...":
                "Verify 26 Selected Products — No Purchases"}
            </button>
            {masterAuditStatus&&<p role="status">{masterAuditStatus}</p>}
            {masterAuditReport&&<>
              <textarea aria-label="26 product supplier audit" readOnly
                rows={16} value={masterAuditReport}
                style={{display:"block",width:"100%",boxSizing:"border-box",
                  marginTop:10,border:"1px solid #CDB5C0",
                  borderRadius:8,padding:12,fontFamily:"monospace"}}/>
              <button type="button" style={{...buttonStyle,marginTop:8}}
                onClick={()=>navigator.clipboard?.writeText(masterAuditReport)}>
                Copy 26-Product Report
              </button>
            </>}
          </div>
          <div style={{padding:16,background:"#F8FCF9",
            border:"1px solid #AED1C2",borderRadius:12,marginBottom:18}}>
            <h3 style={{margin:"0 0 10px",color:"#31644B"}}>
              Step 5 — Activate Final Six Verified Product Styles
            </h3>
            <p style={{fontSize:14}}>
              The Printify owner report now gives real costs for all six
              styles and ten exact variants. Prices include basic U.S.
              shipping: Gift Bag $17.99, Ribbon $20.99, MagSafe Wallet
              $30.99, Mobile Display Stand $19.99, Phone Grip $29.99,
              and ClickIt Stand $26.99. This step rechecks current
              print layouts, costs, fixed provider U.S. addresses and U.S.
              delivery rates before registering a style ACTIVE.
              Any failing style stays unavailable. Real customer orders
              are possible on activated styles; manufacturing remains
              manual and is not authorized by this button. No test purchase
              or supplier order is placed here.
            </p>
            <button type="button" style={buttonStyle}
              disabled={finalSixActivationLoading}
              onClick={activateFinalSix}>
              {finalSixActivationLoading?"Verifying supplier and activating products...":
                "Approve Prices & Activate Final 6 — No Purchase"}
            </button>
            {finalSixActivationStatus&&<p role="status">{finalSixActivationStatus}</p>}
            {finalSixActivationReport&&<>
              <textarea readOnly value={finalSixActivationReport} rows={17}
                aria-label="Final six actual live product activation report"
                style={{display:"block",width:"100%",boxSizing:"border-box",
                  padding:12,marginTop:10,fontFamily:"monospace",
                  fontSize:13,border:"1px solid #AED1C2",borderRadius:8}}/>
              <button type="button" style={{...buttonStyle,marginTop:8}}
                onClick={()=>navigator.clipboard?.writeText(finalSixActivationReport)}>
                Copy Final Six Activation Report
              </button>
            </>}
          </div>
          <div style={{padding:16,background:"#F6FAFF",
            border:"1px solid #B7CCDE",borderRadius:12,marginBottom:18}}>
            <h3 style={{margin:"0 0 10px",color:"#385A76"}}>
              Last 6 products — gift bags, ribbon and phone accessories
            </h3>
            <p style={{fontSize:14}}>
              I rechecked the live Printify catalog and found a fixed
              U.S.-address provider, current printable options and exact
              U.S. shipping for six remaining screenshot products.
              This step collects their actual wholesale production costs
              in hidden DO NOT PRINT templates and proposes affordable
              shipping-inclusive .99 retail prices. No product is activated
              or manufactured by this step. The AS Colour Cotton Tote,
              UK-sourced gift-wrapping rolls and Choice-only Eco Tote
              remain blocked from checkout.
            </p>
            <button type="button" style={buttonStyle}
              onClick={reviewLastSixCosts} disabled={lastSixLoading}>
              {lastSixLoading?"Checking Six Supplier Costs...":
                "Prepare 6 Remaining Products — No Purchases"}
            </button>
            {lastSixStatus&&<p role="status">{lastSixStatus}</p>}
            {lastSixReport&&<>
              <textarea readOnly aria-label="Final six supplier costs and prices"
                rows={18} value={lastSixReport}
                style={{display:"block",width:"100%",boxSizing:"border-box",
                  marginTop:10,padding:12,fontFamily:"monospace",fontSize:13,
                  border:"1px solid #B7CCDE",borderRadius:8}}/>
              <button type="button" style={{...buttonStyle,marginTop:8}}
                onClick={()=>navigator.clipboard?.writeText(lastSixReport)}>
                Copy Six Product Supplier Costs
              </button>
            </>}
          </div>
          <div style={{padding:16,background:"#F7FCF9",
            border:"1px solid #A5CCBA",borderRadius:12,marginBottom:18}}>
            <h3 style={{marginTop:0,color:"#315F46"}}>
              Activate 11 New Screenshot Products — Verified U.S. Providers
            </h3>
            <p style={{fontSize:14}}>
              The owner cost report identified exact candidates for 11 products,
              including Promotional Tote (Monster Digital), stickers,
              magnets, bottle opener and wrapping paper. Their printing
              dimensions, decoration methods, artwork editor, checkout, and
              paid-order recorder are now connected. The action below checks
              current supplier U.S. address, exact cost, print positions
              and U.S. shipping before each eligible style becomes orderable.
              Cotton Tote Bag and Gift Wrapping Paper Rolls remain blocked.
              U.S. provider return addresses are not factory-origin certification.
              No orders or manufacturing occur during activation.
            </p>
            <button type="button" style={buttonStyle} disabled={next11Loading}
              onClick={activateNext11ScreenProducts}>
              {next11Loading?"Verifying and activating product styles...":
                "Activate 11 Verified Screenshot Products — No Purchase"}
            </button>
            {next11Status&&<p role="status">{next11Status}</p>}
            {next11Report&&<>
              <textarea aria-label="Next 11 product activation report"
                readOnly value={next11Report} rows={19}
                style={{display:"block",width:"100%",boxSizing:"border-box",
                  padding:12,marginTop:10,fontFamily:"monospace",
                  border:"1px solid #A5CCBA",borderRadius:8}}/>
              <button type="button" style={{...buttonStyle,marginTop:8}}
                onClick={()=>navigator.clipboard?.writeText(next11Report)}>
                Copy Next 11 Live Product Report
              </button>
            </>}
          </div>
          <div style={{background:"#F8FCF8",border:"1px solid #B6D2BF",
            borderRadius:12,padding:16,marginBottom:18}}>
            <h3 style={{marginTop:0,color:"#315F46"}}>
              Next 13 screenshot products — real supplier costs
            </h3>
            <p style={{fontSize:14}}>
              This batch contains additional tote bags, weather-resistant stickers,
              a car magnet, bottle opener and gift wrap. Already-live items and
              UK-only wrapping sheets are excluded. Check fixed U.S.-address
              providers, current U.S. shipping and real manufacturing costs.
              The step creates hidden internal DO NOT PRINT cost records only;
              it does not make products purchasable or place orders.
            </p>
            <button type="button" style={buttonStyle}
              onClick={prepareScreenshotNext13} disabled={next13Loading}>
              {next13Loading?"Checking the 13 suppliers and costs...":
                "Prepare 13 More U.S. Supplier Cost Records — No Purchases"}
            </button>
            {next13Status&&<p role="status">{next13Status}</p>}
            {next13Report&&<>
              <textarea readOnly aria-label="Next 13 actual supplier cost report"
                value={next13Report} rows={18}
                style={{display:"block",width:"100%",boxSizing:"border-box",
                  padding:12,marginTop:12,fontFamily:"monospace",fontSize:13,
                  border:"1px solid #AFC9B9",borderRadius:8}}/>
              <button type="button" style={{...buttonStyle,marginTop:8}}
                onClick={()=>navigator.clipboard?.writeText(next13Report)}>
                Copy Next 13 Supplier Costs
              </button>
            </>}
          </div>
          <div style={{background:"#F0F6FB",border:"1px solid #A9C6DB",
            borderRadius:12,padding:16,marginBottom:18}}>
            <h3 style={{marginTop:0,color:"#345B75"}}>
              Supplier audit for 13 additional puzzles, stickers and totes
            </h3>
            <p>Start with a live, read-only check of all 13 new styles.
              This verifies available printing options and basic U.S. shipping.
              It does not approve retail prices, take payments or place orders.</p>
            <button type="button" style={buttonStyle}
              disabled={expansionLoading} onClick={reviewExpansion}>
              {expansionLoading?"Checking Printify suppliers...":
                "Check 13 New Product Suppliers — No Purchases"}
            </button>
            {expansionProgress&&<p role="status" style={{fontSize:14}}>
              {expansionProgress}</p>}
            {expansionReport&&<>
              <textarea readOnly aria-label="Supplier review results"
                value={expansionReport} rows={14}
                style={{boxSizing:"border-box",display:"block",width:"100%",
                  padding:12,border:"1px solid #C5D7E1",borderRadius:8,
                  fontFamily:"monospace",fontSize:13,marginTop:12}}/>
              <button type="button" style={{...buttonStyle,marginTop:9}}
                onClick={()=>navigator.clipboard?.writeText(expansionReport)}>
                Copy Supplier Report
              </button>
            </>}
          </div>
          <div style={{padding:15,border:"1px solid #CDB3C1",background:"#FFF7FA",
            borderRadius:12,margin:"16px 0"}}>
            <h3 style={{color:"#652C46",margin:"0 0 8px"}}>
              Step 2 — Prepare actual supplier cost records (no purchases)
            </h3>
            <p style={{fontSize:14}}>
              Printify does not supply exact shop production costs for these
              selected styles until cost-bearing product records exist.
              With your explicit confirmation, NOVÉA can create hidden,
              internal, unpublished Printify products using a conspicuous
              DO NOT PRINT placeholder design and an internal $199.99
              non-retail price. No customer checkout, production or charges.
              Styles without a fixed supplier or US-shippable variants
              stay blocked. These hidden records are not listings.
            </p>
            <button type="button" style={buttonStyle}
              onClick={prepareExpansionCosts} disabled={costPrepRunning||pricingLoading}>
              {costPrepRunning?"Preparing internal supplier cost records...":
                "Prepare 13 Supplier Cost Records — No Purchases"}
            </button>
            {costPrepStatus&&<p role="status" style={{fontSize:14}}>
              {costPrepStatus}</p>}
            {costPrepReport&&<>
              <textarea aria-label="Hidden supplier cost record results"
                readOnly value={costPrepReport} rows={15}
                style={{width:"100%",boxSizing:"border-box",padding:12,
                  borderRadius:8,border:"1px solid #CCB7C1",
                  fontFamily:"monospace",marginTop:10}}/>
              <button type="button" style={{...buttonStyle,marginTop:8}}
                onClick={()=>navigator.clipboard?.writeText(costPrepReport)}>
                Copy Supplier Cost Records Report
              </button>
            </>}
          </div>
          <div style={{padding:15,border:"1px solid #A9C6DB",background:"#F6F9FC",
            borderRadius:12,margin:"16px 0"}}>
            <h3 style={{color:"#345B75",margin:"0 0 8px"}}>
              Step 3 — Check exact costs and affordable .99 prices
            </h3>
            <p style={{fontSize:14}}>Search existing, unpublished Printify supplier
              records for actual production costs. Only matching U.S.-shipping
              variants can receive a price proposal. Missing costs stay blocked.
              This is a read-only check with no orders or manufacturing.</p>
            <button type="button" style={buttonStyle} disabled={pricingLoading}
              onClick={reviewExpansionPricing}>
              {pricingLoading?"Checking supplier costs...":
                "Review 13 Supplier Costs & .99 Prices — No Purchase"}
            </button>
            {pricingStatus&&<p role="status" style={{fontSize:14}}>
              {pricingStatus}</p>}
            {pricingReport&&<>
              <textarea aria-label="Supplier cost and price review"
                readOnly rows={17} value={pricingReport}
                style={{width:"100%",boxSizing:"border-box",padding:12,marginTop:10,
                  borderRadius:8,border:"1px solid #C5D7E1",fontFamily:"monospace"}}/>
              <button type="button" style={{...buttonStyle,marginTop:8}}
                onClick={()=>navigator.clipboard?.writeText(pricingReport)}>
                Copy Cost & Pricing Report
              </button>
            </>}
          </div>
          <div style={{padding:16,border:"1px solid #B7D3C5",
            background:"#F8FCFA",borderRadius:12,margin:"16px 0"}}>
            <h3 style={{margin:"0 0 8px",color:"#356657"}}>
              Step 4 — Activate newly verified U.S.-supplier products
            </h3>
            <p style={{fontSize:14}}>
              The exact-cost puzzles, stickers and tote options now have
              customer artwork, pricing, checkout and paid-order recording
              connections. Only suppliers verified at a U.S. location,
              with current production costs and U.S. delivery prices within
              their allowance, become available to order. The other
              styles stay unavailable. This action creates no payments or
              Printify production orders. Fulfillment stays manual.
            </p>
            <button style={buttonStyle} type="button"
              onClick={activateExpansionProducts}
              disabled={expansionActivationLoading}>
              {expansionActivationLoading?
                "Verifying and activating U.S. products...":
                "Make 11 Verified Products Available to Order"}
            </button>
            {expansionActivationStatus&&<p role="status">{expansionActivationStatus}</p>}
            {expansionActivationReport&&<>
              <textarea aria-label="U.S. product activation results"
                readOnly value={expansionActivationReport} rows={16}
                style={{display:"block",width:"100%",boxSizing:"border-box",
                  padding:12,marginTop:9,fontFamily:"monospace",
                  border:"1px solid #BAD0C3",borderRadius:8}}/>
              <button type="button" style={{...buttonStyle,marginTop:8}}
                onClick={()=>navigator.clipboard?.writeText(expansionActivationReport)}>
                Copy New Product Activation Report
              </button>
            </>}
          </div>
          <p>Read-only lookup of keepsake products and suppliers. No orders or production charges.</p>
          <button style={buttonStyle} onClick={() => loadCatalog(false)} disabled={catalogLoading}>
            {catalogLoading ? "Loading catalog..." : "Load Printify Catalog"}
          </button>
          <button style={{...buttonStyle, marginLeft: 8}} onClick={() => loadCatalog(true)} disabled={catalogLoading}>Load All Product Categories</button>
          <button style={{...buttonStyle, marginLeft: 8}} onClick={() => loadCatalog("checkout-readiness")} disabled={catalogLoading}>Check Checkout Readiness</button>
          <button style={{...buttonStyle, marginLeft: 8}} onClick={resolveSupplierMappings} disabled={resolvingSuppliers || catalogLoading || supplierAuditLoading}>
            {resolvingSuppliers ? "Checking missing suppliers..." : "Resolve Tote and Keyring Suppliers"}
          </button>
          <button style={{...buttonStyle, marginLeft: 8}} onClick={createInternalTemplates} disabled={templatesLoading || catalogLoading || supplierAuditLoading}>
            {templatesLoading ? "Creating unpublished templates..." : "Create Unpublished Printify Templates"}
          </button>
          <p style={{fontSize:13,color:"#67535B"}}>Owner-only action: adds internal, unpublished templates (including split T-shirt variants) with clearly marked DO NOT PRINT placeholder artwork. Confirms before creating. Does not place orders, activate checkout or enable manufacturing.</p>
          <button style={{...buttonStyle, marginLeft: 8}} onClick={auditSupplierCheckout} disabled={supplierAuditLoading || catalogLoading}>
            {supplierAuditLoading ? "Auditing suppliers..." : "Audit Supplier Checkout"}
          </button>
          <button style={{...buttonStyle, marginLeft: 8}} onClick={reviewCustomerPaidShipping} disabled={customerShippingAuditLoading || supplierAuditLoading || catalogLoading}>
            {customerShippingAuditLoading ? "Reviewing separate shipping..." : "Review Customer-Paid Shipping"}
          </button>
          <p style={{fontSize:13,color:"#67535B"}}>Shipping model for merchandise: item price plus a separately charged Economy or Standard delivery rate. This is a read-only pricing review. No new checkout, order, production, or price changes.</p>
          <button style={{...buttonStyle, marginLeft: 8}} onClick={auditUnpricedStyles} disabled={unpricedAuditLoading || catalogLoading || templatesLoading}>
            {unpricedAuditLoading ? "Checking remaining products..." : unpricedAuditOffset>0 ? "Continue Remaining Product Review ("+unpricedAuditOffset+"/22)" : "Review Remaining 22 Products"}
          </button>
          <p style={{fontSize:13,color:"#67535B"}}>Read-only supplier discovery for 22 unpriced designs (55 variants). No product registration, placeholder prices, Printify templates, checkout or production.</p>
          <button style={{...buttonStyle,marginLeft:8}} onClick={reviewRemainingShipping}
            disabled={unpricedShippingLoading||catalogLoading||unpricedAuditLoading}>
            {unpricedShippingLoading?"Checking remaining shipping..." :
              unpricedShippingOffset>0?"Continue Shipping Review ("+unpricedShippingOffset+"/20)":
              "Review Shipping for 20 Matched Styles"}
          </button>
          <p style={{fontSize:13,color:"#67535B"}}>Read-only US shipping estimates for matched supplier variants. Prices and production costs remain unapproved.</p>
          <button style={{...buttonStyle,marginLeft:8}} onClick={prepareUnpricedTemplates}
            disabled={costTemplatesLoading||catalogLoading||unpricedShippingLoading}>
            {costTemplatesLoading?"Preparing hidden supplier templates..." :
              costTemplatesOffset>0?"Continue Supplier Cost Review ("+costTemplatesOffset+"/20)":
              "Prepare Unpublished Supplier Cost Templates"}
          </button>
          <p style={{fontSize:13,color:"#67535B"}}>Creates only hidden internal DO NOT PRINT templates to read supplier costs. Uses an internal $199.99 placeholder—not a selling price. No checkout or production.</p>
          <button style={{...buttonStyle,marginLeft:8}} onClick={showRemainingPriceProposals}
            disabled={costTemplatesLoading||catalogLoading}>
            Review Suggested Retail Prices (20 Styles)
          </button>
          <p style={{fontSize:13,color:"#67535B"}}>Review supplier cost estimates and approved retail prices. This review does not publish products or charge customers.</p>
          <button type="button" style={{...buttonStyle, marginLeft: 8}} onClick={activateApprovedMerch}
            disabled={activatingApprovedMerch || catalogLoading}>
            {activatingApprovedMerch ? "Publishing approved styles..." : "Register and Publish 20 Approved Products"}
          </button>
          <p style={{fontSize:13,color:"#67535B"}}>Products are registered directly as active at validated prices. Checkout and fulfillment have separate safety checks.</p>
          <button type="button" style={{...buttonStyle, marginLeft: 8}}
            onClick={verifySupplierWithoutPurchases} disabled={auditingSupplier || catalogLoading}>
            {auditingSupplier ? "Checking supplier prices..." : "Verify All 50 Supplier Prices — No Purchases"}
          </button>
          {supplierAuditProgress && <p role="status" style={{fontSize:13,color:"#67535B"}}>{supplierAuditProgress}</p>}
          <button type="button" style={{...buttonStyle, marginLeft: 8}}
            onClick={reviewRemainingWithoutPurchases}
            disabled={reviewingRemaining || auditingSupplier || catalogLoading}>
            {reviewingRemaining ? "Reviewing remaining suppliers..." :
              "Review Remaining Merchandise — No Purchases"}
          </button>
          {remainingReviewProgress &&
            <p role="status" style={{fontSize:13,color:"#67535B"}}>{remainingReviewProgress}</p>}
          <button type="button" style={{...buttonStyle,marginLeft:8}}
            onClick={publishAdditionalMerch} disabled={publishingAdditionalMerch || catalogLoading}>
            {publishingAdditionalMerch ? "Publishing 11 additional styles..." : "Publish 11 Price-Approved Styles (430 Variants)"}
          </button>
          <p style={{fontSize:13,color:"#67535B"}}>
            Uses your approved retail prices with shipping separate. The current supplier
            cost and minimum-margin checks still gate each live checkout.
            No Printify orders or charges are created by publishing.
          </p>
          <p style={{fontSize:13,color:"#67535B"}}>
            Checks existing Printify supplier costs and US shipping for 11 additional merchandise styles.
            No payment, database edits, or Printify orders.
          </p>


          {catalogError && <p role="alert" style={{ color: "#A33" }}>{catalogError}</p>}
          {catalog && (
            <div style={{ marginTop: 16 }}>
              <button style={buttonStyle} onClick={copyCatalog}>{catalogCopied ? "Copied!" : "Copy Catalog Results"}</button>
              <textarea aria-label="Printify catalog results" readOnly value={catalog} rows={18} style={{ display: "block", width: "100%", boxSizing: "border-box", marginTop: 12, padding: 12, border: "1px solid #DDD5CC", borderRadius: 8, fontFamily: "monospace" }} />
            </div>
          )}
        </section>


          <div style={{border:"1px solid #ccb5bf",borderRadius:12,padding:14,margin:"14px 0 24px",background:"#FFF9F6"}}>
            <h3 style={{margin:"0 0 8px",fontSize:18}}>Two-Sided Ceramic Ornaments — $21.99</h3>
            <p style={{fontSize:14}}>All four shapes passed cost review: Circle, Heart, Oval, Star. Each costs $21.99 with basic U.S. shipping. The identical approved design prints on BOTH sides. The former $31.99 one-sided oval is retired.</p>
            <button type="button" style={buttonStyle} onClick={activateTwoSidedCeramic}
              disabled={twoSidedActivationLoading}>
              {twoSidedActivationLoading?"Registering the four ornaments...":
                "Activate 4 Two-Sided Ceramic Shapes — No Purchase"}
            </button>
            {twoSidedActivationResult&&<p role="status"
              style={{whiteSpace:"pre-wrap",fontSize:14,fontWeight:700,
                color:twoSidedActivationResult.startsWith("SUCCESS")?"#426747":"#A33"}}>
                {twoSidedActivationResult}
              </p>}
            <p style={{fontSize:13,margin:"12px 0 6px"}}>
              <a href="/creative-studio/products?category=Ornaments">View the ceramic ornaments in the shop</a>
            </p>
            <button type="button" style={{...buttonStyle,background:"#e5e9ee",marginTop:4}}
              onClick={reviewCeramicSwitch}
              disabled={ceramicCostLoading}>
              {ceramicCostLoading?"Reviewing two-sided ceramic costs...":"Recheck Two-Sided Ceramic Costs — No Purchase"}
            </button>
            {ceramicCostResult&&<textarea aria-label="Two-sided ceramic cost review report"
              readOnly rows={10} value={ceramicCostResult}
              style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:12,
                padding:12,fontFamily:"monospace",fontSize:13}}/>}
            {ceramicCostResult&&<button type="button" style={{...buttonStyle,marginTop:8}}
              onClick={()=>navigator.clipboard?.writeText(ceramicCostResult)}>Copy Ceramic Review Report</button>}
          </div>
          <button type="button" style={{...buttonStyle,marginBottom:12}} onClick={checkFullProductionReadiness}
            disabled={productionAuditLoading}>
            {productionAuditLoading?"Checking production setup...":"Check Full Merchandise Production Readiness"}
          </button>
          <p style={{fontSize:13}}>Checks the live Stripe, database and merchandising safeguards. Does not activate payments or manufacture products.</p>
          <div style={{border:"1px solid #C7D6E0",borderRadius:12,padding:14,margin:"14px 0 22px",background:"#F7FAFC"}}>
            <h3 style={{margin:"0 0 6px",fontSize:18}}>Order Email Delivery Check</h3>
            <p style={{fontSize:14,margin:"0 0 12px"}}>
              NOVÉA's Resend DNS records are installed. Sending-only API keys cannot read
              Resend's Verified status. This sends one ordinary diagnostic email to your
              owner inbox so you can check delivery. No purchase or supplier order.
            </p>
            <button type="button" style={buttonStyle}
              onClick={testOwnerEmailDelivery} disabled={emailDiagnosticLoading}>
              {emailDiagnosticLoading?"Checking Resend...":"Send One Owner Email Test — No Purchase"}
            </button>
            {emailDiagnosticResult&&<p role="status" style={{fontSize:14,marginTop:12}}>{emailDiagnosticResult}</p>}
            {emailDiagnosticId&&<p style={{fontSize:13,marginTop:8}}>
              <strong>Resend email ID:</strong> <code style={{overflowWrap:"anywhere"}}>{emailDiagnosticId}</code>
              {" "}<button type="button" style={{...buttonStyle,fontSize:12,padding:"5px 9px"}}
                onClick={()=>navigator.clipboard?.writeText(emailDiagnosticId)}>Copy ID</button>
            </p>}
            <p style={{fontSize:13,margin:"9px 0"}}>
              <a href="https://resend.com/emails" target="_blank" rel="noopener noreferrer">
                Open Resend Emails — check delivery, bounce, or suppression status
              </a>
            </p>
            <p style={{fontSize:13,marginTop:10}}>
              <a href="https://resend.com/domains" target="_blank" rel="noopener noreferrer">
                Check the exact Verified status in Resend Domains
              </a>
            </p>
          </div>
          


        </details>
        )}
        <p style={{ textAlign: "center", fontSize: 13 }}>
          NOVÉA ODELIS · Owner Management
        </p>
      </div>
    </main>
  );
}

function SupplierRecoveryControl(){
  const [busy,setBusy]=useState(false);
  const [report,setReport]=useState("");
  async function run(){
    setBusy(true);
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session)throw Error("Sign in to your owner account.");
      // First reconcile saved records without supplier calls, then recover
      // the remaining exact supplier quotes in bounded 12-style batches.
      const savedResponse=await fetch("/api/cron/recover-owner-prices?registerSaved=yes",{
        method:"POST",headers:{Authorization:"Bearer "+session.access_token},cache:"no-store"});
      const savedResult=await savedResponse.json();
      if(!savedResponse.ok)throw Error(savedResult.detail||savedResult.error||"Saved registration failed.");
      setReport(JSON.stringify({phase:"saved-record-registration",...savedResult},null,2));
      for(let i=0;i<8;i++){
        const response=await fetch("/api/cron/recover-owner-prices?limit=12",{
          method:"POST",headers:{Authorization:"Bearer "+session.access_token},cache:"no-store"});
        const result=await response.json();
        if(!response.ok)throw Error(result.detail||result.error||"Supplier recovery failed.");
        setReport(JSON.stringify({phase:"supplier-recovery",batch:i+1,...result},null,2));
        if(result.complete||!result.processed||result.readErrors>0)break;
      }
    }catch(e){setReport(e instanceof Error?e.message:"Recovery failed.");}
    finally{setBusy(false);}
  }
  return <section style={panelStyle}><h2>Product registration recovery</h2>
    <button style={buttonStyle} disabled={busy} onClick={run}>{busy?"Registering products…":"Finish remaining approved products"}</button>
    {report&&<pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{report}</pre>}
    </section>;
}

/** Photos hidden from the shop with the owner's "Hide photo" button. Only the
 * picture is hidden; "Show again" puts it back. Products never change. */
function HiddenProductsPanel(){
  const [items,setItems]=useState<Record<string,{title:string;at:string}>|null>(null);
  const [msg,setMsg]=useState("");
  async function call(body:Record<string,unknown>){
    const {data}=await supabase.auth.getSession();
    const token=data.session?.access_token;
    if(!token){setMsg("Sign in first.");return;}
    const r=await fetch("/api/hidden-photos",{method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({})) as {products?:Record<string,{title:string;at:string}>;error?:string};
    if(!r.ok){setMsg(j.error??"Something went wrong.");return;}
    setItems(j.products??{});setMsg(body.action==="showProduct"?"Shown again. Refresh the shop (can take up to a minute).":"");
  }
  useEffect(()=>{void call({action:"listProducts"});},[]);
  const list=Object.entries(items??{}).sort((a,b)=>b[1].at.localeCompare(a[1].at));
  return <section style={{...panelStyle,background:"#FBF7F9",border:"1px solid #D9C5CF"}}>
    <h2 style={{marginTop:0,fontSize:20}}>Products you hid {items?"("+list.length+")":""}</h2>
    <p style={{margin:"0 0 8px",fontSize:14}}>On the shop page, each product picture has a <b>Hide product</b> button (only you see it).
      Hidden products aren&apos;t shown or sold; nothing is deleted.</p>
    {msg&&<p style={{color:"#2F5E3B",fontSize:14,fontWeight:700}}>{msg}</p>}
    {list.length===0&&items&&<p style={{fontSize:14,color:"#6b5a62"}}>None yet.</p>}
    {list.map(([id,v])=><div key={id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,padding:"8px 0",borderBottom:"1px solid #eee"}}>
      <span style={{fontWeight:700}}>{v.title||"Product #"+id}</span>
      <button type="button" onClick={()=>void call({action:"showProduct",id:Number(id)})}
        style={{border:"1px solid #652c46",background:"#652c46",color:"#fff",borderRadius:8,padding:"6px 12px",fontWeight:700,cursor:"pointer"}}>Show again</button>
    </div>)}
  </section>;
}
function HiddenPhotosPanel(){
  const [photos,setPhotos]=useState<Record<string,{url:string;title:string;at:string}>|null>(null);
  const [open,setOpen]=useState(false);
  const [msg,setMsg]=useState("");
  async function call(body:Record<string,string>){
    const {data}=await supabase.auth.getSession();
    const token=data.session?.access_token;
    if(!token){setMsg("Sign in first.");return;}
    const r=await fetch("/api/hidden-photos",{method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({})) as {photos?:Record<string,{url:string;title:string;at:string}>;error?:string};
    if(!r.ok){setMsg(j.error??"Something went wrong.");return;}
    setPhotos(j.photos??{});setMsg("");
  }
  useEffect(()=>{void call({action:"list"});},[]);
  const list=Object.entries(photos??{}).sort((a,b)=>b[1].at.localeCompare(a[1].at));
  return <section style={{...panelStyle,background:"#FBF7F9",border:"1px solid #D9C5CF"}}>
    <h2 style={{marginTop:0,fontSize:20}}>Hidden photos {photos?"("+list.length+")":""}</h2>
    <p style={{margin:"0 0 8px",fontSize:14}}>On the shop page you'll see a <b>Hide photo</b> button on each product picture (only you see it).
      Hidden pictures are skipped for shoppers; the product itself never changes.</p>
    {msg&&<p style={{color:"#8a2b2b",fontSize:14}}>{msg}</p>}
    {list.length>0&&<button type="button" onClick={()=>setOpen(o=>!o)}
      style={{border:"1px solid #652c46",background:"#fff",color:"#652c46",borderRadius:8,padding:"6px 12px",fontWeight:700,cursor:"pointer"}}>
      {open?"Hide list ▴":"Show list ▾"}</button>}
    {open&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:12,marginTop:12}}>
      {list.map(([key,v])=><div key={key} style={{border:"1px solid #e3d6dc",borderRadius:10,padding:8,background:"#fff",fontSize:13}}>
        <img src={v.url} alt="" style={{width:"100%",height:110,objectFit:"contain",background:"#f5f2ee",borderRadius:6}}/>
        <div style={{margin:"6px 0",fontWeight:700,lineHeight:1.3}}>{v.title||"Product photo"}</div>
        <button type="button" onClick={()=>void call({action:"show",key})}
          style={{width:"100%",border:"1px solid #652c46",background:"#652c46",color:"#fff",borderRadius:8,padding:"6px",fontWeight:700,cursor:"pointer"}}>Show again</button>
      </div>)}
    </div>}
  </section>;
}
