"use client";

import {useCallback,useEffect,useRef,useState} from "react";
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
// Owner-approved public retail prices survive page reload; private manufacture
// quotes remain behind the authenticated supplier audit endpoint.
const approvedRetailByVariant:Record<number,number>={65223:2599,34240:2399,95727:2299};
const approvedBasicShippingCents=549;
const money=(cents:number|null|undefined)=>typeof cents==="number"&&
 Number.isFinite(cents)?"$"+(cents/100).toFixed(2):"Not yet verified";

export default function PaperPricingReview(){
 const [results,setResults]=useState<Record<number,Audit>>({});
 const [working,setWorking]=useState(false);
 const busy=useRef(false);
 const [progress,setProgress]=useState("");
 const [error,setError]=useState("");
 const [activation,setActivation]=useState("");
 const [activationConfirmed,setActivationConfirmed]=useState(false);
 const [liveVariants,setLiveVariants]=useState<Record<number,boolean>>({});
 const [liveChecked,setLiveChecked]=useState(false);
 const [activating,setActivating]=useState(false);
 const activationBusy=useRef(false);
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
 async function activatePaperGoods(){
  if(activationBusy.current)return;
  // Clicking this button is the owner confirmation of the three previously
  // approved prices. Do not force a second browser confirmation popup.
  // Automatic read-only quote refreshes must not block owner activation.
  activationBusy.current=true;setActivating(true);
  setActivation("Registering the three owner-approved prices; checking current suppliers. No orders or payments are created.");setError("");
  try{
   const token=await getToken();
   const response=await fetch("/api/admin/activate-paper-goods",{
    method:"POST",cache:"no-store",
    headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify({confirmed:"owner_activate_three_exact_shipped_paper_goods",
     prices:{journal:2599,notebook:2399,poster:2299}})
   });
   const data=await response.json().catch(()=>null) as {
     status?:string;error?:string;registered?:number;activatedDrafts?:number;
     alreadyActive?:number
   }|null;
   if(!response.ok||data?.status!=="ACTIVE_CHECKOUT_GATED_BY_LIVE_SUPPLIER_CHECK")
    throw Error(data?.error??"Current supplier verification or store registration is unavailable.");
   setActivation("Three paper-goods prices registered ACTIVE. "+
     (data.registered??0)+" new, "+(data.activatedDrafts??0)+
     " drafts activated, "+(data.alreadyActive??0)+
     " already active. Each customer checkout remains gated by live supplier verification.");
   setProgress("Price approval and owner registration complete.");
   setActivationConfirmed(true);
  }catch(e){
   setActivation("");
   setError("Activation could not finish: "+(e instanceof Error?e.message:"Paper-goods registration unavailable.")+" The three products remain protected from checkout.");
  }
  finally{activationBusy.current=false;setActivating(false);}
 }
 // Reopen the page without requiring the owner to repeat the three-button
 // price audit. A signed-in owner's previous private quote is refreshed
 // read-only; no hidden Printify records, payments or orders are created.
 useEffect(()=>{
  let mounted=true;
  async function refreshOwnerQuotes(){
   const session=await supabase.auth.getSession();
   const token=session.data.session?.access_token;
   if(!mounted||!token||busy.current)return;
   busy.current=true;setWorking(true);
   setProgress("Rechecking the three private quotes — no action needed.");
   try{
    let ready=0;
    for(let i=0;i<paperNames.length;i++){
     if(!mounted)break;
     const result=await runOne(i,token,false);
     if(result.status==="PRICE_PROPOSAL_READY_NOT_APPROVED")ready++;
    }
    if(mounted)setProgress("Fresh supplier quote check: "+ready+
      " of "+paperNames.length+" ready. Retail prices were already owner-approved.");
   }catch{
    if(mounted)setProgress("Approved retail prices remain saved; fresh supplier quote recheck is unavailable. You can retry it manually.");
   }finally{
    busy.current=false;
    if(mounted)setWorking(false);
   }
  }
  void refreshOwnerQuotes();
  return()=>{mounted=false;};
 },[runOne]);
 useEffect(()=>{
  let mounted=true;
  async function checkCustomerCheckout(){
   // Read-only public check: owner registration, paid-order configuration,
   // live exact Printify manufacturing and basic U.S. shipping must pass.
   const rows=await Promise.all(paperNames.map(async item=>{
    try{
     const response=await fetch("/api/merch-availability?variantId="+item.variantId,
       {cache:"no-store"});
     const data=await response.json() as {available?:boolean;variantId?:number;
       itemPriceCents?:number;includedBasicUSShipping?:boolean};
     return {id:item.variantId,available:response.ok&&data.available===true&&
       data.variantId===item.variantId&&
       data.itemPriceCents===approvedRetailByVariant[item.variantId]&&
       data.includedBasicUSShipping===true};
    }catch{return {id:item.variantId,available:false};}
   }));
   if(!mounted)return;
   setLiveVariants(Object.fromEntries(rows.map(x=>[x.id,x.available])));
   setLiveChecked(true);
  }
  void checkCustomerCheckout();
  return()=>{mounted=false;};
 },[activationConfirmed]);
 const allLive=paperNames.every(p=>liveVariants[p.variantId]===true);
 const values=Object.values(results);
 const priced=values.filter(x=>x.status==="PRICE_PROPOSAL_READY_NOT_APPROVED").length;
 return <main style={{minHeight:"100vh",background:"#FCF5EB",
  color:"#3D3439",fontFamily:"Arial, sans-serif",padding:"28px 18px"}}>
    <p style={{margin:"0 0 12px"}}><a href="/admin" style={{color:"#652C46",fontWeight:700,textDecoration:"none"}}>← Back to Management</a></p>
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
    <button type="button" disabled={activating||allLive} onClick={()=>void activatePaperGoods()}
      aria-busy={activating}
      style={{padding:"12px 17px",borderRadius:10,border:"1px solid #426B55",
        background:"#D9EBDE",fontWeight:750,color:"#234833",cursor:activating?"wait":"pointer"}}>
      {allLive?"All three products already available for checkout":
       activating?"Registering your approved prices…":"Activate approved journal, notebook & poster prices"}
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
   {error&&<p role="alert" aria-live="assertive" style={{color:"#9F2444",fontWeight:700,padding:"12px 14px",border:"1px solid #D8A4B0",borderRadius:8}}>{error}</p>}
   {activation&&<p role="status" style={{color:"#356B50",fontWeight:700}}>{activation}</p>}
   <p style={{margin:"8px 0 16px"}}><strong>3 of 3 owner-approved retail prices saved.</strong> {allLive?
    "All 3 exact variants currently pass live checkout verification. No further registration is needed.":
    liveChecked?"Live checkout eligibility: "+paperNames.filter(p=>liveVariants[p.variantId]).length+" of 3 available. ":"Checking live checkout eligibility. "} {values.length===0?
    "Private supplier quotes are refreshing if you are signed in. You do not need to prepare new quote records.":
    `${priced} of 3 fresh supplier checks currently passed. ${values.length-priced} still need rechecking or review.`}</p>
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
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD"}}>{r?money(r.productionCostCents):"Prior private quote verified · refreshing"}</td>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD"}}>
         {money(r?.basicUsShippingCents??approvedBasicShippingCents)} {r?.basicUsShippingMethod??c.shippingMethod}
        </td>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD"}}>
         {r?money(r.minimumRetail?.retailCents):"Private comparison · refresh pending"}
        </td>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD",fontWeight:700}}>
         {money(approvedRetailByVariant[c.variantId])}{p&&p.retailCents!==approvedRetailByVariant[c.variantId]&&
          <div style={{color:"#9F2444",fontWeight:600,fontSize:12}}>Current supplier quote differs · review required</div>}
        </td>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD"}}>
         {p&&p.retailCents===approvedRetailByVariant[c.variantId]?money(p.contributionCents)+" ("+p.contributionPercent+"%)":
          "Target ≥$8 · rechecked at activation"}
        </td>
        <td style={{padding:12,borderBottom:"1px solid #ECE4DD",minWidth:190}}>
         {liveVariants[c.variantId]?<strong style={{color:"#477D6A"}}>ACTIVE · Verified available for checkout</strong>:
          activationConfirmed?<strong style={{color:"#477D6A"}}>Registered ACTIVE · Live supplier check at checkout</strong>:
          !r?<strong style={{color:"#477D6A"}}>Retail approved · Registration pending</strong>:
          r.status==="PRICE_PROPOSAL_READY_NOT_APPROVED"?
          <strong style={{color:"#477D6A"}}>Fresh quote verified · Retail approved · Registration pending</strong>:
          <strong style={{color:"#9F2444"}}>Fresh supplier check on hold · Checkout blocked</strong>}
         {r?.createdPrivateTemplate&&<div style={{fontSize:12}}>Unpublished cost record prepared</div>}
         {(r?.error||r?.holdReason)&&
          <p style={{fontSize:12,margin:"6px 0",color:"#804554"}}>{r.error??r.holdReason}</p>}
        </td>
       </tr>;
     })}</tbody>
    </table>
   </div>
   <p style={{fontWeight:650,lineHeight:1.6,marginTop:18}}>
    <strong>Owner-approved retail prices: Hardcover Journal $25.99, Spiral Notebook $23.99, Gloss Poster $22.99.</strong> Basic U.S. shipping is included. A lower comparison price is not authorized for sale.
    The first two buttons only review or prepare private costs. The separate owner-only activation button registers the three exact styles in NOVÉA after fresh verification. Every subsequent live checkout checks the exact U.S. supplier, current manufacture, artwork and shipping again.
   </p>
   <p style={{fontSize:13,color:"#6B6267"}}>
    Internal cost records are clearly marked unpublished and DO NOT PRINT.
    This audit makes no customer payment, sale, production order or manufacturing request.
   </p>
  </section>
 </main>;
}
