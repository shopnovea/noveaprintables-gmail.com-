"use client";
import {useRef,useState} from "react";
import {supabase} from "../../../lib/supabase";
import {PENDING_MERCH_PRICE_REVIEW} from "../../../lib/pending-merch-price-review";
import FrontOnlyCostRecovery from "./FrontOnlyCostRecovery";
import ReplacementGarmentResearch from "./ReplacementGarmentResearch";

type Audit={
 status:string;error?:string;providersReviewed?:Array<{
  providerId?:number;status:string;options?:Array<{variantId:number}>;
 }>;
};
type CostResponse={
 status:string;error?:string;createdPrivateCostTemplate?:boolean;
 variants?:Array<{variantId:number;option:string;exactManufacturingCostCents:number|null;
   proposedRetailCents:number|null;modeledContributionCents:number|null;
   observedCostNotApprovedCents?:number|null;diagnostic?:string;
   status:string}>;
};
const priority=[5,6];
const money=(value:number|null|undefined)=>value===null||value===undefined?
 "Not verified":"$"+(value/100).toFixed(2);
export default function PreparePrivateApparelCosts(){
 const [working,setWorking]=useState(false);
 const [status,setStatus]=useState("");
 const [results,setResults]=useState<Array<{title:string;summary:string;
  variants?:CostResponse["variants"]}>>([]);
 const [diagnosing,setDiagnosing]=useState(false);
 const [repairing,setRepairing]=useState(false);
 const [correctionCopied,setCorrectionCopied]=useState(false);
 const correctionReportRef=useRef<HTMLDivElement>(null);
 const [repairResults,setRepairResults]=useState<Array<{
   title:string;status:string;note:string
 }>>([]);
 const [diagnostics,setDiagnostics]=useState<Array<{
   index:number;providerId:number|null;
   title:string;status:string;options:Array<{
     option:string;variantId:number;exactShopManufacturingCostCents:number|null;
     observedCostNotApprovedCents?:number|null;reason:string;
   }>;
 }>>([]);
 /** Recheck ONLY existing supplier/shop records. This is read-only:
  * no image uploads, no Printify writes, no production.
  */
 async function diagnoseFour(){
   if(working||diagnosing||repairing)return;
   setCorrectionCopied(false);
   setDiagnosing(true);setDiagnostics([]);
   try{
     const {data:{session}}=await supabase.auth.getSession();
     if(!session?.access_token)throw Error("Sign into the NOVÉA owner account.");
     const indexes=[0,2,3,4];
     const reports:typeof diagnostics=[];
     for(let j=0;j<indexes.length;j++){
       const index=indexes[j],item=PENDING_MERCH_PRICE_REVIEW[index];
       setStatus("Diagnosing "+(j+1)+"/4: "+item.title);
       try{
         const response=await fetch(
           "/api/admin/pending-merch-price-review?index="+index,{
           headers:{Authorization:"Bearer "+session.access_token},
           cache:"no-store"
         });
         const report=await response.json() as {
           status:string;error?:string;providersReviewed?:Array<{
             status:string;providerId?:number;options?:Array<{
               option:string;variantId:number;
               exactShopManufacturingCostCents:number|null;
               observedCostNotApprovedCents?:number|null;reason:string
             }>;
           }>
         };
         if(!response.ok)throw Error(report.error??"Private review unavailable.");
         const provider=(report.providersReviewed??[]).find(p=>p.options?.length);
         reports.push({index,providerId:provider?.providerId??null,
           title:item.title,status:report.status,
           options:(provider?.options??[])});
       }catch(error){
         reports.push({index,providerId:null,title:item.title,
           status:"HOLD_AUDIT_UNAVAILABLE",
           options:[{variantId:0,option:"No supplier diagnosis",
             exactShopManufacturingCostCents:null,
             reason:error instanceof Error?error.message:"Supplier unavailable."}]});
       }
       setDiagnostics([...reports]);
     }
     const verified=reports.reduce((count,row)=>count+
       row.options.filter(o=>typeof o.exactShopManufacturingCostCents==="number")
         .length,0);
     const neckHeld=reports.filter(row=>
       row.options.some(o=>o.reason.includes("neck/dtf"))).length;
     setStatus("Read-only supplier check completed. "+verified+
       "/16 manufacturing costs verified; "+neckHeld+
       "/4 styles still report extra neck artwork. "+
       "No supplier records changed.");
     correctionReportRef.current?.scrollIntoView({behavior:"smooth",block:"start"});
   }catch(error){
     setStatus(error instanceof Error?error.message:"Owner sign-in unavailable.");
   }finally{setDiagnosing(false);}
 }
 /** Always available to the owner. This action STARTS WITH READ-ONLY
  * supplier diagnosis, then asks for explicit approval of any internal repair.
  * It never relies on temporary UI state from a previous page load.
  */
 async function repairPrivateNecks(){
   if(working||diagnosing||repairing)return;
   setRepairing(true);setRepairResults([]);setCorrectionCopied(false);
   setDiagnostics([]);
   try{
     const {data:{session}}=await supabase.auth.getSession();
     if(!session?.access_token)throw Error("Sign in as NOVÉA owner first.");
     const token=session.access_token;
     const affected=[0,2,3,4];
     const reports:typeof diagnostics=[];
     const inaccessible:string[]=[];
     for(let i=0;i<affected.length;i++){
       const index=affected[i],item=PENDING_MERCH_PRICE_REVIEW[index];
       setStatus("Rechecking private neck print "+(i+1)+"/"+affected.length+
         ": "+item.title);
       try{
         const response=await fetch(
           "/api/admin/pending-merch-price-review?index="+index,{
             headers:{Authorization:"Bearer "+token},
             cache:"no-store"
           });
         const report=await response.json() as {
           status:string;error?:string;providersReviewed?:Array<{
             status:string;providerId?:number;options?:Array<{
               option:string;variantId:number;
               exactShopManufacturingCostCents:number|null;
               observedCostNotApprovedCents?:number|null;reason:string
             }>
           }>
         };
         if(!response.ok)throw Error(report.error??"Supplier check unavailable.");
         const provider=(report.providersReviewed??[]).find(p=>
           Number.isSafeInteger(p.providerId)&&
           (p.options??[]).some(o=>o.reason.includes("neck/dtf")));
         const fallback=(report.providersReviewed??[]).find(p=>p.options?.length);
         const chosen=provider??fallback;
         reports.push({
           index,title:item.title,status:report.status,
           providerId:chosen?.providerId??null,options:chosen?.options??[]
         });
       }catch(error){
         const message=error instanceof Error?error.message:"Supplier check failed.";
         inaccessible.push(item.title+": "+message);
         reports.push({
           index,title:item.title,status:"HOLD_AUDIT_UNAVAILABLE",
           providerId:null,
           options:[{variantId:0,option:"Supplier review unavailable",
             exactShopManufacturingCostCents:null,reason:message}]
         });
       }
       setDiagnostics([...reports]);
     }
     // If any supplier cannot be audited, avoid partial edits until the
     // owner can see a complete, current picture of the intended records.
     if(inaccessible.length){
       setStatus("No records changed. Supplier recheck was incomplete: "+
         inaccessible.join(" | "));
       return;
     }
     const candidates=reports.filter(row=>row.providerId!==null&&
       row.options.some(o=>o.reason.includes("neck/dtf")));
     if(!candidates.length){
       setStatus("Current checks found no extra printed neck artwork in the "+
         "four reviewed styles. Nothing was changed.");
       return;
     }
     const confirmed=window.confirm(
       "NOVÉA found extra neck artwork in "+candidates.length+
       " UNPUBLISHED DO NOT PRINT supplier-cost record(s):\n\n"+
       candidates.map(row=>"• "+row.title).join("\n")+
       "\n\nRemove ONLY extra neck artwork from those internal records? "+
       "No public listing, customer order, payment, or manufacturing is created. "+
       "The supplier must confirm the resulting exact front-only cost."
     );
     if(!confirmed){
       setStatus("Neck correction cancelled. Nothing was changed.");
       return;
     }
     const updates:typeof repairResults=[];
     for(let i=0;i<candidates.length;i++){
       const row=candidates[i];
       setStatus("Correcting private neck print "+(i+1)+"/"+
         candidates.length+": "+row.title);
       try{
         const response=await fetch("/api/admin/pending-merch-price-review",{
           method:"POST",cache:"no-store",
           headers:{Authorization:"Bearer "+token,
             "Content-Type":"application/json"},
           body:JSON.stringify({
             index:row.index,providerId:row.providerId,
             confirmed:"repair_unpublished_neck_on_private_apparel_cost_record_only"
           })
         });
         const result=await response.json() as CostResponse&{
           neckCorrectionStatus?:string
         };
         if(!response.ok)throw Error(result.error??result.status);
         const priced=(result.variants??[]).filter(v=>
           v.proposedRetailCents!==null).length;
         updates.push({
           title:row.title,status:result.status,
           note:(result.neckCorrectionStatus??"Private cost record inspected.")+
             " "+priced+"/"+(result.variants?.length??0)+
             " exact front-only cost/price options verified."
         });
       }catch(error){
         updates.push({
           title:row.title,status:"HOLD",
           note:error instanceof Error?error.message:
             "Printify supplier correction was not verified."
         });
       }
       setRepairResults([...updates]);
     }
     // The diagnoses above were taken BEFORE the PUT. Never leave those
     // stale neck warnings on screen as though they describe the outcome.
     // Read the supplier again after all owner-confirmed private corrections.
     const refreshed:typeof diagnostics=[];
     const refreshedErrors:string[]=[];
     for(let i=0;i<affected.length;i++){
       const index=affected[i],item=PENDING_MERCH_PRICE_REVIEW[index];
       setStatus("Verifying supplier response after correction "+
         (i+1)+"/"+affected.length+": "+item.title);
       try{
         const response=await fetch(
           "/api/admin/pending-merch-price-review?index="+index,{
             headers:{Authorization:"Bearer "+token},cache:"no-store"
           });
         const report=await response.json() as {
           status:string;error?:string;providersReviewed?:Array<{
             providerId?:number;status:string;options?:Array<{
               option:string;variantId:number;
               exactShopManufacturingCostCents:number|null;
               observedCostNotApprovedCents?:number|null;reason:string
             }>
           }>
         };
         if(!response.ok)throw Error(report.error??"Fresh supplier audit failed.");
         const selected=reports.find(x=>x.index===index);
         const provider=(report.providersReviewed??[]).find(p=>
           p.providerId===selected?.providerId&&p.options?.length)
           ??(report.providersReviewed??[]).find(p=>p.options?.length);
         refreshed.push({
           index,title:item.title,status:report.status,
           providerId:provider?.providerId??null,options:provider?.options??[]
         });
       }catch(error){
         const message=error instanceof Error?error.message:"Supplier lookup failed.";
         refreshedErrors.push(item.title+": "+message);
         refreshed.push({
           index,title:item.title,status:"HOLD_AUDIT_UNAVAILABLE",
           providerId:null,options:[{
             variantId:0,option:"Supplier response unavailable",
             exactShopManufacturingCostCents:null,reason:message
           }]
         });
       }
       setDiagnostics([...refreshed]);
     }
     const verified=refreshed.reduce((count,row)=>count+
       row.options.filter(o=>Number.isSafeInteger(
         o.exactShopManufacturingCostCents)&&
         (o.exactShopManufacturingCostCents??0)>0).length,0);
     const stillNeck=refreshed.filter(row=>
       row.options.some(o=>o.reason.includes("neck/dtf")));
     const correctionHolds=updates.filter(row=>row.status.startsWith("HOLD"));
     const summary=refreshedErrors.length
       ?"The post-correction supplier recheck is incomplete: "+
         refreshedErrors.join(" | ")+"."
       :"Fresh supplier results: "+verified+" of 16 selected size/color "+
         "manufacturing costs verified; "+stillNeck.length+
         " of 4 clothing styles still report extra neck artwork.";
     setStatus(summary+" "+
       correctionHolds.length+" correction request(s) returned HOLD. "+
       "See the correction results above and fresh supplier diagnosis below. "+
       "No checkout, printing, or customer payment was enabled.");
     correctionReportRef.current?.scrollIntoView({
       behavior:"smooth",block:"start"
     });
   }catch(error){
     setStatus("No records changed: "+(error instanceof Error?
       error.message:"Owner authorization unavailable."));
   }finally{setRepairing(false);}
 }
 async function run(){
  if(working)return;
  if(!window.confirm("Create up to TWO PRIVATE unpublished adult-clothing cost-only records? "+
    "They use conspicuous DO NOT PRINT placeholder artwork, and the internal "+
    "$199.99 amount is NOT a customer price. This action creates NO store listing, "+
    "payment, customer checkout, printing, or supplier order. "+
    "The embroidery-only youth hoodie stays on hold."))return;
  setWorking(true);setStatus("");setResults([]);
  const out:Array<{title:string;summary:string;variants?:CostResponse["variants"]}>=[];
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("Sign in as the NOVÉA owner first.");
   const headers={Authorization:"Bearer "+session.access_token};
   for(let j=0;j<priority.length;j++){
    const index=priority[j],item=PENDING_MERCH_PRICE_REVIEW[index];
    setStatus("Checking "+(j+1)+" of "+priority.length+": "+item.title);
    try{
     // Re-read supplier and shipping data immediately before private creation.
     const reviewResp=await fetch("/api/admin/pending-merch-price-review?index="+index,
      {cache:"no-store",headers});
     const audit=await reviewResp.json() as Audit;
     if(!reviewResp.ok)throw Error(audit.error??"Supplier review unavailable.");
     const supplier=(audit.providersReviewed??[]).find(p=>
       p.status==="SUPPLIER_WITH_US_SHIPPING"&&
       Number.isSafeInteger(p.providerId)&&(p.options?.length??0)>0);
     if(!supplier?.providerId)throw Error(
       "No fixed U.S. supplier has a printable option and current U.S. rate.");
     const prepResp=await fetch("/api/admin/pending-merch-price-review",{
       method:"POST",cache:"no-store",
       headers:{...headers,"Content-Type":"application/json"},
       body:JSON.stringify({
         index,providerId:supplier.providerId,
         confirmed:"prepare_unpublished_do_not_print_apparel_costs_only"
       })
     });
     const report=await prepResp.json() as CostResponse;
     if(!prepResp.ok)throw Error(report.error??report.status);
     const priced=report.variants?.filter(v=>v.proposedRetailCents!==null)??[];
     out.push({
       title:item.title,summary:priced.length+"/"+(report.variants?.length??0)+
         " verified cost/price options — "+
         (report.createdPrivateCostTemplate?"new private record":"existing private record"),
       variants:report.variants
     });
    }catch(error){
     out.push({title:item.title,summary:"HOLD — "+
       (error instanceof Error?error.message:"Supplier verification unavailable.")});
    }
    setResults([...out]);
   }
   setStatus("Adult clothing cost preparation complete. The youth hoodie remains on hold. "+
     "No retail prices were approved or customer checkout enabled.");
  }catch(error){
   setStatus("Unable to start: "+(error instanceof Error?error.message:
     "Owner access unavailable."));
  }finally{setWorking(false);}
 }
 return <section style={{marginTop:18,padding:18,border:"1px solid #DDD5CC",
   borderRadius:12,background:"#FFFFFF"}}>
   <h2 style={{marginTop:0,fontSize:20,color:"#652C46"}}>
     Step 2 — Recover Exact Apparel Manufacturing Costs
   </h2>
   <p>This recovery creates completely separate <strong>hidden DO NOT PRINT</strong>
     supplier-cost records for the four held garments, with only the verified
     front printing position. It never edits the older records containing
     unwanted neck artwork. A current exact supplier manufacturing cost
     is required before any private price proposal can be shown.</p>
   <FrontOnlyCostRecovery/>
   <ReplacementGarmentResearch/>
   <details style={{marginTop:16,padding:12,border:"1px solid #DDD5CC",
     borderRadius:9}}>
     <summary style={{cursor:"pointer",fontWeight:700}}>
       Separate cost preparation for the two other adult clothing styles
     </summary>
     <p>This optional process covers the women's tank top and long-sleeve
       hoodie. It is unrelated to the four held neck-print garments.</p>
     <button type="button" disabled={working} onClick={()=>void run()}
       style={{background:"#EEE5D8",color:"#342d36",
         padding:"12px 16px",border:"1px solid #D4C8BB",borderRadius:9,
         cursor:working?"wait":"pointer",fontWeight:700}}>
       {working?"Checking adult clothing costs...":
         "Prepare Adult Clothing Private Costs — No Purchase"}
     </button>
   </details>
   {status&&<p role="status" style={{fontWeight:700}}>{status}</p>}
   {diagnostics.length>0&&<div style={{display:"grid",gap:10,marginTop:12}}>
     {diagnostics.map(row=><article key={row.title}
       style={{background:"#FAF6F8",borderRadius:9,padding:12}}>
       <strong>{row.title}</strong>
       <p style={{margin:"4px 0 8px",fontSize:13}}>
         {row.status.replaceAll("_"," ")}</p>
       {row.options.map(o=><div key={o.variantId}
         style={{marginTop:8,fontSize:13}}>
         <div><strong>{o.option}</strong></div>
         <div>Approved exact manufacturing cost:
           {" "}{money(o.exactShopManufacturingCostCents)}</div>
         {o.observedCostNotApprovedCents!==null&&
           o.observedCostNotApprovedCents!==undefined&&
           <div>Supplier cost recorded but NOT approved:
             {" "}{money(o.observedCostNotApprovedCents)}</div>}
         <div>Reason: {o.reason}</div>
       </div>)}
     </article>)}
   </div>}
   {results.length>0&&<div style={{display:"grid",gap:11}}>
    {results.map(row=><article key={row.title}
      style={{padding:12,background:"#FAF6F8",borderRadius:9}}>
      <strong>{row.title}</strong>
      <div>{row.summary}</div>
      {row.variants?.map(v=><div key={v.variantId}
        style={{fontSize:13,marginTop:4}}>
        <div>{v.option}: exact cost {money(v.exactManufacturingCostCents)};
        proposed total {money(v.proposedRetailCents)};
        contribution {money(v.modeledContributionCents)}</div>
        {v.observedCostNotApprovedCents!==null&&
          v.observedCostNotApprovedCents!==undefined&&
          <div>Supplier cost observed (NOT approved):
          {" "}{money(v.observedCostNotApprovedCents)}</div>}
        {v.diagnostic&&v.proposedRetailCents===null&&
          <div>Reason: {v.diagnostic}</div>}
      </div>)}
    </article>)}
   </div>}
   <p style={{fontSize:13,marginBottom:0}}>
     No public sale, supplier manufacturing, or payment is authorized.
     If costs appear, select “Review 7 Priority Clothing Styles” above
     to refresh the independent approval report.
   </p>
 </section>;
}