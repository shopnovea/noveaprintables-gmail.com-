"use client";
import {useState} from "react";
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
   {status&&<p role="status" style={{fontWeight:700}}>{status}</p>}
   {results.length>0&&<div style={{display:"grid",gap:11}}>
    {results.map(row=><article key={row.title}
      style={{padding:12,background:"#FAF6F8",borderRadius:9}}>
      <strong>{row.title}</strong>
      <div>{row.summary}</div>
      {row.variants?.map(v=><div key={v.variantId}
        style={{fontSize:13,marginTop:4}}>
        {v.option}: exact cost {money(v.exactManufacturingCostCents)};
        proposed total {money(v.proposedRetailCents)};
        contribution {money(v.modeledContributionCents)}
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