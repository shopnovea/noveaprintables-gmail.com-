"use client";

import {useCallback,useEffect,useRef,useState} from "react";
import Link from "next/link";
import {supabase} from "../../../lib/supabase";
import {SIMPLE_PROFIT_MAKERS} from "../../../lib/simple-profit-makers";

type Proposal={retailCents:number;manufacturingCostCents:number;shippingCents:number;
 stripeFeeCents:number;seasonalAllowanceCents:number;contributionCents:number;contributionPercent:number};
type Audit={index:number;title:string;variantId?:number;productionCostCents?:number|null;
 basicUsShippingCents?:number;basicUsShippingMethod?:string;
 minimumRetail?:Proposal|null;recommendedRetail?:Proposal|null;status:string;
 holdReason?:string|null;error?:string};
type Active={available?:boolean;variantId?:number;itemPriceCents?:number;includedBasicUSShipping?:boolean};
type Activation={status?:string;error?:string;variantId?:number;retailCents?:number;
 title?:string;operation?:string;modeledContributionCents?:number};
const APPROVED_CANDLES=[
  {
    "title": "Scented Soy Candle",
    "variantId": 80301,
    "retailCents": 3199
  },
  {
    "title": "Amber Jar Candle",
    "variantId": 105841,
    "retailCents": 2599
  },
  {
    "title": "Black Lid Soy Candle",
    "variantId": 120593,
    "retailCents": 2699
  },
  {
    "title": "Coconut Apricot Candle",
    "variantId": 107587,
    "retailCents": 2499
  },
  {
    "title": "White Lid Soy Candle",
    "variantId": 74407,
    "retailCents": 2999
  },
  {
    "title": "Frosted Glass Candle",
    "variantId": 114648,
    "retailCents": 4099
  },
  {
    "title": "Large Soy Candle",
    "variantId": 76262,
    "retailCents": 3899
  },
  {
    "title": "Tin Candle",
    "variantId": 103124,
    "retailCents": 2399
  },
  {
    "title": "Glass Jar Candle",
    "variantId": 119914,
    "retailCents": 3599
  },
  {
    "title": "Soy Wax Jar Candle",
    "variantId": 147774,
    "retailCents": 2799
  },
  {
    "title": "Full-Glass Scented Candle",
    "variantId": 73689,
    "retailCents": 4699
  }
] as const;
const candleCatalog=SIMPLE_PROFIT_MAKERS.filter(p=>p.category==="Candles");
const money=(v:number|null|undefined)=>Number.isSafeInteger(v)&&v!==undefined&&v!==null?"$"+(v/100).toFixed(2):"—";
const prices=new Map<number,number>(APPROVED_CANDLES.map(p=>[p.variantId,p.retailCents]));

