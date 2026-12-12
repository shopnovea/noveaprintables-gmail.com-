"use client";

import {useState} from "react";
import Link from "next/link";
import {supabase} from "../../../lib/supabase";
import {PENDING_MERCH_PRICE_REVIEW,NEW_EIGHT_PRICE_REVIEW_TITLES} from "../../../lib/pending-merch-price-review";
import {NOV_EXPANSION_BATCH} from "../../../lib/nov-expansion-batch";
import PreparePrivateApparelCosts from "./PreparePrivateApparelCosts";
import FullQuoteCheckoutReview from "./FullQuoteCheckoutReview";

type Quote={
 variantId:number;option:string;printPosition:string;
 shippingMethod:"economy"|"standard";usShippingCents:number;
 seasonalShippingAllowanceCents:number;
 exactShopManufacturingCostCents:number|null;proposedRetailCents:number|null;
 modeledContributionCents:number|null;estimatedCardFeeCents:number|null;
 status:string;reason:string;
};
type Supplier={
 providerId?:number;providerName?:string;status:string;country?:string;
 options?:Quote[];reason?:string;
};
type Audit={
 index:number;title:string;category:string;blueprintId:number;
 status:string;providersReviewed?:Supplier[];recommendedProposal?:Quote|null;
 customerRetailApproved?:boolean;checkoutActivated?:boolean;
 error?:string;note?:string;
};
const newEightTitles=new Set<string>(NEW_EIGHT_PRICE_REVIEW_TITLES);
const newEightIndexes=PENDING_MERCH_PRICE_REVIEW.flatMap((p,i)=>newEightTitles.has(p.title)?[i]:[]);
const selectedAprons=new Set(["Kitchen Apron","Full-Length Apron","Waist Apron with Pockets"]);
const apronIndexes=PENDING_MERCH_PRICE_REVIEW.flatMap((p,i)=>selectedAprons.has(p.title)?[i]:[]);
const bulkExpansionKeys=new Set(NOV_EXPANSION_BATCH.map(x=>x.title+":"+x.blueprintId));
const bulkExpansionIndexes=PENDING_MERCH_PRICE_REVIEW.flatMap((p,i)=>
  bulkExpansionKeys.has(p.title+":"+p.blueprintId)?[i]:[]);
const price=(cents:number|null|undefined)=>
 cents===null||cents===undefined?"Not verified":
 "$"+(cents/100).toFixed(2);
