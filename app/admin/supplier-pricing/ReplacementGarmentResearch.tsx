"use client";
import {useState} from "react";
import {supabase} from "../../../lib/supabase";
import {PENDING_MERCH_PRICE_REVIEW} from "../../../lib/pending-merch-price-review";
import {BUDGET_GARMENT_CATALOG} from "../../../lib/budget-garment-catalog";

type Alternative={
 replacementTitle:string;brand:string;model:string;
 blueprintId:number;providerId:number;providerName:string;country:string;
 variantId:number;option:string;frontPosition:string;decorationMethod:string;
 width:number;height:number;usShippingCents:number;shippingMethod:string;
 publicCatalogStartingCents?:number|null;publicCatalogCaveat?:string|null;
 costVerified:boolean;retailApproved:boolean;sellable:boolean;
 note:string;
};
type Research={
 index:number;title:string;originalBlueprintId?:number;
 status:string;error?:string;candidatesInspected?:number;
 alternatives?:Alternative[];
};
type CostResult={
 slot:string;originalTitle?:string;replacementTitle:string;providerName?:string;
 option?:string;status:string;error?:string;diagnostic?:string;
 exactManufacturingCostCents?:number|null;usShippingCents?:number|null;
 proposedRetailCents?:number|null;modeledContributionCents?:number|null;
 newPrivateRecordCreated?:boolean;
};
type DraftResult={
 slot:string;title:string;status:string;reason?:string;
 sellerTitle?:string;
 existingListingPreserved?:{title:string;status:string;price:number;category:string}|null;
 manufacturingCents?:number;shippingCents?:number;
 proposedRetailCents?:number;modeledContributionCents?:number;
};
const indexes=[0,2,3,4] as const;
const usd=(n:number)=>"$"+(n/100).toFixed(2);