export default function CandlePricingReview(){
 const [audits,setAudits]=useState<Record<number,Audit>>({});
 const [live,setLive]=useState<Record<number,boolean>>({});
 const [liveChecked,setLiveChecked]=useState(false);
 const [working,setWorking]=useState(false);
 const [checking,setChecking]=useState(false);
 const [phase,setPhase]=useState("");
 const [error,setError]=useState("");
 const [held,setHeld]=useState<Record<number,string>>({});
 const workingRef=useRef(false);
 const getToken=useCallback(async()=>{
  const {data,error}=await supabase.auth.getSession();
  if(error||!data.session?.access_token)
   throw Error("Sign in as the NOVÉA owner to activate candle prices.");
  return data.session.access_token;
 },[]);

 const checkLive=useCallback(async()=>{
  setChecking(true);
  const flags:Record<number,boolean>={};
  // Keep requests bounded, and use the same server-side real-time
  // supplier and registration check actual customers use.
  try{
   for(let i=0;i<APPROVED_CANDLES.length;i+=3){
    const batch=APPROVED_CANDLES.slice(i,i+3);
    const results=await Promise.all(batch.map(async c=>{
     try{
      const res=await fetch("/api/merch-availability?variantId="+c.variantId,{cache:"no-store"});
      const data=await res.json() as Active;
      return {id:c.variantId,pass:res.ok&&data.available===true&&
        data.variantId===c.variantId&&data.itemPriceCents===c.retailCents&&
        data.includedBasicUSShipping===true};
     }catch{return {id:c.variantId,pass:false};}
    }));
    for(const entry of results)flags[entry.id]=entry.pass;
    setLive({...flags});
   }
  }finally{setLiveChecked(true);setChecking(false);}
 },[]);

 useEffect(()=>{void checkLive();},[checkLive]);

 async function activateAll(){
  if(workingRef.current)return;
  workingRef.current=true;setWorking(true);setError("");setHeld({});
  const failed:Record<number,string>={};
  let passed=0;
  try{
   const token=await getToken();
   for(let i=0;i<APPROVED_CANDLES.length;i++){
    const c=APPROVED_CANDLES[i];
    if(live[c.variantId]===true){passed++;continue;}
    setPhase("Registering "+(i+1)+" of "+APPROVED_CANDLES.length+": "+c.title);
    try{
     const res=await fetch("/api/admin/activate-candles",{
      method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({confirmed:"owner_activate_exact_shipped_candle",
       variantId:c.variantId,retailCents:c.retailCents})
     });
     const data=await res.json().catch(()=>null) as Activation|null;
     if(!res.ok||data?.status!=="ACTIVE_CHECKOUT_GATED_BY_LIVE_SUPPLIER_CHECK"||
        data?.variantId!==c.variantId||data?.retailCents!==c.retailCents)
      throw Error(data?.error??"Supplier or store verification did not approve this candle.");
     passed++;
     setLive(prev=>({...prev,[c.variantId]:true}));
    }catch(e){
     failed[c.variantId]=e instanceof Error?e.message:"Supplier review required.";
     setHeld({...failed});
    }
   }
   setPhase("Activation requests completed: "+passed+" of "+APPROVED_CANDLES.length+
     " registered or previously available."+
     (Object.keys(failed).length?" The held styles are listed below.":""));
  }catch(e){
   setError(e instanceof Error?e.message:"Owner registration request unavailable.");
  }finally{
   workingRef.current=false;setWorking(false);
   // Only reverify when at least one item changed, or none were held.
   // This step never makes a purchase or Printify order.
   if(passed>0)void checkLive();
  }
 }

 async function reviewReadOnly(){
  if(workingRef.current)return;
  workingRef.current=true;setWorking(true);setError("");
  try{
   const token=await getToken();
   let ok=0;
   for(let i=0;i<APPROVED_CANDLES.length;i++){
    const c=APPROVED_CANDLES[i];
    setPhase("Rechecking quote "+(i+1)+" of "+APPROVED_CANDLES.length+": "+c.title);
    try{
     const res=await fetch("/api/admin/candle-private-cost-review?index="+i,{
      headers:{Authorization:"Bearer "+token},cache:"no-store"});
     const data=await res.json().catch(()=>null) as Audit|null;
     const result=data&&typeof data.status==="string"?data:
       {index:i,title:c.title,status:"HOLD_AUDIT_UNAVAILABLE",
        error:"Supplier audit did not provide a current quote."};
     setAudits(prev=>({...prev,[i]:result}));
     if(res.ok&&result.recommendedRetail?.retailCents===c.retailCents)ok++;
    }catch(e){
     setAudits(prev=>({...prev,[i]:{
      index:i,title:c.title,status:"HOLD_AUDIT_UNAVAILABLE",
      error:e instanceof Error?e.message:"Supplier audit unavailable."
     }}));
    }
   }
   setPhase("Private quote review finished: "+ok+" match approved retail. "+
    "The activation action separately rechecks exact supplier costs.");
  }catch(e){setError(e instanceof Error?e.message:"Owner sign-in required.");}
  finally{workingRef.current=false;setWorking(false);}
 }
 const totalLive=APPROVED_CANDLES.filter(c=>live[c.variantId]===true).length;
 const allLive=totalLive===APPROVED_CANDLES.length;
 const hasMismatch=candleCatalog.length!==11||APPROVED_CANDLES.some(c=>
  candleCatalog.filter(p=>p.title===c.title&&p.variantId===c.variantId).length!==1);
 return <main style={{minHeight:"100vh",background:"#FCF5EB",color:"#3D3439",
  fontFamily:"Arial,sans-serif",padding:"28px 18px"}}>
    <p style={{margin:"0 0 12px"}}><a href="/admin" style={{color:"#652C46",fontWeight:700,textDecoration:"none"}}>← Back to Management</a></p>
  <section style={{maxWidth:1170,margin:"0 auto"}}>
   <p><Link href="/admin/supplier-pricing" style={{color:"#652C46"}}>
    Back to Supplier &amp; Pricing Review</Link></p>
   <h1 style={{fontSize:29,color:"#652C46",marginBottom:8}}>Candle retail prices &amp; live checkout</h1>
   <p style={{lineHeight:1.65,maxWidth:920}}>
    <strong>11 owner-approved candle styles</strong> from private Printify Free plan quotes.
    Each price includes the exact basic U.S. shipping allowance, estimated card processing
    and a $0.40 seasonal reserve, targeting at least <strong>$8 modeled contribution</strong>.
    No Premium discount is used. Refunds, marketing, taxes and other business costs are excluded.
   </p>
   <div style={{display:"flex",gap:12,flexWrap:"wrap",margin:"20px 0"}}>
    <button type="button" onClick={()=>void activateAll()}
      disabled={working||allLive||hasMismatch}
      style={{padding:"12px 17px",borderRadius:10,border:"1px solid #426B55",
       background:allLive?"#e3ede5":"#D9EBDE",color:"#234833",
       fontWeight:750,cursor:working?"wait":"pointer"}}>
      {working?"Checking candles…":allLive?"All 11 candles available for checkout":
       "Activate approved candle prices — all 11"}
    </button>
    <button type="button" onClick={()=>void checkLive()} disabled={checking||working}
      style={{padding:"12px 17px",borderRadius:10,border:"1px solid #68829D",
       background:"#BFD3E3",color:"#292E36",fontWeight:700}}>
      {checking?"Checking live availability…":"Refresh checkout status"}
    </button>
    <button type="button" onClick={()=>void reviewReadOnly()} disabled={working}
      style={{padding:"12px 17px",borderRadius:10,border:"1px solid #9B768B",
       background:"#EADCE5",color:"#452B3A",fontWeight:700}}>
      Recheck private costs — read only
    </button>
    <button type="button" disabled={Object.keys(audits).length===0||working}
      onClick={()=>void navigator.clipboard.writeText(JSON.stringify({
       reviewDate:new Date().toISOString(),candles:APPROVED_CANDLES.length,
       reports:Object.values(audits).sort((a,b)=>a.index-b.index)},null,2))}
      style={{padding:"12px 17px",borderRadius:10,border:"1px solid #C9B7B0",
       background:"white",color:"#3D3439",fontWeight:650}}>
      Copy private quote report
    </button>
   </div>
   <p aria-live="polite" style={{fontWeight:700}}>
    {liveChecked?totalLive+" of 11 currently eligible for live checkout.":
     "Checking current store registrations and supplier availability."}
    {checking?" Supplier checks running.":""}
   </p>
   {phase&&<p role="status" style={{lineHeight:1.55}}>{phase}</p>}
   {hasMismatch&&<p role="alert" style={{color:"#A02D45",fontWeight:700}}>
    Exact product catalog mapping changed. Candle release is blocked.</p>}
   {error&&<p role="alert" style={{color:"#A02D45",fontWeight:700}}>{error}</p>}
   {Object.keys(held).length>0&&<div style={{border:"1px solid #D6A7AE",
    background:"white",padding:14,borderRadius:10,marginBottom:14}}>
    <strong>Supplier holds — these styles were not activated:</strong>
    {APPROVED_CANDLES.filter(c=>held[c.variantId]).map(c=>
     <p key={c.variantId} style={{margin:"6px 0"}}>{c.title}: {held[c.variantId]}</p>)}
   </div>}
   <div style={{overflowX:"auto",background:"white",border:"1px solid #E7DCD5",borderRadius:12}}>
    <table style={{borderCollapse:"collapse",minWidth:940,width:"100%",fontSize:14}}>
     <thead><tr style={{textAlign:"left",background:"#EEE5D8"}}>
      {["Candle","Exact SKU","Retail with U.S. shipping","Private supplier cost",
       "Fresh supplier quote","Checkout status"].map(t=>
       <th key={t} style={{padding:12,borderBottom:"1px solid #CCBBAE"}}>{t}</th>)}
     </tr></thead>
     <tbody>{APPROVED_CANDLES.map((c,i)=>{
      const quote=audits[i];
      const quoteOK=quote?.status==="PRICE_PROPOSAL_READY_NOT_APPROVED"&&
        quote.recommendedRetail?.retailCents===c.retailCents;
      return <tr key={c.variantId}>
       <td style={{padding:12,borderBottom:"1px solid #ECE4DD",fontWeight:700}}>{c.title}</td>
       <td style={{padding:12,borderBottom:"1px solid #ECE4DD"}}>{c.variantId}</td>
       <td style={{padding:12,borderBottom:"1px solid #ECE4DD",fontWeight:700}}>{money(prices.get(c.variantId))}</td>
       <td style={{padding:12,borderBottom:"1px solid #ECE4DD"}}>
        {quote?money(quote.productionCostCents):"Prior private quote saved"}</td>
       <td style={{padding:12,borderBottom:"1px solid #ECE4DD"}}>
        {!quote?"Verified in Dec. 10 report":quoteOK?"Price matches":
         <span style={{color:"#9F2444"}}>{quote.error??quote.holdReason??"Review quote"}</span>}</td>
       <td style={{padding:12,borderBottom:"1px solid #ECE4DD",fontWeight:650,
        color:live[c.variantId]?"#39704E":"#7B5167"}}>
        {live[c.variantId]?"ACTIVE · Checkout verified":
         !liveChecked?"Checking":held[c.variantId]?"HOLD · Supplier review":
         "Not currently available for checkout"}</td>
      </tr>;
     })}</tbody>
    </table>
   </div>
   <p style={{lineHeight:1.65,fontWeight:650,marginTop:18}}>
    Activation only updates the matching NOVÉA product registrations after fresh exact
    U.S. supplier, manufacturing cost, printed layout and basic shipping verification.
    Every subsequent checkout repeats the supplier checks. No purchase, Printify order,
    Printify catalog publication or manufacturing is triggered by these buttons.
   </p>
  </section>
 </main>;
}
