"use client";
import {useRef,useState} from "react";
import {supabase} from "../../../lib/supabase";
import {PENDING_MERCH_PRICE_REVIEW} from "../../../lib/pending-merch-price-review";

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
const priority=[0,2,3,4,5,6];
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
  if(!window.confirm("Create up to SIX PRIVATE unpublished Printify cost-only records? "+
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
   setStatus("Private cost preparation complete. The youth hoodie remains on hold. "+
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
   <p>This is separate from the read-only review. With your confirmation,
     NOVÉA will create or inspect one <strong>unpublished DO NOT PRINT</strong>
     supplier cost record for each of six clothing styles. It will check
     up to four actual size/color options per style and calculate a proposed
     .99 price only when the exact cost and print placement are verified.</p>
   <p>The Softstyle Youth Midweight Hooded Sweatshirt is excluded:
     its previously selected supplier had no qualifying printed variant.
     It needs a separate DTG/DTF supplier review.</p>
   <button type="button" disabled={working} onClick={()=>void run()}
    style={{background:"#BFD3E3",color:"#342d36",
      padding:"12px 16px",border:"1px solid #B4C8D8",borderRadius:9,
      cursor:working?"wait":"pointer",fontWeight:700}}>
      {working?"Preparing costs...":
       "Prepare Private Costs for 6 Clothing Styles — No Purchase"}
   </button>
   <p style={{fontSize:13,marginTop:12}}>
     For a read-only supplier check, use the clearly marked status panel below.
   </p>
   <div style={{paddingTop:12}}>
     <p style={{fontSize:14,margin:"0 0 10px"}}>
       <strong>Repair and verify:</strong> This button checks the actual supplier
       records, asks for your approval, attempts to remove the extra neck print
       from private cost-only templates, and then <strong>reloads the supplier
       diagnosis</strong> so you see the result rather than the old report.
       No public product, payment or manufacturing is affected.
     </p>
     <button type="button" disabled={working||diagnosing||repairing}
       onClick={()=>void repairPrivateNecks()}
       style={{background:"#EEE5D8",color:"#342d36",
         padding:"12px 16px",border:"1px solid #D4C8BB",
         borderRadius:9,fontWeight:700,
         cursor:working||diagnosing||repairing?"wait":"pointer"}}>
       {repairing?"Rechecking supplier neck artwork...":
         "Correct Extra Neck Print in Private Records — No Purchase"}
     </button>
   </div>
   <section id="supplier-neck-status" ref={correctionReportRef}
     aria-label="Current supplier neck status and correction results"
     style={{border:"2px solid #652C46",borderRadius:10,
       padding:16,marginTop:16,background:"#FFF"}}>
     <h3 style={{fontSize:19,margin:"0 0 8px",color:"#652C46"}}>
       Supplier Neck Print Status — Always Visible
     </h3>
     <p style={{fontSize:14,margin:"0 0 12px"}}>
       <strong>Check supplier status without changing anything.</strong>
       This section is visible even after a page refresh. A previous
       correction response is not saved when the page closes.
       The read-only check shows the current supplier record, not
       whether an earlier correction was accepted.
     </p>
     <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
       <button type="button" disabled={working||diagnosing||repairing}
         onClick={()=>void diagnoseFour()}
         style={{padding:"11px 16px",borderRadius:8,fontWeight:700,
           color:"#342d36",background:"#EEE5D8",
           border:"1px solid #D4C8BB",cursor:"pointer"}}>
         {diagnosing?"Reading supplier records...":
           "Check Four Supplier Records — Read Only"}
       </button>
       <button type="button"
         disabled={repairResults.length===0&&diagnostics.length===0}
         onClick={()=>{const lines=repairResults.length
           ?["NOVÉA — Correction responses from this page",
             ...repairResults.map(row=>
               row.title+" — "+row.status+" — "+row.note)]
           :["NOVÉA — Current read-only supplier status (not the correction response)",
             ...diagnostics.map(row=>
               row.title+" — "+row.status+" — "+
               (row.options.some(o=>o.reason.includes("neck/dtf"))
                 ?"EXTRA NECK ARTWORK REMAINS"
                 :row.options.filter(o=>typeof o.exactShopManufacturingCostCents==="number")
                   .length+"/"+row.options.length+" costs verified")+
               " — "+[...new Set(row.options.map(o=>o.reason))].slice(0,2).join("; "))];
           void navigator.clipboard.writeText(lines.join("\n"))
             .then(()=>setCorrectionCopied(true))
             .catch(()=>setCorrectionCopied(false));}}
         style={{padding:"11px 16px",borderRadius:8,fontWeight:700,
           color:"#342d36",background:"#BFD3E3",
           border:"1px solid #B4C8D8",
           cursor:repairResults.length||diagnostics.length?"pointer":"not-allowed"}}>
         {correctionCopied?"Copied!":"Copy Supplier Status"}
       </button>
     </div>
     {repairResults.length>0?
       <div style={{marginTop:14}}>
         <strong>Last correction response on this open page</strong>
         <div style={{display:"grid",gap:7,marginTop:8}}>
           {repairResults.map(row=><div key={row.title}
             style={{fontSize:14,padding:11,background:"#FAF6F8",
               borderRadius:8}}>
             <strong>{row.title}: {row.status.replaceAll("_"," ")}</strong>
             <div style={{marginTop:3,overflowWrap:"anywhere"}}>{row.note}</div>
           </div>)}
         </div>
       </div>
       :<p style={{margin:"12px 0 0",fontSize:14}}>
          No correction response has been recorded on this open page.
          You do <strong>not</strong> need to run another correction to
          check the current supplier status.
        </p>}
     {diagnostics.length>0&&<div style={{marginTop:12}}>
       <strong>Latest read-only supplier status</strong>
       <div style={{display:"grid",gap:7,marginTop:8}}>
         {diagnostics.map(row=><div key={row.title}
           style={{padding:10,background:"#FAF6F8",
             borderRadius:8,fontSize:14}}>
           <strong>{row.title}:</strong>{" "}
           {row.options.some(o=>o.reason.includes("neck/dtf"))
             ?"Extra neck artwork remains — costs on HOLD"
             :row.options.filter(o=>typeof o.exactShopManufacturingCostCents==="number")
                .length+"/"+row.options.length+" manufacturing costs verified"}
           {row.status==="HOLD_AUDIT_UNAVAILABLE"&&
             <div>Supplier review unavailable: {row.options[0]?.reason}</div>}
         </div>)}
       </div>
     </div>}
   </section>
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