const button={
 background:"#BFD3E3",color:"#342d36",border:"1px solid #B4C8D8",
 padding:"11px 16px",borderRadius:9,cursor:"pointer",
 fontSize:14,fontWeight:700 as const,
};
export default function PendingMerchPricingReview(){
 const [selected,setSelected]=useState("0");
 const [busy,setBusy]=useState(false);
 const [progress,setProgress]=useState("");
 const [results,setResults]=useState<Record<number,Audit>>({});
 const [issue,setIssue]=useState("");
 const [eightBusy,setEightBusy]=useState(false);
 const [eightProgress,setEightProgress]=useState("");
 const [eightResults,setEightResults]=useState<Array<{
  title:string;status:string;index:number;variantId?:number;option?:string;
  proposedRetailCents?:number|null;usShippingCents?:number;
  exactManufacturingCostCents?:number|null;createdPrivateTemplate?:boolean;
  printPositions?:string[];error?:string
 }>>([]);
 async function prepareEight(){
  if(eightBusy)return;
  if(!window.confirm(
   "Prepare exactly "+NEW_EIGHT_PRICE_REVIEW_TITLES.length+" PRIVATE, UNPUBLISHED Printify cost-only records? "+
   "They are labeled DO NOT PRINT and will NOT be published or sold. "+
   "This creates NO Printify orders, customer charges or manufacturing. "+
   "Exact manufacturing costs and proposed .99 prices will be checked. Continue?"
  ))return;
  setEightBusy(true);setEightResults([]);
  const rows:typeof eightResults=[];
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("Please sign in to NOVÉA Management as the owner.");
   for(let index=0;index<NEW_EIGHT_PRICE_REVIEW_TITLES.length;index++){
    const title=NEW_EIGHT_PRICE_REVIEW_TITLES[index];
    setEightProgress("Preparing private exact-cost quote "+(index+1)+"/"+NEW_EIGHT_PRICE_REVIEW_TITLES.length+": "+title);
    try{
     const response=await fetch("/api/admin/new-eight-private-cost",{
      method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+session.access_token,
       "Content-Type":"application/json"},
      body:JSON.stringify({
       confirmed:"prepare_eight_private_unpublished_costs_only",index
      })
     });
     const result=await response.json();
     if(!result||result.title!==title)throw Error("Unexpected supplier identity.");
     rows.push({title,index,status:result.status??"HOLD_UNCONFIRMED",
      proposedRetailCents:result.proposedRetailCents,
      exactManufacturingCostCents:result.exactManufacturingCostCents,
      usShippingCents:result.usShippingCents,variantId:result.variantId,
      option:result.option,createdPrivateTemplate:result.createdPrivateTemplate,
      printPositions:result.printPositions,
      error:response.ok?undefined:result.error??"Supplier cost unavailable."});
    }catch(error){
     rows.push({title,index,status:"HOLD_REVIEW_FAILED",
      error:error instanceof Error?error.message:"Private quote unavailable."});
    }
    setEightResults([...rows]);
   }
   const ready=rows.filter(r=>r.status==="PRICE_PROPOSAL_READY_NOT_APPROVED").length;
   setEightProgress("Supplier quote review complete: "+ready+
    " of "+NEW_EIGHT_PRICE_REVIEW_TITLES.length+" exact-cost pricing proposals available. "+
    "All prices remain private until verified for checkout; no orders or purchases.");
  }catch(error){
   setEightProgress(error instanceof Error?error.message:"Owner authorization unavailable.");
  }finally{setEightBusy(false);}
 }
 function copyEightReport(){
  void navigator.clipboard.writeText([
   "NOVÉA — PRIVATE PRINTIFY COST QUOTES ("+NEW_EIGHT_PRICE_REVIEW_TITLES.length+")",
   "NO customer checkout, charges, supplier orders or production.",
   ...eightResults.flatMap(r=>[
    r.title+": "+r.status,
    "SKU "+(r.variantId??"not verified")+
    " | Option "+(r.option??"not verified")+
    " | Exact cost "+price(r.exactManufacturingCostCents)+
    " | US shipping "+price(r.usShippingCents)+
    " | Private retail proposal "+price(r.proposedRetailCents),
    r.error?"HOLD reason: "+r.error:"",
    r.printPositions?.length?"Print areas: "+r.printPositions.join(", "):"",
    ""
   ])
  ].join("\n"));
 }

 async function review(indexes:number[]){
  if(busy)return;
  setBusy(true);setIssue("");
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw new Error("Sign into NOVÉA Management first.");
   for(let j=0;j<indexes.length;j++){
    const index=indexes[j],item=PENDING_MERCH_PRICE_REVIEW[index];
    setProgress("Checking "+(j+1)+" of "+indexes.length+": "+item.title);
    try{
     const response=await fetch("/api/admin/pending-merch-price-review?index="+index,{
      headers:{Authorization:"Bearer "+session.access_token},cache:"no-store",
     });
     const answer=await response.json() as Audit;
     if(!response.ok&&answer.status!=="HOLD_AUDIT_UNAVAILABLE")
       throw new Error(answer.error??"Private supplier review unavailable.");
     setResults(old=>({...old,[index]:answer}));
    }catch(error){
     setResults(old=>({...old,[index]:{
       index,title:item.title,category:item.category,blueprintId:item.blueprintId,
       status:"HOLD_REVIEW_FAILED",
       error:error instanceof Error?error.message:"Review unavailable."
     }}));
    }
   }
   setProgress("Reviewed "+indexes.length+" styles. Exact prices remain proposals only.");
  }catch(error){
   setIssue(error instanceof Error?error.message:"Owner authorization unavailable.");
  }finally{setBusy(false);}
 }
 const ordered=Object.values(results).sort((a,b)=>a.index-b.index);
 const found=ordered.filter(r=>r.status==="PRICE_PROPOSAL_READY_NOT_APPROVED").length;
 const held=ordered.length-found;
 function exportReport(){
  const lines=[
   "NOVÉA ODELIS — PRIVATE MERCHANDISE SUPPLIER & PRICING REVIEW",
   "Read-only supplier audit. Optional owner-confirmed private cost preparation creates hidden DO NOT PRINT Printify records. No manufacturing, payment, customer product publication or checkout changes.",
   "Review date: "+new Date().toLocaleString(),
   "",
   ...ordered.flatMap(r=>{
    const rows=[r.title+" ["+r.category+"] — "+r.status,
     "Printify blueprint: "+r.blueprintId];
    for(const s of r.providersReviewed??[]){
     rows.push("  Supplier "+(s.providerName??s.providerId??"Unknown")+
       " — "+s.status);
     for(const v of s.options??[])rows.push(
       "    "+v.option+" (SKU "+v.variantId+") | cost "+
       price(v.exactShopManufacturingCostCents)+" | "+v.shippingMethod+
       " US shipping "+price(v.usShippingCents)+" | retail proposal "+
       price(v.proposedRetailCents)+" | modeled contribution "+
       price(v.modeledContributionCents)+" | "+v.status);
    }
    if(r.error)rows.push("  "+r.error);
    return [...rows,""];
   }),
   "Prices are not approved for checkout. Factory origin, actual supplier",
   "costs, return expenses, taxes and fulfillment require final verification."
  ];
  void navigator.clipboard.writeText(lines.join("\n"));
 }
 return <main style={{background:"#FCF5EB",minHeight:"100vh",padding:"28px 16px",
   color:"#493B43",fontFamily:"Arial, sans-serif",lineHeight:1.55}}>
  <div style={{maxWidth:1000,margin:"auto"}}>
   <p><Link href="/admin" style={{color:"#652C46"}}>Back to NOVÉA Management</Link></p>
   <h1 style={{fontSize:28,color:"#652C46"}}>Supplier &amp; Pricing Approval Review</h1>
   <section style={{background:"#EAF2F7",padding:16,border:"1px solid #BFD3E3",borderRadius:12,margin:"14px 0 20px"}}>
    <h2 style={{margin:"0 0 7px",color:"#652C46",fontSize:21}}>Candle cost &amp; profit review — 11 styles</h2>
    <p style={{margin:"0 0 12px"}}>Check exact private Printify manufacturing costs, verified U.S. shipping and shipping-included retail proposals. No candles are made purchasable without a separate approved release.</p>
    <Link href="/admin/candle-pricing" style={{display:"inline-block",background:"#BFD3E3",border:"1px solid #9AAEBE",padding:"11px 15px",borderRadius:8,fontWeight:700,color:"#342d36",textDecoration:"none"}}>Open private Candle Pricing Review</Link>
   </section>
   <section style={{background:"#F5EFE9",padding:16,border:"1px solid #E2D0BA",borderRadius:12,margin:"12px 0 20px"}}>
    <h2 style={{margin:"0 0 7px",color:"#652C46",fontSize:21}}>Journal, notebook &amp; gloss poster — private supplier costs</h2>
    <p style={{margin:"0 0 12px"}}>Three U.S.-supplier-screened personalized paper products. Verify exact regular Printify manufacturing cost, basic U.S. delivery, and a provisional shipping-inclusive retail price that targets at least $8 contribution. No customer orders or live pricing changes.</p>
    <Link href="/admin/paper-pricing" style={{display:"inline-block",background:"#BFD3E3",border:"1px solid #9AAEBE",padding:"11px 15px",borderRadius:8,fontWeight:700,color:"#342d36",textDecoration:"none"}}>Review journal, notebook &amp; poster pricing</Link>
   </section>
   <FullQuoteCheckoutReview/>
   <section id="eight-costs" style={{background:"#fff",border:"1px solid #DDD5CC",
    borderRadius:14,padding:20,marginBottom:18,display:"grid",gap:12}}>
    <h2 style={{margin:0,fontSize:21,color:"#652C46"}}>Verify exact costs for {NEW_EIGHT_PRICE_REVIEW_TITLES.length} selected products</h2>
    <p style={{margin:0}}>These {NEW_EIGHT_PRICE_REVIEW_TITLES.length} product styles already have a matched U.S.-addressed
     supplier, shipping options, and print measurements. This owner-only process
     creates unpublished, clearly marked DO NOT PRINT supplier cost records, then
     calculates a shipping-included .99 price when the exact printing cost is returned.
     No customer orders, charges or manufacturing are created.</p>
    <button type="button" style={{...button,fontSize:17,padding:"17px 18px",background:"#BFD3E3",border:"2px solid #652C46"}} disabled={eightBusy}
     onClick={()=>void prepareEight()}>
      {eightBusy?"Preparing private supplier prices...":
       "Verify Exact Costs for All "+NEW_EIGHT_PRICE_REVIEW_TITLES.length+" — No Purchase"}
    </button>
    {eightProgress&&<p role="status" style={{margin:0}}>{eightProgress}</p>}
    {eightResults.length>0&&<>
     <button type="button" style={button} onClick={copyEightReport}>
       Copy All {NEW_EIGHT_PRICE_REVIEW_TITLES.length} Supplier Cost Results
     </button>
     <div style={{display:"grid",gap:10}}>
      {eightResults.map(r=><article key={r.title} style={{
       border:"1px solid #e9ded8",padding:12,borderRadius:9}}>
       <strong>{r.title}</strong>
       <p style={{margin:"4px 0"}}>{r.status.replaceAll("_"," ")}</p>
       {r.proposedRetailCents!=null&&<p style={{margin:"4px 0"}}>
         Exact cost {price(r.exactManufacturingCostCents)} · Basic U.S. shipping {price(r.usShippingCents)}
         {" "}· Private .99 price proposal <strong>{price(r.proposedRetailCents)}</strong>
       </p>}
       {r.error&&<p role="alert" style={{color:"#9b273d"}}>{r.error}</p>}
      </article>)}
     </div>
    </>}
   </section>
   <p>This private report reviews held clothing, totes, stickers, and other accessories.
    It checks fixed U.S.-address print providers, exact printable variants,
    basic U.S. shipping, and matching manufacturing costs from your Printify shop.
    Only a <strong>real exact supplier cost</strong> can produce a proposed .99 retail price. The selected apron and accessory styles are included in this same owner-only process; they remain non-purchasable until each SKU is approved.</p>
   <p style={{fontWeight:700}}>Nothing is purchased, published, registered for
    customer checkout, or submitted to production by this review.</p>
   <section style={{background:"white",border:"1px solid #DDD5CC",
     borderRadius:14,padding:20,display:"grid",gap:12}}>
     <label htmlFor="supplier-style">Merchandise to review</label>
     <select id="supplier-style" value={selected}
      disabled={busy} onChange={e=>setSelected(e.target.value)}
      style={{padding:12,borderRadius:8,border:"1px solid #CBB8BF",fontSize:15}}>
      {PENDING_MERCH_PRICE_REVIEW.map((p,i)=>
       <option key={p.title+":"+p.blueprintId} value={i}>
        {p.category} — {p.title}
       </option>)}
     </select>
     <section aria-label="NOVÉA one-batch new product supplier review"
       style={{background:"#FCF5EB",border:"1px solid #BDA6B1",borderRadius:10,
         padding:16,display:"grid",gap:10}}>
       <strong style={{color:"#652C46",fontSize:18}}>
         Next Product Expansion · ${NOV_EXPANSION_BATCH.length} New Styles
       </strong>
       <p style={{margin:0,fontSize:14}}>
         Review every unique selected bath, home, pet, kitchen, tech, book and bag
         product with one action. Check fixed U.S. suppliers, exact Printify
         production costs, included U.S. shipping and the $8 modeled contribution
         target. No supplier placeholders, public product cards, payments or orders.
       </p>
       <button type="button" disabled={busy||
         bulkExpansionIndexes.length!==NOV_EXPANSION_BATCH.length}
         style={{...button,background:"#EADCE5",border:"2px solid #652C46",
           fontSize:16,padding:"13px 15px"}}
         onClick={()=>void review(bulkExpansionIndexes)}>
         {busy?"Checking suppliers…":
           "Review All "+NOV_EXPANSION_BATCH.length+" New Styles in One Batch"}
       </button>
     </section>
     <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
      <button type="button" disabled={busy} style={button}
       onClick={()=>void review([Number(selected)])}>
       {busy?"Reviewing...":"Review Selected Style"}
      </button>
      <button type="button" disabled={busy} style={button}
       onClick={()=>void review(PENDING_MERCH_PRICE_REVIEW
         .slice(0,7).map((_,i)=>i))}>
       Review 7 Priority Clothing Styles
      </button>
      <button type="button" disabled={busy||apronIndexes.length!==3} style={{...button,background:"#EADCE5",border:"2px solid #652C46"}}
       onClick={()=>void review(apronIndexes)}>
       {busy?"Checking apron suppliers...":"Review All 3 Aprons · 13 Colors — No Purchase"}
      </button>
      <button type="button" disabled={busy||newEightIndexes.length!==NEW_EIGHT_PRICE_REVIEW_TITLES.length} style={button}
       onClick={()=>void review(newEightIndexes)}>
       {busy?"Checking selected products...":"Review All "+NEW_EIGHT_PRICE_REVIEW_TITLES.length+" New Products — No Purchases"}
      </button>
     </div>
     {progress&&<p role="status" style={{margin:0}}>{progress}</p>}
     {issue&&<p role="alert" style={{color:"#A33",margin:0}}>{issue}</p>}
   </section>
   <PreparePrivateApparelCosts/>
   {ordered.length>0&&<section style={{marginTop:20}}>
    <h2 style={{color:"#652C46"}}>Results — {found} price proposals, {held} held or incomplete</h2>
    <p>A supplier proposal is <strong>not</strong> retail/checkout approval.
     Missing exact shop costs require a private supplier cost record or a
     verified owner screenshot, never a guessed starting price.</p>
    <button type="button" style={button} onClick={exportReport}>Copy Private Report</button>
    {ordered.map(r=><article key={r.index} style={{
       background:"#FFF",border:"1px solid #DDD5CC",borderRadius:12,
       marginTop:12,padding:18}}>
      <h3 style={{margin:"0 0 6px",color:"#652C46"}}>{r.title}</h3>
      <p style={{margin:"0 0 10px",fontWeight:700}}>{r.status.replaceAll("_"," ")}</p>
      {r.error&&<p role="alert">{r.error}</p>}
      {(r.providersReviewed??[]).map((s,j)=><div key={s.providerId??j}
        style={{padding:"10px 0",borderTop:"1px solid #EAE0DD"}}>
        <strong>{s.providerName??"Supplier "+s.providerId}</strong>
        <span> — {s.status.replaceAll("_"," ")}</span>
        {s.reason&&<p>{s.reason}</p>}
        {(s.options??[]).map(v=><div key={v.variantId} style={{
          marginTop:9,padding:12,background:"#FAF6F8",borderRadius:8,fontSize:14}}>
           <div><strong>{v.option}</strong> (SKU {v.variantId})</div>
           <div>Manufacturing: {price(v.exactShopManufacturingCostCents)}</div>
           <div>Basic U.S. shipping: {price(v.usShippingCents)} ({v.shippingMethod})</div>
           {v.seasonalShippingAllowanceCents>0&&
            <div>Holiday surcharge allowance: {price(v.seasonalShippingAllowanceCents)}</div>}
           <div>Minimum proposed retail, shipping included:
            {" "}<strong>{price(v.proposedRetailCents)}</strong></div>
           <div>Modeled contribution: {price(v.modeledContributionCents)}</div>
           <div>{v.reason}</div>
          </div>)}
       </div>)}
    </article>)}
   </section>}
  </div>
 </main>;
}
