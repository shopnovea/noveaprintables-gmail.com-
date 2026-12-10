"use client";
import {useState} from "react";
import {supabase} from "../../../lib/supabase";
import {PENDING_MERCH_PRICE_REVIEW} from "../../../lib/pending-merch-price-review";

type Alternative={
 replacementTitle:string;brand:string;model:string;
 blueprintId:number;providerId:number;providerName:string;country:string;
 variantId:number;option:string;frontPosition:string;decorationMethod:string;
 width:number;height:number;usShippingCents:number;shippingMethod:string;
 costVerified:boolean;retailApproved:boolean;sellable:boolean;
 note:string;
};
type Research={
 index:number;title:string;originalBlueprintId?:number;
 status:string;error?:string;candidatesInspected?:number;
 alternatives?:Alternative[];
};
const indexes=[0,2,3,4] as const;
const usd=(n:number)=>"$"+(n/100).toFixed(2);

export default function ReplacementGarmentResearch(){
 const [loading,setLoading]=useState(false);
 const [rows,setRows]=useState<Research[]>([]);
 const [progress,setProgress]=useState("");
 const [copied,setCopied]=useState(false);
 async function research(){
  if(loading)return;
  setLoading(true);setCopied(false);setRows([]);
  const reports:Research[]=[];
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("NOVÉA owner sign-in required.");
   for(const index of indexes){
    const title=PENDING_MERCH_PRICE_REVIEW[index]?.title??"Held garment";
    setProgress("Researching comparable front-only U.S. garment: "+title);
    try{
     const res=await fetch(
      "/api/admin/front-only-replacement-research?index="+index,{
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
   setProgress("Cross-blueprint replacement research: "+found+
    "/4 garments have one or more read-only supplier candidates. "+
    "None is approved for sale or priced. Original products are unchanged.");
  }catch(e){
   setProgress(e instanceof Error?e.message:"Cannot research supplier replacements.");
  }finally{setLoading(false);}
 }
 function copy(){
  const lines=[
   "NOVÉA — FRONT-ONLY REPLACEMENT GARMENTS (READ-ONLY / NOT FOR SALE)",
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
     " | exact manufacturing NOT VERIFIED | retail NOT APPROVED")
   ]),
   "The candidate garments may differ in fabric, style, brand and fit. "+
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
   identical. Exact manufacturing costs require a new private shop quote.
  </p>
  <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
   <button type="button" onClick={()=>void research()} disabled={loading}
    style={{padding:"11px 16px",background:"#BFD3E3",color:"#342d36",
      border:"1px solid #B4C8D8",borderRadius:9,
      cursor:loading?"wait":"pointer",fontWeight:700}}>
    {loading?"Checking replacement supplier catalog...":
      "Find 4 Front-Only Replacement Garments — No Purchase"}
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
  <p style={{margin:0,fontSize:13}}>
   No Printify products, customer checkout, manufacturing, payments or original
   supplier records are changed by this research.
  </p>
 </section>;
}
