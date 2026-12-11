"use client";

import {useState} from "react";
import Link from "next/link";
import {supabase} from "../../../lib/supabase";
import OptionCoverageReview from "./OptionCoverageReview";

type ActivationRow={title:string;status:string;reason?:string;variantId?:number;
 firstVariant?:number;allVariants?:number};
type ServerResult={
 success?:boolean;error?:string;results?:ActivationRow[];
 processed?:number;activeStyles?:number;approvedVariants?:number;
 additionalStyles?:number;additionalVariants?:number;
 activatedStyles?:number;eligibleVariants?:number;
 activatedVariants?:number;registeredStyles?:number;
 registered?:number;alreadyActive?:number;
 status?:string;variantId?:number;retailCents?:number;exactVariants?:number[];
};
type Batch={
 group:string;path:string;body:Record<string,unknown>;
 expectedRows?:number;expectedSuccess?:string;
 verifiedVariants?:number[];retailCents?:number;
};
function safeBatches():Batch[]{
 const list:Batch[]=[
  {group:"Existing 20 price-approved merchandise styles",
   path:"/api/admin/activate-approved-merch",
   body:{confirmed:true,expectedStyles:20},expectedSuccess:"core"},
  {group:"11 previously price-approved merchandise styles",
   path:"/api/admin/publish-additional-merch",
   body:{confirmed:true,expectedStyles:11,expectedVariants:430},
   expectedSuccess:"additional"},
  {group:"14 approved specialty gifts and ornaments",
   path:"/api/admin/activate-specialty-merch",
   body:{confirmed:true,expectedStyles:14,expectedVariants:67,
     sameArtworkBothSides:true,engravingMonochromeAcknowledged:true},
   expectedSuccess:"specialty"},
  {group:"Two-sided ceramic ornament — four shapes",
   path:"/api/admin/activate-two-sided-ceramic",
   body:{confirmed:true,priceCents:2199,
     variants:[111546,111547,111548,111549],
     sameArtworkBothSides:true,noSupplierOrder:true},
   expectedSuccess:"ceramic"}
 ];
 for(let offset=0;offset<11;offset+=2)
  list.push({
   group:"11 supplier-priced expansion styles",
   path:"/api/admin/activate-expansion-products",
   body:{confirmed:"activate_exact_verified_us_styles",
     expectedStyles:11,offset},
   expectedRows:Math.min(2,11-offset)
  });
 for(let offset=0;offset<11;offset+=2)
  list.push({
   group:"11 further supplier-verified product styles",
   path:"/api/admin/activate-next-screen-11",
   body:{confirmed:"activate_next_verified_us_provider_styles",
     expectedStyles:11,offset},
   expectedRows:Math.min(2,11-offset)
  });
 for(let offset=0;offset<6;offset+=2)
  list.push({
   group:"Six priced gifts and phone accessories",
   path:"/api/admin/activate-final-six",
   body:{confirmed:"activate_final_six_fixed_provider_styles",
     expectedStyles:6,offset},
   expectedRows:2
  });
 for(let offset=0;offset<12;offset+=2)
  list.push({
   group:"12 verified phone-case styles",
   path:"/api/admin/activate-phone-cases",
   body:{confirmed:"activate_verified_phone_case_styles",
     expectedStyles:12,offset},
   expectedRows:2
  });
 for(let offset=0;offset<11;offset+=2)
  list.push({
   group:"11 previously reviewed Baby & Kids styles",
   path:"/api/admin/activate-baby-kids",
   body:{confirmed:"activate_11_reviewed_baby_kids_us_supplier_skus",
     expectedStyles:11,offset},
   expectedRows:Math.min(2,11-offset)
  });
 // These exact approved SKUs were not included in the general activation.
 // All actions require signed-in owner auth and fresh U.S. supplier checks.
 const candles=[
  ["Scented Soy Candle",80301,3199],
  ["Amber Jar Candle",105841,2599],
  ["Black Lid Soy Candle",120593,2699],
  ["Coconut Apricot Candle",107587,2499],
  ["White Lid Soy Candle",74407,2999],
  ["Frosted Glass Candle",114648,4099],
  ["Large Soy Candle",76262,3899],
  ["Tin Candle",103124,2399],
  ["Glass Jar Candle",119914,3599],
  ["Soy Wax Jar Candle",147774,2799],
  ["Full-Glass Scented Candle",73689,4699]
 ] as const;
 for(const [title,variantId,retailCents] of candles){
  list.push({group:"Candles · "+title,path:"/api/admin/activate-candles",
    body:{confirmed:"owner_activate_exact_shipped_candle",variantId,retailCents},
    expectedSuccess:"candle",verifiedVariants:[variantId],retailCents});
 }
 list.push({group:"Three approved paper goods",
   path:"/api/admin/activate-paper-goods",
   body:{confirmed:"owner_activate_three_exact_shipped_paper_goods",
     prices:{journal:2599,notebook:2399,poster:2299}},
   expectedSuccess:"paper",verifiedVariants:[65223,34240,95727]});
 const garments=[
  ["Kids Heavy Cotton™ Tee",38526,2499],
  ["Youth Easy Cotton Tee",179114,2399],
  ["Unisex CVC Three-Quarter Sleeve Tee",261570,3099],
  ["Unisex Tri-Blend 3\\4 Raglan Tee",38037,3499]
 ] as const;
 for(const [title,variantId,priceCents] of garments){
  list.push({group:"Approved garment · "+title,
    path:"/api/admin/activate-budget-garment",
    body:{confirmed:"approve_exact_budget_garment_for_live_sale",
      variantId,title,priceCents},expectedSuccess:"budget",
    verifiedVariants:[variantId],retailCents:priceCents});
 }
 list.push({group:"Youth Competitor Tee · front-only",
   path:"/api/admin/activate-youth-competitor",
   body:{confirmed:"release_one_sport_tek_youth_competitor_front_only",
     variantId:87747,priceCents:2799},
   expectedSuccess:"youth",verifiedVariants:[87747],retailCents:2799});
 list.push({group:"Youth Long Sleeve Competitor Tee · front-only",
   path:"/api/admin/activate-long-sleeve-replacement",
   body:{confirmed:"release_distinct_sport_tek_youth_long_sleeve_black_small",
     variantId:87633,priceCents:2999},
   expectedSuccess:"long-sleeve",verifiedVariants:[87633],retailCents:2999});
 return list;
}
const approvedStatus=new Set(["activated","already_active"]);
const heldStyles=[
 "Youth Jersey Long Sleeve Tee",
 "Youth DryBlend T-Shirt","Unisex Three-Quarter Sleeve Raglan Shirt"
];
export default function ActivateReadyPage(){
 const [busy,setBusy]=useState(false);
 const [lines,setLines]=useState<string[]>([]);
 const [progress,setProgress]=useState("");
 const [completed,setCompleted]=useState(false);
 async function activate(){
   if(busy)return;
   if(!window.confirm(
     "Register or activate only existing NOVÉA products with owner-approved "+
     "prices and valid supplier checks? The four neck-print HOLD styles "+
     "are EXCLUDED. Verified styles may accept real customer payments. "+
     "Printify manufacturing remains manual. This action itself "+
     "creates NO customer charge, Printify order, or supplier production. "+
     "Continue?"
   ))return;
   setBusy(true);setCompleted(false);
   const log:string[]=[
     "NOVÉA — VERIFIED PRODUCT ACTIVATION",
     "Unverified original neck-print garments remain ON HOLD.",
     "No customer payments, Printify orders or manufacturing are initiated.",""
   ];
   const add=(s:string)=>{
     log.push(s);
     setLines([...log]);
   };
   let active=0,held=0,failed=0,processed=0;
   try{
     const {data:{session}}=await supabase.auth.getSession();
     if(!session?.access_token)throw Error("Sign in as the NOVÉA owner first.");
     const token=session.access_token;
     const authorization={Authorization:"Bearer "+token};
     const readiness=await fetch("/api/admin/merch-production-readiness",{
       headers:authorization,cache:"no-store"
     });
     const preflight=readiness.ok?await readiness.json():null;
     if(!preflight?.readOnly||!Array.isArray(preflight.checks))
       throw Error(preflight?.error??"Cannot verify current live checkout settings.");
     const hardNames=[
       "Merchandise release switch","Live order setting",
       "Fulfillment setting","Live Stripe credentials",
       "Stripe webhook signing","Printify API configuration",
       "Artwork storage"
     ];
     const blocked=(preflight.checks as Array<{
       name:string;ready:boolean;details:string
     }>).filter(x=>hardNames.includes(x.name)&&x.ready!==true);
     if(blocked.length){
       for(const item of blocked)add("BLOCKED — "+item.name+": "+item.details);
       throw Error("Live checkout prerequisites are missing; no store activation attempted.");
     }
     add("Live checkout prerequisites: PASS. Activating exact approved styles.");
     const batches=safeBatches();
     for(let index=0;index<batches.length;index++){
       const task=batches[index];
       setProgress("Checking supplier-approved products: "+
         (index+1)+"/"+batches.length+" batches — "+task.group);
       try{
         const controller=new AbortController();
         // Server routes independently enforce strict owner auth and
         // current supplier, price, shipping and private-record checks.
         const response=await fetch(task.path,{
           method:"POST",cache:"no-store",signal:controller.signal,
           headers:{...authorization,"Content-Type":"application/json"},
           body:JSON.stringify(task.body)
         });
         const result=await response.json() as ServerResult;
         if(!response.ok)throw Error(result.error??
           "Store refused this activation; it remains on HOLD.");
         if(task.expectedRows!==undefined){
           if(!Array.isArray(result.results)||
             result.results.length!==task.expectedRows||
             result.processed!==undefined&&
               result.processed!==result.results.length)
             throw Error("Incomplete supplier activation response; reconcile affected group.");
           for(const row of result.results){
             // This is a defensive exclusion: the four unresolved garments
             // must NEVER be treated as activated by this workflow.
             if(heldStyles.includes(row.title)){
               held++;
               add("HOLD — "+row.title+" (explicit exclusion)");
             }else if(approvedStatus.has(row.status)){
               active++;add("ACTIVE — "+row.title);
             }else{
               held++;add("HOLD — "+row.title+
                 (row.reason?" — "+row.reason:""));
             }
             processed++;
           }
         }else{
           const exactRelease=["candle","paper","budget","youth","long-sleeve"]
             .includes(task.expectedSuccess??"");
           const exactStatuses=[
             "ACTIVE_CHECKOUT_GATED_BY_LIVE_SUPPLIER_CHECK",
             "ALREADY_ACTIVE_LIVE_SUPPLIER_VERIFIED",
             "ACTIVATED_LIVE_CHECKOUT_GATED",
             "ALREADY_ACTIVE_SUPPLIER_VERIFIED",
             "ACTIVATED_EXACT_FRONT_ONLY_REPLACEMENT",
             "ALREADY_ACTIVE_LONG_SLEEVE_VERIFIED",
             "ACTIVATED_EXACT_LONG_SLEEVE_FRONT_ONLY"
           ];
           const valid=exactRelease?
             exactStatuses.includes(result.status??"")&&
             (task.verifiedVariants?.length===1?
               result.variantId===task.verifiedVariants[0]&&
               (task.retailCents===undefined||result.retailCents===task.retailCents):
               task.expectedSuccess==="paper"&&result.exactVariants?.length===3&&
               task.verifiedVariants?.every(id=>result.exactVariants?.includes(id))):
             result.success===true&&(
               task.expectedSuccess==="core"
                 ?result.activeStyles===20&&result.approvedVariants===50:
               task.expectedSuccess==="additional"
                 ?result.additionalStyles===11&&result.additionalVariants===430:
               task.expectedSuccess==="specialty"
                 ?result.activatedStyles===14&&result.eligibleVariants===67:
               task.expectedSuccess==="ceramic"
                 ?result.activatedVariants===4&&result.registeredStyles===1:
               false
             );
           if(!valid)throw Error(
             "Incomplete publication result; no approval assumed.");
           if(task.verifiedVariants?.length){
             // ACTIVE registration is only the first gate: every displayed
             // checkout-ready result must pass live seller and supplier checks.
             const checks=await Promise.all(task.verifiedVariants.map(async id=>{
               try{
                 const response=await fetch("/api/merch-availability?variantId="+id,
                   {cache:"no-store"});
                 const data=response.ok?await response.json():null;
                 return {id,ok:data?.available===true&&data.variantId===id&&
                   data.includedBasicUSShipping===true&&
                   Number.isSafeInteger(data.itemPriceCents)&&data.itemPriceCents>0&&
                   (task.retailCents===undefined||data.itemPriceCents===task.retailCents)};
               }catch{return {id,ok:false};}
             }));
             for(const check of checks){
               processed++;
               if(check.ok){active++;add("CHECKOUT READY — "+task.group+" / SKU "+check.id);}
               else{held++;add("HOLD — "+task.group+" / SKU "+check.id+
                 ": exact live checkout verification did not pass.");}
             }
           }else{
             const count=task.expectedSuccess==="core"?20:
               task.expectedSuccess==="additional"?11:
               task.expectedSuccess==="specialty"?14:1;
             active+=count;processed+=count;
             add("ACTIVE / REGISTERED — "+task.group+" ("+count+
               " approved styles; checkout rechecks every SKU)");
           }
id=exactRelease?
             exactStatuses.includes(result.status??"")&&
             (task.verifiedVariants?.length===1?
               result.variantId===task.verifiedVariants[0]&&
               (task.retailCents===undefined||result.retailCents===task.retailCents):
               task.expectedSuccess==="paper"&&result.exactVariants?.length===3&&
               task.verifiedVariants?.every(id=>result.exactVariants?.includes(id))):
             result.success===true&&(
               task.expectedSuccess==="core"
                 ?result.activeStyles===20&&result.approvedVariants===50:
               task.expectedSuccess==="additional"
                 ?result.additionalStyles===11&&result.additionalVariants===430:
               task.expectedSuccess==="specialty"
                 ?result.activatedStyles===14&&result.eligibleVariants===67:
               task.expectedSuccess==="ceramic"
                 ?result.activatedVariants===4&&result.registeredStyles===1:
               false
             );
           if(!valid)throw Error(
             "Incomplete publication result; no approval assumed.");
           const count=task.expectedSuccess==="core"?20:
             task.expectedSuccess==="additional"?11:
             task.expectedSuccess==="specialty"?14:1;
           active+=count;processed+=count;
           add("ACTIVE / REGISTERED — "+task.group+" ("+count+
             " approved styles; checkout rechecks every SKU)");
         }
       }catch(error){
         failed++;
         add("NEEDS REVIEW — "+task.group+" / batch "+
           (typeof task.body.offset==="number"?
             String(task.body.offset+1):"full")+
           ": "+(error instanceof Error?error.message:
             "Supplier registration unavailable"));
         // An authorization failure cannot be fixed by more retries.
         const reason=error instanceof Error?error.message:"";
         if(/sign in|owner authorization|verified owner|access denied/i.test(reason)){
           add("STOP: owner credentials must be refreshed.");
           break;
         }
       }
       if(index%2===1||index===batches.length-1){
         setProgress("Reviewed "+(index+1)+"/"+batches.length+
           " activation batches.");
       }
     }
     add("");
     add("Store registration result: "+active+
       " approved styles ACTIVE or already ACTIVE.");
     add("Supplier or record HOLD: "+held+
       " styles. Batches needing separate review: "+failed+".");
     add("Unverified original neck-print styles were not activated.");
     add("A product's exact SKU must STILL pass live price, shipping, "+
       "factory-area, store registration and fulfillment checks before payment.");
     add("No customer charges or Printify production orders created.");
     setProgress("Activation review finished. Check the detailed ACTIVE/HOLD report.");
   }catch(error){
     add("STOPPED — "+(error instanceof Error?error.message:
       "Owner activation unavailable."));
     setProgress("No unverified product was force-activated.");
   }finally{
     setBusy(false);setCompleted(true);
   }
 }
 function copyReport(){
   void navigator.clipboard.writeText(lines.join("\n"));
 }
 return <main style={{maxWidth:960,margin:"0 auto",padding:"28px 18px 60px",
   color:"#493b44",fontFamily:"Arial,sans-serif"}}>
   <Link href="/admin" style={{color:"#652c46",fontWeight:700}}>
     Back to NOVÉA Admin
   </Link>
   <h1 style={{fontFamily:"Georgia,serif",fontSize:32,
     margin:"22px 0 12px"}}>Activate Approved Products</h1>
   <p style={{fontSize:16,lineHeight:1.65,maxWidth:760}}>
     Focus on products NOVÉA already researched and priced, instead of
     spending more time on the four problem clothing styles. This one
     owner-only operation uses the existing approved supplier and retail
     checks for gifts, ornaments, coasters, totes, stickers, puzzles,
     accessories, phone cases, approved candles, paper goods, and verified Baby &amp; Kids options.
   </p>
   <p style={{lineHeight:1.6}}>
     Unverified neck-print garments are excluded from activation.
     No prices are invented. Real customer checkout is possible only
     for product options passing their own current supplier checks;
     subsequent manufacturing requires a separate manual approval.
   </p>
   <button type="button" disabled={busy} onClick={()=>void activate()}
     style={{padding:"15px 20px",borderRadius:10,border:0,
       fontWeight:700,fontSize:16,color:"#382d37",
       background:"#BFD3E3",cursor:busy?"wait":"pointer"}}>
     {busy?"Verifying and activating approved products...":
       "Activate All Approved Products — No Purchase"}
   </button>
   <p role="status" style={{minHeight:24,marginTop:18,fontWeight:700}}>
     {progress}
   </p>
   {lines.length>0&&<section style={{marginTop:18,
     padding:16,background:"#f9f6f0",border:"1px solid #DDD5CC",
     borderRadius:10}}>
     <h2 style={{fontSize:19,margin:"0 0 12px"}}>
       {completed?"Activation report":"Current results"}
     </h2>
     <button type="button" onClick={copyReport}
       style={{padding:"9px 15px",border:"1px solid #B4A3AE",
         borderRadius:7,background:"white",cursor:"pointer"}}>
       Copy Results
     </button>
     <pre style={{whiteSpace:"pre-wrap",wordBreak:"break-word",
       fontFamily:"inherit",lineHeight:1.55,fontSize:13}}>
       {lines.join("\n")}
     </pre>
   </section>}
   <OptionCoverageReview/>
   <p style={{fontSize:13,color:"#66565D",marginTop:22}}>
     Owner sign-in is required. Already-active records are safely reused;
     duplicate products, changed prices, unverifiable U.S. shipping,
     and supplier errors remain on HOLD. No Stripe sessions, customer
     payments, or Printify orders are created by this operation.
   </p>
 </main>;
}
