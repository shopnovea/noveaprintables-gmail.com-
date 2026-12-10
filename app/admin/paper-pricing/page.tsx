"use client";

import {useCallback,useRef,useState} from "react";
import Link from "next/link";
import {supabase} from "../../../lib/supabase";
import {SIMPLE_PROFIT_MAKERS} from "../../../lib/simple-profit-makers";
import {PAPER_PRODUCT_PRICING_POLICY} from "../../../lib/paper-product-pricing-policy";

type Proposal={
 retailCents:number;manufacturingCostCents:number;shippingCents:number;
 stripeFeeCents:number;seasonalAllowanceCents:number;
 contributionCents:number;contributionPercent:number;
};
type Audit={
 index:number;title:string;variantId?:number;option?:string;
 blueprintId?:number;providerId?:number;basicUsShippingCents?:number;
 basicUsShippingMethod?:string;productionCostCents?:number|null;
 minimumRetail?:Proposal|null;recommendedRetail?:Proposal|null;
 status:string;holdReason?:string|null;error?:string;
 createdPrivateTemplate?:boolean;checkoutEnabled?:boolean;
};
const paperNames=SIMPLE_PROFIT_MAKERS.filter(x=>x.title==="Hardcover Journal"||x.title==="Spiral Notebook"||x.title==="Gloss Poster");
const money=(cents:number|null|undefined)=>typeof cents==="number"&&
 Number.isFinite(cents)?"$"+(cents/100).toFixed(2):"Not yet verified";