export default function ReplacementGarmentResearch(){
 const [loading,setLoading]=useState(false);
 const [rows,setRows]=useState<Research[]>([]);
 const [progress,setProgress]=useState("");
 const [copied,setCopied]=useState(false);
 const [researchMode,setResearchMode]=useState<"style"|"budget">("style");
 const [costBusy,setCostBusy]=useState(false);
 const [costResults,setCostResults]=useState<CostResult[]>([]);
 const [costMessage,setCostMessage]=useState("");
 const [costCopied,setCostCopied]=useState(false);
 const [budgetCostBusy,setBudgetCostBusy]=useState(false);
 const [budgetCostResults,setBudgetCostResults]=useState<CostResult[]>([]);
 const [budgetCostMessage,setBudgetCostMessage]=useState("");
 const [budgetCostCopied,setBudgetCostCopied]=useState(false);
 const [budgetReleaseBusy,setBudgetReleaseBusy]=useState(false);
 const [budgetReleaseResults,setBudgetReleaseResults]=useState<Array<{
   title:string;variantId:number;status:string;reason?:string;
 }>>([]);
 const [budgetReleaseMessage,setBudgetReleaseMessage]=useState("");
 const [budgetReleaseCopied,setBudgetReleaseCopied]=useState(false);
 const [approving,setApproving]=useState(false);
 const [draftResults,setDraftResults]=useState<DraftResult[]>([]);
 const [draftMessage,setDraftMessage]=useState("");
 const [draftCopied,setDraftCopied]=useState(false);
 const [poloBusy,setPoloBusy]=useState(false);
 const [poloResult,setPoloResult]=useState<CostResult|null>(null);
 const [poloMessage,setPoloMessage]=useState("");
 const [longSleeveBusy,setLongSleeveBusy]=useState(false);
 const [longSleeveMessage,setLongSleeveMessage]=useState("");
 const [longSleeveResult,setLongSleeveResult]=useState<{
   title?:string;status?:string;reason?:string;retailCents?:number
 }|null>(null);
 const [releaseBusy,setReleaseBusy]=useState(false);
 const [releaseStatus,setReleaseStatus]=useState("");
 const [releaseResult,setReleaseResult]=useState<{
   status?:string;reason?:string;title?:string;
   option?:string;retailCents?:number;variantId?:number;
 }|null>(null);
 async function verifyLeftChestPolo(){
  if(poloBusy||loading||costBusy||budgetCostBusy||approving||releaseBusy)return;
  if(!window.confirm(
    "Find the EXACT U.S. supplier price for the Gildan DryBlend "+
    "Youth Jersey Polo, fixed SwiftPOD provider 39 / variant 120770? "+
    "Only a small LEFT-CHEST DTG/DTF print is permitted. All other "+
    "print slots, especially the neck label, must contain ZERO artwork. "+
    "This owner-only step may create/reuse one HIDDEN, unpublished, "+
    "DO NOT PRINT supplier price template. It will return exact "+
    "manufacturing, U.S. shipping and a private retail proposal. "+
    "No customer checkout, payment, supplier order or printing occurs."
  ))return;
  setPoloBusy(true);setPoloResult(null);
  setPoloMessage("Checking current SwiftPOD catalog, left-chest "+
    "dimensions and U.S. shipping, then exact hidden shop cost...");
  try{
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token)throw Error("Verified NOVÉA owner login required.");
    const response=await fetch("/api/admin/replacement-front-only-cost",{
      method:"POST",cache:"no-store",
      headers:{"Content-Type":"application/json",
        Authorization:"Bearer "+session.access_token},
      body:JSON.stringify({slot:"polo-left-chest",
        confirmed:"prepare_private_front_only_replacement_quote_no_purchase"})
    });
    const data=await response.json() as CostResult;
    setPoloResult(data);
    setPoloMessage(response.ok&&data.status===
      "EXACT_FRONT_ONLY_COST_FOUND_NOT_APPROVED"?
      "One USA-based LEFT-CHEST-ONLY youth polo cost verified. "+
      "Neck printing is disabled in the private supplier template. "+
      "Price is a proposal, not customer-sale approval.":
      "HOLD — "+(data.error??data.diagnostic??data.status??
        "Exact U.S. polo manufacturing quote missing."));
  }catch(e){
    setPoloMessage("HOLD — "+(
      e instanceof Error?e.message:"Supplier unavailable."));
  }finally{setPoloBusy(false);}
 }
  async function activateLongSleeve(){
  if(longSleeveBusy||loading||approving||costBusy)return;
  if(!window.confirm(
    "Activate the EXISTING approved private draft "+
    "'Youth Long Sleeve Competitor Tee (Sport-Tek Front Print)' "+
    "Black / Small at $29.99 total including basic U.S. shipping? "+
    "Supplier Fulfill Engine (U.S.), blueprint 1141, provider 217, "+
    "variant 87633, front DTF only. NOVÉA will verify the exact "+
    "$18.18 manufacturing cost and $4.49 U.S. shipping again, "+
    "and confirm the current Atomic Blue / Small product remains "+
    "unchanged at $30.99. Customer orders may use live checkout "+
    "only if every supplier check passes. This activation does "+
    "NOT charge a card, submit a supplier order, or manufacture anything."
  ))return;
  setLongSleeveBusy(true);
  setLongSleeveMessage("Checking the original active listing, private "+
    "Black/Small quote, U.S. supplier and front-only printing...");
  setLongSleeveResult(null);
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("Sign in as the verified NOVÉA owner.");
   const response=await fetch("/api/admin/activate-long-sleeve-replacement",{
     method:"POST",cache:"no-store",
     headers:{"Content-Type":"application/json",
       Authorization:"Bearer "+session.access_token},
     body:JSON.stringify({
       confirmed:"release_distinct_sport_tek_youth_long_sleeve_black_small",
       variantId:87633,priceCents:2999
     })
   });
   const result=await response.json() as{
     title?:string;status?:string;reason?:string;retailCents?:number
   };
   setLongSleeveResult(result);
   const pass=response.ok&&[
     "ACTIVATED_EXACT_LONG_SLEEVE_FRONT_ONLY",
     "ALREADY_ACTIVE_LONG_SLEEVE_VERIFIED"
   ].includes(result.status??"");
   setLongSleeveMessage(pass?
     "Sport-Tek Black / Small long sleeve ACTIVE at $29.99 delivered; "+
     "Atomic Blue / Small preserved. Checkout still rechecks every "+
     "supplier and shipping condition; no owner order or payment created.":
     "HOLD — "+(result.reason??result.status??"Unable to verify release."));
  }catch(e){
   setLongSleeveMessage("HOLD — "+(
     e instanceof Error?e.message:"Supplier approval unavailable."));
  }finally{setLongSleeveBusy(false);}
 }
  async function releaseYouthCompetitor(){
  if(releaseBusy||loading||approving||costBusy)return;
  if(!window.confirm(
    "Release ONLY Sport-Tek Youth Competitor Tee, Black / Small "+
    "(Printify fixed U.S. supplier 217, variant 87747), at $27.99 "+
    "INCLUDING basic U.S. shipping? NOVÉA independently verifies the "+
    "exact manufacturing cost ($16.37), shipping ($4.49), front-only "+
    "DTF print and saved supplier template before marking the "+
    "existing private draft ACTIVE. This does not create any payment, "+
    "supplier order or manufacturing. The held Gildan DryBlend original "+
    "and all other unapproved variants stay blocked."
  ))return;
  setReleaseBusy(true);setReleaseStatus(
    "Rechecking exact U.S. supplier, no neck printing, current cost and draft...");
  setReleaseResult(null);
  try{
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token)throw Error("Sign in to NOVÉA as the owner.");
    const response=await fetch("/api/admin/activate-youth-competitor",{
      method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+session.access_token,
        "Content-Type":"application/json"},
      body:JSON.stringify({
        confirmed:"release_one_sport_tek_youth_competitor_front_only",
        variantId:87747,priceCents:2799
      })
    });
    const data=await response.json() as{
      status?:string;reason?:string;title?:string;
      option?:string;retailCents?:number;variantId?:number
    };
    setReleaseResult(data);
    const good=response.ok&&[
      "ACTIVATED_EXACT_FRONT_ONLY_REPLACEMENT",
      "ALREADY_ACTIVE_SUPPLIER_VERIFIED"
    ].includes(data.status??"");
    setReleaseStatus(good?
      "Youth Competitor Tee Black / Small registered ACTIVE. "+
      "Checkout still independently checks live U.S. supplier "+
      "and approved price; no owner payment or production occurred.":
      "HOLD — "+(data.reason??data.status??"Supplier approval unavailable."));
  }catch(e){
    setReleaseStatus("HOLD — "+(
      e instanceof Error?e.message:"Supplier verification unavailable."));
  }finally{setReleaseBusy(false);}
 }
  async function research(budget=false){
  if(loading)return;
  setLoading(true);setCopied(false);setRows([]);
  setResearchMode(budget?"budget":"style");
  const reports:Research[]=[];
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("NOVÉA owner sign-in required.");
   for(const index of indexes){
    const title=PENDING_MERCH_PRICE_REVIEW[index]?.title??"Held garment";
    setProgress((budget?"Searching affordable U.S. front-only garments: ":"Researching comparable front-only U.S. garment: ")+title);
    try{
     const res=await fetch(
      "/api/admin/front-only-replacement-research?index="+index+
        (budget?"&budget=1":""),{
       headers:{Authorization:"Bearer "+session.access_token},
       cache:"no-store"
      });
     const report=await res.json() as Research;
     if(!res.ok)throw Error(report.error??"Supplier catalog unavailable.");
     reports.push({...report,index,title});
    }catch(e){
     reports.push({index,title,status:"HOLD_REPLACEMENT_RESEARCH_ERROR",
      error:e instanceof Error?e.message:"Supplier research unavailable."});
    }
    setRows([...reports]);
   }
   const found=reports.filter(x=>(x.alternatives?.length??0)>0).length;
   setProgress((budget?"Low-cost USA replacement search: ":"Cross-blueprint replacement research: ")+found+
    "/4 garments have one or more read-only supplier candidates. "+
    "No exact manufacturing prices verified. Original products unchanged.");
  }catch(e){
   setProgress(e instanceof Error?e.message:"Cannot research supplier replacements.");
  }finally{setLoading(false);}
 }
 async function resolveLongSleeveOnly(){
  if(approving||costBusy||loading)return;
  if(!window.confirm(
    "Resolve the existing Youth Long Sleeve Competitor Tee title conflict "+
    "by keeping its old seller listing UNCHANGED and, only after "+
    "fresh supplier and price verification, creating a separate "+
    "Sport-Tek Front Print NON-SELLING DRAFT at $29.99 delivered? "+
    "No customer checkout, payment, Printify order or production."
  ))return;
  setApproving(true);setDraftCopied(false);setDraftResults([]);
  setDraftMessage("Checking the long-sleeve seller conflict and current supplier cost...");
  try{
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token)throw Error("Sign in as the NOVÉA owner.");
    const response=await fetch("/api/admin/approve-youth-replacement-draft",{
      method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+session.access_token,
       "Content-Type":"application/json"},
      body:JSON.stringify({
       slot:"long-sleeve",
       confirmed:"approve_current_front_only_youth_replacement_draft"
      })
    });
    const result=await response.json() as DraftResult;
    setDraftResults([result]);
    const approved=[
      "OWNER_APPROVED_DISTINCT_DRAFT_OLD_LISTING_PRESERVED",
      "OWNER_APPROVED_DRAFT_CHECKOUT_BLOCKED",
      "ALREADY_OWNER_APPROVED_DRAFT_NOT_FOR_SALE"
    ].includes(result.status);
    setDraftMessage(approved?
      "Long-sleeve draft resolved. Existing seller listing preserved; "+
      "Youth Competitor Tee remains in its previously approved draft. "+
      "No customer checkout or manufacturing.":
      "Long-sleeve still HOLD: "+(result.reason??result.status));
  }catch(e){
    const msg=e instanceof Error?e.message:"Supplier approval unavailable.";
    setDraftResults([{slot:"long-sleeve",
      title:"Youth Long Sleeve Competitor Tee",
      status:"HOLD_APPROVAL_UNAVAILABLE",reason:msg}]);
    setDraftMessage("Long-sleeve still HOLD: "+msg);
  }finally{setApproving(false);}
 }
  async function approveTwoYouthDrafts(){
  if(approving||costBusy||loading)return;
  if(!window.confirm(
    "Owner approval requested for TWO DIFFERENT Sport-Tek garment styles "+
    "(not the original held shirts): Youth Long Sleeve Competitor Tee "+
    "at $29.99 total and Youth Competitor Tee at $27.99 total, "+
    "including basic U.S. shipping. Independently recheck both "+
    "manufacturing costs and front-only print areas, then create "+
    "NOVÉA HIDDEN DRAFT records only. NO customer checkout, "+
    "Printify publishing, order, payment or printing. Approve?"
  ))return;
  setApproving(true);setDraftResults([]);setDraftCopied(false);
  const rows:DraftResult[]=[];
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("Sign in as the verified NOVÉA owner.");
   for(const slot of ["long-sleeve","performance"] as const){
    setDraftMessage("Checking owner approval for "+
      (slot==="long-sleeve"?"Youth Long Sleeve Competitor Tee":
       "Youth Competitor Tee"));
    try{
      const response=await fetch("/api/admin/approve-youth-replacement-draft",{
       method:"POST",cache:"no-store",
       headers:{Authorization:"Bearer "+session.access_token,
        "Content-Type":"application/json"},
       body:JSON.stringify({slot,
        confirmed:"approve_current_front_only_youth_replacement_draft"})
      });
      const result=await response.json() as DraftResult;
      rows.push({...result,slot});
    }catch(e){
      rows.push({slot,title:slot==="long-sleeve"?
       "Youth Long Sleeve Competitor Tee":"Youth Competitor Tee",
       status:"HOLD_APPROVAL_UNAVAILABLE",
       reason:e instanceof Error?e.message:"Owner review unavailable."});
    }
    setDraftResults([...rows]);
   }
   const staged=rows.filter(x=>
     x.status==="OWNER_APPROVED_DRAFT_CHECKOUT_BLOCKED"||
     x.status==="OWNER_APPROVED_DISTINCT_DRAFT_OLD_LISTING_PRESERVED"||
     x.status==="ALREADY_OWNER_APPROVED_DRAFT_NOT_FOR_SALE").length;
   setDraftMessage(staged+
     "/2 approved NOVÉA seller drafts. "+
     (2-staged)+" HOLD. No customer checkout, payment, publication or manufacturing.");
  }catch(e){
   setDraftMessage(e instanceof Error?e.message:"Approval service unavailable.");
  }finally{setApproving(false);}
 }
 function copyDraftResults(){
   const lines=[
    "NOVÉA — TWO FRONT-ONLY YOUTH OWNER DRAFT REGISTRATIONS",
    draftMessage,
    ...draftResults.map(x=>x.title+" | "+x.status+
      (x.sellerTitle&&x.sellerTitle!==x.title?
        " | NEW DISTINCT PRIVATE DRAFT: "+x.sellerTitle:"")+
      " | retail "+(x.proposedRetailCents==null?
       "UNVERIFIED":usd(x.proposedRetailCents))+
      (x.existingListingPreserved?
        " | PRESERVED EXISTING SELLER LISTING: "+
        x.existingListingPreserved.title+" / "+
        x.existingListingPreserved.status+" / $"+
        Number(x.existingListingPreserved.price).toFixed(2):"")+
      " | "+(x.reason??"Owner-staged draft; public checkout blocked.")),
    "No original garment supplier, public checkout, orders or payments changed."
   ];
   void navigator.clipboard.writeText(lines.join("\n"))
     .then(()=>setDraftCopied(true)).catch(()=>setDraftCopied(false));
 }
  async function activateBudgetGarments(onlyCheapest:boolean){
  if(budgetReleaseBusy||budgetCostBusy||loading||costBusy||approving)return;
  const recommended=new Set([179114,261570]);
  const selected=BUDGET_GARMENT_CATALOG.filter(v=>
    !onlyCheapest||recommended.has(v.variantId));
  const lines=selected.map(v=>"• "+v.title+": "+
    usd(v.retailCents)+" INCLUDING basic U.S. shipping");
  if(!window.confirm(
    "APPROVE NOVÉA RETAIL PRICES AND ACTIVATE FOR CUSTOMER SALES?\n\n"+
    lines.join("\n")+"\n\nOnly the exact U.S. provider, "+
    "size/color, private manufacturing cost and front print layout will "+
    "be accepted. Every current supplier cost and shipping rate is "+
    "rechecked. Actual customer purchases can then use NOVÉA live "+
    "Stripe checkout and manual fulfillment. This owner action "+
    "does NOT charge a card, create a Printify order or start printing. "+
    "Any failed supplier validation stays ON HOLD."
  ))return;
  setBudgetReleaseBusy(true);setBudgetReleaseCopied(false);
  setBudgetReleaseResults([]);setBudgetReleaseMessage(
    "Checking current costs and activating approved garments...");
  const results:Array<{title:string;variantId:number;status:string;reason?:string}>=[];
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("NOVÉA verified owner sign-in required.");
   for(let i=0;i<selected.length;i++){
    const item=selected[i];
    setBudgetReleaseMessage("Exact live U.S. supplier approval "+(i+1)+
      "/"+selected.length+": "+item.title);
    try{
     const response=await fetch("/api/admin/activate-budget-garment",{
       method:"POST",cache:"no-store",
       headers:{"Content-Type":"application/json",
         Authorization:"Bearer "+session.access_token},
       body:JSON.stringify({
         confirmed:"approve_exact_budget_garment_for_live_sale",
         variantId:item.variantId,priceCents:item.retailCents,
         title:item.title
       })
     });
     const data=await response.json() as{
       status?:string;reason?:string;title?:string
     };
     results.push({title:item.title,variantId:item.variantId,
       status:response.ok&&data.title===item.title?
         data.status??"HOLD":"HOLD",
       reason:data.reason});
    }catch(error){
     results.push({title:item.title,variantId:item.variantId,
       status:"HOLD",reason:error instanceof Error?
         error.message:"Supplier or retail registration unavailable."});
    }
    setBudgetReleaseResults([...results]);
   }
   const active=results.filter(v=>[
     "ACTIVATED_LIVE_CHECKOUT_GATED",
     "ALREADY_ACTIVE_LIVE_SUPPLIER_VERIFIED"
   ].includes(v.status)).length;
   setBudgetReleaseMessage(active+"/"+selected.length+
     " selected garment styles registered ACTIVE at approved retail. "+
     (selected.length-active)+" HOLD. Each customer checkout still "+
     "requires fresh supplier printing, cost and U.S. shipping checks.");
  }catch(error){
   setBudgetReleaseMessage(error instanceof Error?error.message:
     "Owner retail activation unavailable.");
  }finally{setBudgetReleaseBusy(false);}
 }
 function copyBudgetReleaseResults(){
   void navigator.clipboard.writeText([
     "NOVÉA — OWNER RELEASE OF VERIFIED BUDGET USA GARMENTS",
     budgetReleaseMessage,
     ...budgetReleaseResults.map(v=>v.title+" | "+v.status+
       " | exact variant "+v.variantId+
       (v.reason?" | HOLD: "+v.reason:"")),
     "Live checkout remains gated per exact SKU; this approval action "+
       "created NO payments, Printify orders or manufacturing.",
     "Old Gildan DryBlend, original neck print and unresolved polo unchanged."
   ].join("\n")).then(()=>setBudgetReleaseCopied(true))
      .catch(()=>setBudgetReleaseCopied(false));
 }
 async function verifyFourBudgetCosts(){
  if(loading||costBusy||approving||releaseBusy||budgetCostBusy)return;
  if(!window.confirm(
    "Prepare or reuse FOUR separate HIDDEN DO NOT PRINT supplier-cost "+
    "records, only for the exact U.S. providers, colors, sizes and front "+
    "printing positions in your latest budget report? "+
    "Products: Gildan Kids Heavy Cotton Tee (Black/S), Port & Company "+
    "Youth Easy Cotton Tee (Jet Black/S), American Apparel 3/4 Raglan "+
    "(White/Heather Cardinal/S), and Next Level Tri-Blend Raglan "+
    "(Premium Heather/Vintage Black/S). "+
    "Only live Printify manufacturing costs can produce private retail "+
    "proposals. No customer checkout, Printify orders, charges, "+
    "production, public publishing, or changes to old records."
  ))return;
  setBudgetCostBusy(true);setBudgetCostCopied(false);
  setBudgetCostResults([]);
  const slots=["budget-cotton","budget-easy-cotton","budget-raglan",
    "budget-raglan-tri-blend"] as const;
  const labels=[
    "Kids Heavy Cotton Tee (Gildan 5000B)",
    "Youth Easy Cotton Tee (Port & Company PC43Y)",
    "Unisex CVC Three-Quarter Sleeve Tee (American Apparel)",
    "Unisex Tri-Blend 3/4 Raglan Tee (Next Level)"
  ];
  const results:CostResult[]=[];
  try{
    const {data:{session}}=await supabase.auth.getSession();
    if(!session?.access_token)throw Error("Sign in as NOVÉA owner.");
    for(let i=0;i<slots.length;i++){
      const slot=slots[i];
      setBudgetCostMessage("Private exact manufacture and U.S. shipping "+
        "review "+(i+1)+"/4: "+labels[i]);
      try{
        const response=await fetch(
          "/api/admin/replacement-front-only-cost",{
          method:"POST",cache:"no-store",
          headers:{Authorization:"Bearer "+session.access_token,
            "Content-Type":"application/json"},
          body:JSON.stringify({
            slot,
            confirmed:"prepare_private_front_only_replacement_quote_no_purchase"
          })
        });
        const data=await response.json() as CostResult;
        results.push({...data,slot,
          replacementTitle:data.replacementTitle??labels[i]});
      }catch(e){
        results.push({slot,replacementTitle:labels[i],
          status:"HOLD_COST_SERVICE_UNAVAILABLE",
          error:e instanceof Error?e.message:"Supplier unavailable."});
      }
      setBudgetCostResults([...results]);
    }
    const verified=results.filter(x=>x.status===
      "EXACT_FRONT_ONLY_COST_FOUND_NOT_APPROVED");
    const sorted=[...verified].sort((a,b)=>
      (a.proposedRetailCents??Number.POSITIVE_INFINITY)-
      (b.proposedRetailCents??Number.POSITIVE_INFINITY));
    setBudgetCostMessage(verified.length+"/4 exact front-only supplier "+
      "costs verified; "+(4-verified.length)+" HOLD. "+
      (sorted.length?"Lowest verified proposed retail: "+
        sorted[0].replacementTitle+" "+
        usd(sorted[0].proposedRetailCents!)+". ":"")+
      "These are PRIVATE proposals, not approved prices or sellable items.");
  }catch(e){
    setBudgetCostMessage(e instanceof Error?e.message:
      "Supplier cost verification unavailable.");
  }finally{setBudgetCostBusy(false);}
 }
 function copyFourBudgetCosts(){
   const verified=budgetCostResults.filter(x=>x.status===
     "EXACT_FRONT_ONLY_COST_FOUND_NOT_APPROVED");
   const lines=[
     "NOVÉA — CHEAP USA GARMENT EXACT PRIVATE SUPPLIER COST COMPARISON",
     budgetCostMessage,
     ...budgetCostResults.map(x=>
       x.replacementTitle+" | "+x.status+
       " | exact shop manufacturing "+(x.exactManufacturingCostCents==null?
         "HOLD":usd(x.exactManufacturingCostCents))+
       " | exact US basic shipping "+(x.usShippingCents==null?
         "HOLD":usd(x.usShippingCents))+
       " | RETAIL PROPOSAL NOT APPROVED "+(x.proposedRetailCents==null?
         "HOLD":usd(x.proposedRetailCents))+
       " | modeled contribution "+(x.modeledContributionCents==null?
         "HOLD":usd(x.modeledContributionCents))+
       " | "+(x.error??x.diagnostic??"Front-only private supplier cost record verified.")
     ),
     "Cotton everyday youth tees are NOT a substitute for moisture-wicking "+
       "DryBlend without changing the customer-facing product description.",
     "Original long-sleeve Sport-Tek exact cost already verified $18.18; "+
       "no need to repeat it. Youth polo still has NO eligible front-only "+
       "supplier in the latest catalog search.",
     "No customer checkout, order, payment, publishing or manufacturing.",
     "Original neck print records and active seller listings unchanged."
   ];
   void navigator.clipboard.writeText(lines.join("\n"))
     .then(()=>setBudgetCostCopied(true))
     .catch(()=>setBudgetCostCopied(false));
 }
  async function verifyYouthCosts(){
  if(costBusy||loading)return;
  if(!window.confirm(
   "Create at most TWO independent HIDDEN DO NOT PRINT Printify supplier "+
   "cost-only records for: Youth Long Sleeve Competitor Tee and "+
   "Youth Competitor Tee? Their old neck-print garment records are "+
   "never edited. No products go on sale, no customer payment, "+
   "Printify order, manufacturing or publication occurs. "+
   "Any returned retail amount is an unapproved private proposal."
  ))return;
  setCostBusy(true);setCostCopied(false);setCostResults([]);
  const reports:CostResult[]=[];
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("NOVÉA owner session required.");
   for(const slot of ["long-sleeve","performance"] as const){
    setCostMessage("Checking exact hidden shop manufacturing cost: "+
      (slot==="long-sleeve"?"Youth Long Sleeve Competitor Tee":
        "Youth Competitor Tee"));
    try{
     const response=await fetch("/api/admin/replacement-front-only-cost",{
      method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+session.access_token,
        "Content-Type":"application/json"},
      body:JSON.stringify({
       slot,confirmed:"prepare_private_front_only_replacement_quote_no_purchase"
      })
     });
     const data=await response.json() as CostResult;
     reports.push({...data,slot});
    }catch(e){
     reports.push({slot,replacementTitle:slot==="long-sleeve"?
       "Youth Long Sleeve Competitor Tee":"Youth Competitor Tee",
       status:"HOLD_PRIVATE_COST_UNAVAILABLE",
       error:e instanceof Error?e.message:"Supplier verification unavailable."});
    }
    setCostResults([...reports]);
   }
   const verified=reports.filter(p=>p.status===
     "EXACT_FRONT_ONLY_COST_FOUND_NOT_APPROVED").length;
   setCostMessage("Private replacement manufacturing cost review: "+
     verified+"/2 verified, "+(2-verified)+
     " still HOLD. Neither replacement is for sale.");
  }catch(e){
   setCostMessage(e instanceof Error?e.message:
     "Private exact-cost review unavailable.");
  }finally{setCostBusy(false);}
 }
 function copyCostResults(){
  const lines=[
   "NOVÉA — EXACT COST OF TWO FRONT-ONLY YOUTH REPLACEMENTS (PRIVATE)",
   costMessage,
   ...costResults.map(x=>
    x.replacementTitle+" | "+x.status+
    " | manufacturing "+(x.exactManufacturingCostCents==null?
      "NOT VERIFIED":usd(x.exactManufacturingCostCents))+
    " | US shipping "+(x.usShippingCents==null?
      "NOT VERIFIED":usd(x.usShippingCents))+
    " | NOT-APPROVED retail proposal "+(x.proposedRetailCents==null?
      "NOT VERIFIED":usd(x.proposedRetailCents))+
    " | modeled contribution "+(x.modeledContributionCents==null?
      "NOT VERIFIED":usd(x.modeledContributionCents))+
    " | "+(x.error??x.diagnostic??"Supplier cost and front-only layout checked.")
   ),
   "No original supplier record changed; no checkout, manufacturing or payments."
  ];
  void navigator.clipboard.writeText(lines.join("\n"))
   .then(()=>setCostCopied(true)).catch(()=>setCostCopied(false));
 }
  function copy(){
  const lines=[
   researchMode==="budget"?"NOVÉA — CHEAPER USA FRONT-ONLY GARMENTS — READ ONLY":"NOVÉA — FRONT-ONLY REPLACEMENT GARMENTS (READ-ONLY / NOT FOR SALE)",
   progress,
   ...rows.flatMap(r=>[
    r.title+" | "+r.status+
     (r.error?" | "+r.error:"")+" | "+(r.candidatesInspected??0)+
     " comparable blueprints inspected",
    ...(r.alternatives??[]).map(a=>
     "REPLACEMENT OPTION: "+a.replacementTitle+" | "+a.brand+" "+a.model+
     " | blueprint "+a.blueprintId+" | "+a.providerName+
     " (U.S.-address provider "+a.providerId+") | "+a.option+
     " variant "+a.variantId+" | "+a.frontPosition+" / "+a.decorationMethod+
     " "+a.width+"×"+a.height+
     " | US "+a.shippingMethod+" shipping "+usd(a.usShippingCents)+
     (a.publicCatalogStartingCents!=null?" | PUBLIC STARTING COST "+
       usd(a.publicCatalogStartingCents)+" (NOT VERIFIED MANUFACTURING)":"")+
     (a.publicCatalogCaveat?" | "+a.publicCatalogCaveat:"")+
     " | exact manufacturing NOT VERIFIED | retail NOT APPROVED")
   ]),
   "The candidate garments may differ in fabric, style, brand and fit. "+
    "Budget cotton tees are NOT equivalent to moisture-wicking DryBlend; "+
    "public starting prices are NOT exact fixed US supplier costs. "+
    "All remain unpublished, unpriced and unavailable for checkout.",
   "No existing neck-print supplier records or customer products were modified."
  ];
  void navigator.clipboard.writeText(lines.join("\n"))
   .then(()=>setCopied(true)).catch(()=>setCopied(false));
 }
 const found=rows.reduce((n,x)=>n+(x.alternatives?.length??0),0);
 return <section aria-label="Alternative garment blueprint research"
  style={{margin:"18px 0",padding:18,border:"1px solid #D8C6D0",
    borderRadius:12,background:"#FFFBFD",display:"grid",gap:10}}>
  <h3 style={{margin:0,fontSize:19,color:"#51394A"}}>
   Alternative Front-Only Garments — Different Printify Blueprints
  </h3>
  <p style={{margin:0,fontSize:14}}>
   The four original garment blueprints did not provide a verified U.S.
   front-only supplier. This separate, read-only search checks comparable
   long-sleeve youth tees, youth polos, performance tees and adult raglans
   from <strong>different</strong> Printify blueprints. It checks supplier
   location, the print layout and U.S. shipping. Comparable does not mean
   identical. The additional budget search includes cheap everyday cotton
   youth tees that are NOT moisture-wicking DryBlend replacements. Public
   catalog starting prices are only indicative; exact fixed-provider
   manufacturing requires a new hidden private supplier shop quote.
  </p>
  <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
   <button type="button" onClick={()=>void research()} disabled={loading}
    style={{padding:"11px 16px",background:"#BFD3E3",color:"#342d36",
      border:"1px solid #B4C8D8",borderRadius:9,
      cursor:loading?"wait":"pointer",fontWeight:700}}>
    {loading?"Checking replacement supplier catalog...":
      "Find 4 Front-Only Replacement Garments — No Purchase"}
   </button>
   <button type="button" onClick={()=>void research(true)} disabled={loading}
    style={{padding:"11px 16px",background:"#F3E5D6",color:"#342d36",
      border:"1px solid #D8C6AC",borderRadius:9,
      cursor:loading?"wait":"pointer",fontWeight:700}}>
    {loading?"Checking supplier costs and US shipping...":
     "Find Lower-Cost USA Garments — No Purchase"}
   </button>
   {rows.length>0&&<button type="button" onClick={copy}
    disabled={loading}
    style={{padding:"11px 16px",background:"#FFFFFF",
      border:"1px solid #B4C8D8",borderRadius:9,fontWeight:700}}>
    {copied?"Copied!":"Copy Complete Replacement Research"}
   </button>}
  </div>
  {progress&&<p role="status" style={{margin:0,fontWeight:700}}>{progress}</p>}
  {rows.length>0&&<div style={{display:"grid",gap:10}}>
   {rows.map(r=><article key={r.index} style={{padding:12,
    background:"#FFFFFF",border:"1px solid #E5DCE1",borderRadius:9}}>
    <strong>{r.title}</strong>
    <div style={{fontSize:13}}>
     {(r.alternatives?.length??0)>0?
       (r.alternatives?.length??0)+" candidate(s) — NOT YET FOR SALE":
       "HOLD — no replacement supplier fully verified yet"}
    </div>
    {r.error&&<div style={{fontSize:13,color:"#A43E45"}}>{r.error}</div>}
    {(r.alternatives??[]).map(a=><div key={a.blueprintId+":"+a.variantId}
     style={{marginTop:9,paddingTop:8,borderTop:"1px solid #E5DCE1",
       fontSize:13}}>
      <strong>{a.replacementTitle} — {a.brand} {a.model}</strong>
      <div>{a.providerName} (U.S. provider) · {a.option}</div>
      <div>Front: {a.frontPosition} ({a.decorationMethod}) ·
       U.S. {a.shippingMethod} shipping {usd(a.usShippingCents)}</div>
      {a.publicCatalogStartingCents!=null&&<div>
       Public starting price: {usd(a.publicCatalogStartingCents)}
       {" "}— NOT a verified exact manufacturing cost.
      </div>}
      {a.publicCatalogCaveat&&<div>{a.publicCatalogCaveat}</div>}
      <div><strong>Manufacturing: not verified. Retail: not approved.</strong></div>
      <div>Blueprint {a.blueprintId}, variant {a.variantId}</div>
     </div>)}
   </article>)}
  </div>}
  {rows.length>0&&!loading&&<p style={{margin:0,fontSize:13}}>
   {found} comparable supplier candidate(s) identified; each still needs
   a new hidden exact-cost record, suitability review, owner-approved retail,
   and independent checkout and fulfillment checks.
  </p>}
  <div style={{borderTop:"1px solid #D8C6D0",paddingTop:14,
    display:"grid",gap:10}}>
   <strong>Compare four lower-cost U.S.-provider garments using exact shop costs</strong>
   <p style={{margin:0,fontSize:14}}>
    Two everyday cotton youth tees and two genuine three-quarter-sleeve
    raglans passed the U.S.-provider, front-print and shipping catalog
    checks. The public starting prices are <strong>not</strong> their
    actual Printify shop manufacturing costs. This owner-only review
    creates or reuses hidden cost-only records and compares exact
    manufacturing, U.S. shipping and proposed delivered retail with
    NOVÉA's minimum $5 contribution. It does not enable sales.
   </p>
   <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
     <button type="button"
       disabled={budgetCostBusy||costBusy||loading||approving||releaseBusy}
       onClick={()=>void verifyFourBudgetCosts()}
       style={{padding:"11px 16px",background:"#F3E5D6",
         border:"1px solid #D8C6AC",borderRadius:9,
         cursor:budgetCostBusy?"wait":"pointer",fontWeight:700}}>
       {budgetCostBusy?"Verifying four exact hidden shop costs...":
         "Verify 4 Budget USA Garment Costs — No Purchase"}
     </button>
     {budgetCostResults.length>0&&<button type="button"
       disabled={budgetCostBusy} onClick={copyFourBudgetCosts}
       style={{padding:"11px 16px",background:"white",
         border:"1px solid #B4C8D8",borderRadius:9,fontWeight:700}}>
       {budgetCostCopied?"Copied!":"Copy Complete Budget Cost Comparison"}
     </button>}
   </div>
   {budgetCostMessage&&<p role="status"
     style={{margin:0,fontWeight:700}}>{budgetCostMessage}</p>}
   {budgetCostResults.length>0&&
     <div style={{display:"grid",gap:7}}>
       {budgetCostResults.map(x=><article key={x.slot}
         style={{background:"white",border:"1px solid #E5DCE1",
           borderRadius:9,padding:12,fontSize:13,display:"grid",gap:4}}>
          <strong>{x.replacementTitle}</strong>
          <div>{x.status.replaceAll("_"," ")}</div>
          <div>Exact manufacturing: {x.exactManufacturingCostCents==null?
            "Not verified":usd(x.exactManufacturingCostCents)}
            {" · "}U.S. shipping: {x.usShippingCents==null?
              "Not verified":usd(x.usShippingCents)}</div>
          <div>Proposed delivered retail: {x.proposedRetailCents==null?
            "On HOLD":usd(x.proposedRetailCents)}
            {" · "}Modeled contribution: {x.modeledContributionCents==null?
              "Not verified":usd(x.modeledContributionCents)}</div>
          {(x.error||x.diagnostic)&&<div>
            Supplier HOLD reason: {x.error??x.diagnostic}
          </div>}
       </article>)}
     </div>}
   <div style={{borderTop:"1px solid #E5DCE1",
      paddingTop:12,display:"grid",gap:9}}>
     <strong>Owner retail approval — exact U.S. supplier records</strong>
     <p style={{margin:0,fontSize:13}}>
       Two lower-priced options are recommended: Youth Easy Cotton
       $23.99 (Jet Black / Small) and American Apparel ¾ Raglan
       $30.99 (White/Heather Cardinal / Small). The other two
       qualifying alternatives are Gildan Heavy Cotton $24.99 and
       Next Level Tri-Blend Raglan $34.99. All totals include
       basic U.S. shipping. You may activate the economical pair
       or all four, but only after explicit retail-price approval.
     </p>
     <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
       <button type="button" disabled={budgetReleaseBusy||budgetCostBusy}
         onClick={()=>void activateBudgetGarments(true)}
         style={{padding:"11px 16px",border:"1px solid #A6C5AF",
           background:"#DDEBDD",borderRadius:9,fontWeight:700}}>
         {budgetReleaseBusy?"Verifying U.S. suppliers...":
           "Approve & Activate 2 Best-Value Garments — No Purchase"}
       </button>
       <button type="button" disabled={budgetReleaseBusy||budgetCostBusy}
         onClick={()=>void activateBudgetGarments(false)}
         style={{padding:"11px 16px",border:"1px solid #B4C8D8",
           background:"#BFD3E3",borderRadius:9,fontWeight:700}}>
         {budgetReleaseBusy?"Checking product records...":
           "Approve & Activate All 4 Garments — No Purchase"}
       </button>
       {budgetReleaseResults.length>0&&<button type="button"
         disabled={budgetReleaseBusy} onClick={copyBudgetReleaseResults}
         style={{padding:"11px 16px",border:"1px solid #B4C8D8",
           background:"white",borderRadius:9,fontWeight:700}}>
          {budgetReleaseCopied?"Copied!":"Copy Retail Activation Results"}
       </button>}
     </div>
     {budgetReleaseMessage&&<p role="status"
       style={{margin:0,fontWeight:700}}>{budgetReleaseMessage}</p>}
     {budgetReleaseResults.map(v=><div key={v.variantId}
       style={{padding:9,background:"white",border:"1px solid #E5DCE1",
         borderRadius:8,fontSize:13}}>
        <strong>{v.title}</strong> — {v.status.replaceAll("_"," ")}
        {v.reason&&<p style={{margin:0}}>HOLD: {v.reason}</p>}
     </div>)}
     <p style={{margin:0,fontSize:13}}>
       The original youth polo still has no verified front-only
       U.S. supplier. Everyday cotton shirts are not advertised as
       moisture-wicking DryBlend. Previously held originals stay
       unchanged, and no purchase or manufacturing occurs through
       these owner approval buttons.
     </p>
   </div>
  </div>
  <div style={{borderTop:"1px solid #D8C6D0",paddingTop:14,
    display:"grid",gap:10}}>
   <strong>Next: Verify exact costs for the two youth replacement styles</strong>
   <p style={{margin:0,fontSize:14}}>
    The Sport-Tek Youth Long Sleeve Competitor Tee and Youth Competitor Tee
    use previously identified U.S.-address Fulfill Engine options with
    front-only printing. NOVÉA checks the same fixed blueprints, supplier,
    variant, print size, and live basic U.S. shipping again before creating
    separate hidden cost-only records. Any supplier-added neck print is a HOLD.
   </p>
   <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
    <button type="button" disabled={costBusy||loading}
      onClick={()=>void verifyYouthCosts()}
      style={{padding:"11px 16px",background:"#BFD3E3",
        border:"1px solid #B4C8D8",borderRadius:9,
        cursor:costBusy?"wait":"pointer",fontWeight:700}}>
     {costBusy?"Checking two fresh hidden shop costs...":
      "Verify 2 Youth Replacement Costs — No Purchase"}
    </button>
    {costResults.length>0&&<button type="button" disabled={costBusy}
      onClick={copyCostResults}
      style={{padding:"11px 16px",background:"#FFFFFF",
        border:"1px solid #B4C8D8",borderRadius:9,fontWeight:700}}>
     {costCopied?"Copied!":"Copy Complete Youth Cost Results"}
    </button>}
   </div>
   {costMessage&&<p role="status" style={{margin:0,fontWeight:700}}>
     {costMessage}
   </p>}
   {costResults.map(x=><article key={x.slot}
     style={{padding:12,background:"#FFFFFF",border:"1px solid #E5DCE1",
       borderRadius:9,fontSize:13}}>
    <strong>{x.replacementTitle} — {x.status.replaceAll("_"," ")}</strong>
    <div>Exact manufacturing: {x.exactManufacturingCostCents==null?
      "not verified":usd(x.exactManufacturingCostCents)}</div>
    <div>Included U.S. basic shipping: {x.usShippingCents==null?
      "not verified":usd(x.usShippingCents)}</div>
    <div>Private retail proposal (NOT APPROVED): {x.proposedRetailCents==null?
      "not verified":usd(x.proposedRetailCents)}</div>
    <div>Modeled contribution: {x.modeledContributionCents==null?
      "not verified":usd(x.modeledContributionCents)}</div>
    {(x.error||x.diagnostic)&&<div>HOLD reason: {x.error??x.diagnostic}</div>}
   </article>)}
  </div>
  <div style={{borderTop:"1px solid #D8C6D0",paddingTop:12,
    display:"grid",gap:10}}>
   <strong>Owner price approval — private seller drafts only</strong>
   <p style={{margin:0,fontSize:14}}>
    Exact front-only costs were previously independently verified for the
    Sport-Tek youth replacements. The proposed delivered prices are
    <strong> $29.99</strong> for Youth Long Sleeve Competitor Tee and
    <strong> $27.99</strong> for Youth Competitor Tee. These are different
    garments, not the original shirt designs. This action checks current
    manufacturing costs, front printing and shipping again; only approved
    matches are saved as <strong>non-selling draft</strong> listings.
    If a long-sleeve listing already exists at a different price or status,
    it is preserved and the Sport-Tek front-print replacement is staged
    under a distinct name—no existing prices or active products are changed.
   </p>
   <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
    <button type="button" disabled={approving||loading||costBusy}
      onClick={()=>void resolveLongSleeveOnly()}
      style={{padding:"11px 16px",background:"#BFD3E3",
        border:"1px solid #B4C8D8",borderRadius:9,
        cursor:approving?"wait":"pointer",fontWeight:700}}>
     {approving?"Verifying private supplier draft...":
       "Resolve Long-Sleeve Draft Conflict — No Purchase"}
    </button>
    <button type="button" disabled={approving||loading||costBusy}
      onClick={()=>void approveTwoYouthDrafts()}
      style={{padding:"11px 16px",background:"#BFD3E3",
        border:"1px solid #B4C8D8",borderRadius:9,
        cursor:approving?"wait":"pointer",fontWeight:700}}>
     {approving?"Rechecking supplier and drafting...":
       "Approve 2 Youth Prices as Hidden Drafts — No Purchase"}
    </button>
    {draftResults.length>0&&<button type="button" disabled={approving}
      onClick={copyDraftResults}
      style={{padding:"11px 16px",background:"#FFFFFF",
        border:"1px solid #B4C8D8",borderRadius:9,fontWeight:700}}>
      {draftCopied?"Copied!":"Copy Draft Registration Results"}
    </button>}
   </div>
   {draftMessage&&<p role="status" style={{margin:0,fontWeight:700}}>
    {draftMessage}
   </p>}
   {draftResults.map(x=><article key={x.slot}
     style={{padding:12,background:"#FFFFFF",border:"1px solid #E5DCE1",
       borderRadius:9,fontSize:13}}>
    <strong>{x.title}</strong> — {x.status.replaceAll("_"," ")}
    {x.sellerTitle&&x.sellerTitle!==x.title&&
     <p style={{margin:"5px 0 0"}}>
      New separate non-selling draft: <strong>{x.sellerTitle}</strong>
     </p>}
    {x.existingListingPreserved&&<p style={{margin:"5px 0 0"}}>
      Existing listing preserved unchanged: {x.existingListingPreserved.title}
      {" "}({x.existingListingPreserved.status},
      {" $"}{Number(x.existingListingPreserved.price).toFixed(2)}).
     </p>}
    {x.reason&&<p style={{margin:"5px 0 0"}}>HOLD: {x.reason}</p>}
   </article>)}
  </div>
  <div style={{borderTop:"1px solid #D8C6D0",paddingTop:14,
    display:"grid",gap:10}}>
   <strong>Find an affordable U.S. Youth Polo — chest print only</strong>
   <p style={{margin:0,fontSize:14}}>
     Printify lists Gildan DryBlend 8800B through a U.S.-based
     supplier at a low public starting cost, but that is not
     NOVÉA's exact manufacture price. The shirt's approved
     placement is <strong>left chest</strong>, NOT full-front artwork.
     The supplier may also offer an optional neck label; NOVÉA will
     require no artwork there and no printing anywhere except left
     chest. This action checks the fixed SwiftPOD U.S. supplier,
     print dimensions, exact shipping and hidden manufacturing cost.
     It cannot activate customer checkout.
   </p>
   <button type="button" disabled={poloBusy||loading||costBusy}
     onClick={()=>void verifyLeftChestPolo()}
     style={{padding:"11px 16px",background:"#F3E5D6",
       border:"1px solid #D8C6AC",borderRadius:9,
       fontWeight:700,justifySelf:"start"}}>
     {poloBusy?"Verifying exact supplier cost and chest print...":
       "Check U.S. Youth Polo Exact Cost — No Purchase"}
   </button>
   {poloMessage&&<p role="status" style={{margin:0,fontWeight:700}}>
     {poloMessage}
   </p>}
   {poloResult&&<div style={{background:"white",padding:12,
     border:"1px solid #E5DCE1",borderRadius:9,fontSize:13,
     display:"grid",gap:5}}>
     <strong>{poloResult.replacementTitle} — {poloResult.status}</strong>
     <div>Exact manufacturing: {poloResult.exactManufacturingCostCents==null?
       "HOLD":usd(poloResult.exactManufacturingCostCents)}</div>
     <div>U.S. shipping: {poloResult.usShippingCents==null?
       "HOLD":usd(poloResult.usShippingCents)}</div>
     <div>Proposed retail including shipping (not approved):
       {" "}{poloResult.proposedRetailCents==null?
         "HOLD":usd(poloResult.proposedRetailCents)}</div>
     <div>Modeled contribution: {poloResult.modeledContributionCents==null?
       "Not verified":usd(poloResult.modeledContributionCents)}</div>
     {poloResult.diagnostic&&<div>{poloResult.diagnostic}</div>}
     {poloResult.error&&<div>HOLD: {poloResult.error}</div>}
     <button type="button" onClick={()=>{
        void navigator.clipboard.writeText([
          "NOVÉA — U.S. YOUTH POLO CHEST-ONLY SUPPLIER CHECK",
          poloMessage,
          poloResult.replacementTitle+" | "+poloResult.status,
          "Exact manufacturing: "+(poloResult.exactManufacturingCostCents==null?
            "HOLD":usd(poloResult.exactManufacturingCostCents)),
          "Basic US shipping: "+(poloResult.usShippingCents==null?
            "HOLD":usd(poloResult.usShippingCents)),
          "Private retail proposal: "+(poloResult.proposedRetailCents==null?
            "HOLD":usd(poloResult.proposedRetailCents)),
          "Modeled contribution: "+(poloResult.modeledContributionCents==null?
            "HOLD":usd(poloResult.modeledContributionCents)),
          poloResult.error??poloResult.diagnostic??"",
          "One LEFT-CHEST print only; neck stays blank. No purchases or production."
        ].join("\n"));
      }}
      style={{padding:"9px 12px",background:"white",
        border:"1px solid #D8C6AC",borderRadius:8,
        justifySelf:"start",fontWeight:700}}>
       Copy Polo Exact Cost Result
     </button>
   </div>}
  </div>
  <div style={{borderTop:"1px solid #D8C6D0",paddingTop:14,
    display:"grid",gap:10}}>
    <strong>Finish Youth Long Sleeve — Sport-Tek Black / Small</strong>
    <p style={{margin:0,fontSize:14}}>
      <strong>$29.99 delivered</strong> — owner-approved
      U.S.-supplier front-only Sport-Tek YST350LS, fixed Printify
      variant 87633. The separate existing Atomic Blue / Small
      listing at $30.99 is preserved. This activates only the previously
      approved private Black / Small draft after a current exact
      $18.18 manufacturing, $4.49 shipping and print-placement review.
    </p>
    <button type="button" onClick={()=>void activateLongSleeve()}
      disabled={longSleeveBusy||loading||approving||costBusy}
      style={{padding:"11px 16px",background:"#DDEBDD",
        border:"1px solid #A6C5AF",borderRadius:9,fontWeight:700,
        justifySelf:"start",cursor:longSleeveBusy?"wait":"pointer"}}>
      {longSleeveBusy?"Rechecking exact supplier cost and listing...":
        "Activate Black / Small Long Sleeve for Sale — No Purchase"}
    </button>
    {longSleeveMessage&&<p role="status"
      style={{margin:0,fontWeight:700}}>{longSleeveMessage}</p>}
    {longSleeveResult&&<p style={{margin:0,fontSize:13}}>
      {longSleeveResult.title??"Youth Long Sleeve Competitor Tee"}
      {" — "}{longSleeveResult.status??"HOLD"}
      {longSleeveResult.reason?" · "+longSleeveResult.reason:""}
    </p>}
  </div>
  <div style={{borderTop:"1px solid #D8C6D0",
    paddingTop:14,display:"grid",gap:10}}>
    <strong>Release the verified front-only Youth Competitor Tee</strong>
    <p style={{margin:0,fontSize:14}}>
      One Sport-Tek YST350 Black / Small shirt, <strong>$27.99
      including basic U.S. shipping</strong>. The original Gildan
      Youth DryBlend T-Shirt remains on HOLD. This action performs
      a fresh, exact-cost, fixed-U.S.-supplier and front-only print
      verification and activates only the existing owner-approved
      draft. It does not create an order, payment or manufacturing.
    </p>
    <button type="button"
      disabled={releaseBusy||approving||costBusy||loading}
      onClick={()=>void releaseYouthCompetitor()}
      style={{padding:"11px 16px",background:"#DDEBDD",
        border:"1px solid #A6C5AF",borderRadius:9,
        cursor:releaseBusy?"wait":"pointer",fontWeight:700,
        justifySelf:"start"}}>
      {releaseBusy?"Checking exact supplier and activating...":
        "Activate 1 Youth Competitor Tee for Sale — No Purchase"}
    </button>
    {releaseStatus&&<p role="status" style={{margin:0,fontWeight:700}}>
      {releaseStatus}
    </p>}
    {releaseResult&&<p style={{margin:0,fontSize:13}}>
      {releaseResult.title??"Youth Competitor Tee"} —
      {" "}{releaseResult.status??"HOLD"}
      {releaseResult.reason?" · "+releaseResult.reason:""}
    </p>}
    <p style={{margin:0,fontSize:13}}>
      The long-sleeve replacement has its own exact-price owner
      activation control above; its original seller entry is preserved.
      For the youth polo, Printify currently lists a U.S. supplier
      with a small left-chest area and an optional neck-label area.
      The unprinted neck position must stay blank; no youth polo
      checkout is approved until exact shop cost and fulfillment pass.
      The two previously verified three-quarter-sleeve raglans have
      already been registered ACTIVE separately.
    </p>
  </div>
  <p style={{margin:0,fontSize:13}}>
   Supplier research creates no customer payment, manufacturing, Printify
   order or changes to the original held supplier records.
  </p>
 </section>;
}