export default function PaperPricingReview(){
 const [results,setResults]=useState<Record<number,Audit>>({});
 const [working,setWorking]=useState(false);
 const busy=useRef(false);
 const [progress,setProgress]=useState("");
 const [error,setError]=useState("");
 const getToken=useCallback(async()=>{
  const {data,error}=await supabase.auth.getSession();
  if(error||!data.session?.access_token)
   throw Error("Sign in as the NOVÉA owner to run the private pricing review.");
  return data.session.access_token;
 },[]);
 const runOne=useCallback(async(index:number,token:string,create:boolean)=>{
  const response=await fetch("/api/admin/paper-private-cost-review"+
    (create?"":"?index="+index),{
    method:create?"POST":"GET",
    headers:{Authorization:"Bearer "+token,...(create?{"Content-Type":"application/json"}:{})},
    ...(create?{body:JSON.stringify({
      confirmed:"owner_prepare_unpublished_paper_goods_cost_only",index
    })}:{}),
    cache:"no-store"
  });
  const body=await response.json().catch(()=>null) as Audit|null;
  const result:Audit=body&&typeof body==="object"&&typeof body.status==="string"
   ?body:{index,title:paperNames[index]?.title??"Paper product",
    status:"HOLD_AUDIT_UNAVAILABLE",error:"Private supplier review did not return a usable result."};
  if(!response.ok&&result.status==="PRICE_PROPOSAL_READY_NOT_APPROVED")
   result.status="HOLD_AUDIT_UNAVAILABLE";
  setResults(old=>({...old,[index]:result}));
  return result;
 },[]);
 async function runAll(prepare:boolean){
  if(busy.current)return;
  if(prepare&&!window.confirm(
   "Prepare private, unpublished DO NOT PRINT Printify cost records for "+
   "only the journal, notebook and poster styles still missing exact costs?\n\n"+
   "This may create internal hidden Printify products and sample artwork. "+
   "It will NOT publish products, charge cards, make customer orders or "+
   "start manufacturing.\n\nProceed with supplier cost preparation?"
  ))return;
  busy.current=true;
  setWorking(true);setError("");
  try{
   const token=await getToken();
   let ready=0;
   for(let i=0;i<paperNames.length;i++){
    setProgress((i+1)+" of "+paperNames.length+
      " — "+paperNames[i].title);
    let result=prepare?results[i]??null:null;
    if(!result||!prepare)result=await runOne(i,token,false);
    if(prepare&&result.status!=="PRICE_PROPOSAL_READY_NOT_APPROVED")
     result=await runOne(i,token,true);
    if(result.status==="PRICE_PROPOSAL_READY_NOT_APPROVED")ready++;
   }
   setProgress("Reviewed "+paperNames.length+
     " product styles · "+ready+" have an owner-only retail proposal.");
  }catch(e){
   setError(e instanceof Error?e.message:"Private supplier audit unavailable.");
  }finally{busy.current=false;setWorking(false);}
 }
 const values=Object.values(results);
 const priced=values.filter(x=>x.status==="PRICE_PROPOSAL_READY_NOT_APPROVED").length;
 return <main style={{minHeight:"100vh",background:"#FCF5EB",
  color:"#3D3439",fontFamily:"Arial, sans-serif",padding:"28px 18px"}}>
  <section style={{maxWidth:1130,margin:"0 auto"}}>
   <p><Link href="/admin/supplier-pricing" style={{color:"#652C46"}}>
    Back to Supplier &amp; Pricing Review</Link></p>
   <h1 style={{fontSize:28,color:"#652C46",marginBottom:7}}>Journal, notebook &amp; poster cost &amp; profit review</h1>
   <p style={{lineHeight:1.65,maxWidth:900}}>
    <strong>3 U.S.-supplier product styles.</strong> Read-only supplier audits
    check the exact configured manufacturing cost, printed front label,
    provider, and current basic U.S. shipping. No estimates are used as exact costs.
   </p>
   <p style={{lineHeight:1.65,maxWidth:900}}>
    <strong>Printify Free plan — standard production cost only; no Premium discount.</strong>
    Pricing is shipping-inclusive in USD and accounts for the exact regular Printify manufacturing cost,
    the highest verified basic U.S. shipping rate for that option, illustrative
    Stripe processing of 2.9% + $0.30, and a $0.40 seasonal buffer when applicable.
    A $5.00 modeled floor is provided for comparison only and is <strong>not</strong> a selling-price recommendation.
    The recommended price targets
    <strong> at least {"$"+(PAPER_PRODUCT_PRICING_POLICY.contributionTargetCents/100).toFixed(2)} contribution</strong> per item before advertising,
    refunds, income taxes and other business expenses.
   </p>
   <div style={{display:"flex",gap:12,flexWrap:"wrap",margin:"20px 0"}}>
    <button type="button" disabled={working} onClick={()=>void runAll(false)}
      style={{padding:"12px 17px",borderRadius:10,border:"1px solid #68829D",
        background:"#BFD3E3",fontWeight:700,color:"#292E36",cursor:"pointer"}}>
      Review exact costs — read only
    </button>
    <button type="button" disabled={working} onClick={()=>void runAll(true)}
      style={{padding:"12px 17px",borderRadius:10,border:"1px solid #9B768B",
        background:"#EADCE5",fontWeight:700,color:"#452B3A",cursor:"pointer"}}>
      Prepare missing unpublished cost quotes
    </button>
    <button type="button" disabled={!values.length||working}
      onClick={()=>void navigator.clipboard.writeText(JSON.stringify(
        {reviewDate:new Date().toISOString(),paperGoods:paperNames.length,
         reports:values.sort((a,b)=>a.index-b.index)},null,2))}
      style={{padding:"12px 17px",borderRadius:10,border:"1px solid #C9B7B0",
        background:"white",fontWeight:650,cursor:"pointer"}}>
      Copy private report
    </button>
   </div>
   <p aria-live="polite" style={{fontWeight:650}}>{working?"Verifying: ":""}{progress}</p>
   {error&&<p role="alert" style={{color:"#9F2444",fontWeight:700}}>{error}</p>}
   <p style={{margin:"8px 0 16px"}}>{values.length} of {paperNames.length}
    {" "}reviewed · {priced} with proposals · {values.length-priced} on hold or unreviewed.</p>
   <div style={{overflowX:"auto",background:"white",border:"1px solid #E7DCD5",borderRadius:12}}>
    <table style={{borderCollapse:"collapse",minWidth:960,width:"100%",fontSize:14}}>
     <thead><tr style={{background:"#EEE5D8",textAlign:"left"}}>
      {["Paper product / exact SKU","Supplier production cost","U.S. shipping",
        "Comparison price ≥$5","Suggested retail ≥$8","Modeled contribution","Status"].map(t=>
       <th key={t} scope="col" style={{padding:12,borderBottom:"1px solid #CCBBAE"}}>{t}</th>)}
     </tr></thead>
     <tbody>{paperNames.map((c,i)=>{
       const r=results[i],p=r?.recommendedRetail;
       return <tr key={c.variantId}>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD",minWidth:190}}>
         <strong>{c.title}</strong>
         <div style={{fontSize:12}}>Variant {c.variantId}</div>
        </td>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD"}}>{money(r?.productionCostCents)}</td>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD"}}>
         {money(r?.basicUsShippingCents)} {r?.basicUsShippingMethod??""}
        </td>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD"}}>
         {money(r?.minimumRetail?.retailCents)}
        </td>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD",fontWeight:700}}>
         {money(p?.retailCents)}
        </td>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD"}}>
         {p?money(p.contributionCents)+" ("+p.contributionPercent+"%)":"—"}
        </td>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD",minWidth:190}}>
         {r?.status==="PRICE_PROPOSAL_READY_NOT_APPROVED"?
          <strong style={{color:"#477D6A"}}>Quote ready · Not selling</strong>:
          <span> {r?.status??"Not checked"}</span>}
         {r?.createdPrivateTemplate&&<div style={{fontSize:12}}>Unpublished cost record prepared</div>}
         {(r?.error||r?.holdReason)&&
          <p style={{fontSize:12,margin:"6px 0",color:"#804554"}}>{r.error??r.holdReason}</p>}
        </td>
       </tr>;
     })}</tbody>
    </table>
   </div>
   <p style={{fontWeight:650,lineHeight:1.6,marginTop:18}}>
    The <strong>suggested retail</strong> column is the only candidate for retail approval: it includes basic U.S. shipping and targets at least $8 modeled contribution at regular non-Premium cost. A lower comparison price must not be published.
    Owner-only cost proposals are not retail authorization. No paper-goods products are
    activated by either button. Live checkout requires a separate approved
    SKU registration with fresh supplier, artwork, U.S. shipping and price checks.
   </p>
   <p style={{fontSize:13,color:"#6B6267"}}>
    Internal cost records are clearly marked unpublished and DO NOT PRINT.
    This audit makes no customer payment, sale, production order or manufacturing request.
   </p>
  </section>
 </main>;
}
