"use client";

import {useEffect,useState} from "react";
import {supabase} from "../../../lib/supabase";
import {PENDING_MERCH_PRICE_REVIEW} from "../../../lib/pending-merch-price-review";

type SupplierOption={
 variantId:number;option:string;printPosition:string;decorationMethod:string;
 usShippingCents:number;shippingMethod:string;
 exactShopManufacturingCostCents:number|null;
 proposedRetailCents:number|null;reason:string;
};
type ProviderReview={
 providerId:number;providerName?:string;country?:string;
 status:string;reason?:string;options?:SupplierOption[];
};
type Research={
 index:number;title:string;status:string;error?:string;
 providersReviewed?:ProviderReview[];alternateProviderResearch?:boolean;
};
type Quote={
 variantId:number;option:string;exactManufacturingCostCents:number|null;
 observedCostNotApprovedCents?:number|null;usShippingCents:number;
 proposedRetailCents:number|null;modeledContributionCents:number|null;
 diagnostic:string;
};
type Recovery={
 title:string;providerId:number;providerName?:string;status:string;
 error?:string;newPrivateRecordCreated?:boolean;
 verifiedOptions?:number;totalOptions?:number;
 variants?:Quote[];
};
const heldStyles=[0,2,3,4] as const;
const usd=(value:number|null|undefined)=>
 value===null||value===undefined?"not verified":
 "$"+(value/100).toFixed(2);
const buttonStyle={
 padding:"12px 16px",borderRadius:9,fontWeight:700 as const,
 border:"1px solid #B4C8D8",background:"#BFD3E3",
 color:"#342d36",cursor:"pointer" as const
};
export default function FrontOnlyCostRecovery(){
 const [research,setResearch]=useState<Research[]>([]);
 const [loading,setLoading]=useState(true);
 const [working,setWorking]=useState(false);
 const [message,setMessage]=useState(
   "Reading current Printify suppliers. This does not change anything.");
 const [recovery,setRecovery]=useState<Recovery[]>([]);
 const [copied,setCopied]=useState(false);

 useEffect(()=>{
   let mounted=true;
   async function inspect(){
     try{
       const {data:{session}}=await supabase.auth.getSession();
       if(!session?.access_token)throw Error(
         "Sign in as the NOVÉA owner to view private supplier costs.");
       const found:Research[]=[];
       for(const index of heldStyles){
         const item=PENDING_MERCH_PRICE_REVIEW[index];
         if(!mounted)return;
         setMessage("Researching verified U.S. providers: "+item.title);
         try{
           const response=await fetch(
             "/api/admin/pending-merch-price-review?index="+index+
             "&frontOnly=1",{
               headers:{Authorization:"Bearer "+session.access_token},
               cache:"no-store"
             });
           const result=await response.json() as Research;
           if(!response.ok)throw Error(result.error??"Supplier lookup unavailable.");
           found.push({
             ...result,index,title:item.title
           });
         }catch(error){
           found.push({index,title:item.title,
             status:"HOLD_READ_ONLY_RESEARCH",
             error:error instanceof Error?error.message:"Supplier unavailable."});
         }
         if(mounted)setResearch([...found]);
       }
       if(mounted)setMessage(
         "Read-only U.S.-provider research complete. Prices are NOT approved "+
         "until a new, front-only shop record is independently verified.");
     }catch(error){
       if(mounted)setMessage(error instanceof Error?error.message:
         "Private supplier access unavailable.");
     }finally{if(mounted)setLoading(false);}
   }
   void inspect();
   return ()=>{mounted=false;};
 },[]);

 const eligible=(row:Research)=>(
   row.providersReviewed??[]
 ).filter(p=>Number.isSafeInteger(p.providerId)&&p.providerId>0&&
   p.country==="US"&&p.status==="SUPPLIER_WITH_US_SHIPPING"&&
   (p.options?.length??0)>0);
 async function prepareClean(){
   if(working||loading||!research.length)return;
   const selected=research.map(row=>({
     index:row.index,title:row.title,providers:eligible(row).slice(0,4)
   }));
   const total=selected.reduce((n,x)=>n+x.providers.length,0);
   if(!total){
     setMessage("No qualified U.S.-address supplier with front printing and "+
       "verified U.S. shipping was found. Nothing was created.");
     return;
   }
   if(!window.confirm(
     "Create at most "+total+" NEW, HIDDEN DO NOT PRINT supplier-cost "+
     "record(s) for the four held clothing styles? "+
     "This uses only verified front-print areas and separately verified "+
     "U.S. providers. Existing neck-print records are NOT touched. "+
     "No public products, checkout, orders, payments or printing are created. "+
     "Results remain private proposals, NOT approved sale prices."
   ))return;
   setWorking(true);setRecovery([]);setCopied(false);
   try{
     const {data:{session}}=await supabase.auth.getSession();
     if(!session?.access_token)throw Error("Owner sign-in has expired.");
     const token=session.access_token;
     const reports:Recovery[]=[];
     // Each style gets its independently audited fixed provider first.
     // Only if it fails to verify all sampled options is the alternate tried.
     for(const row of selected){
       let complete=false;
       for(const provider of row.providers){
         setMessage("Verifying clean front-only printing: "+row.title+
           " / "+(provider.providerName??"Supplier "+provider.providerId));
         try{
           const response=await fetch("/api/admin/pending-merch-price-review",{
             method:"POST",cache:"no-store",
             headers:{Authorization:"Bearer "+token,
               "Content-Type":"application/json"},
             body:JSON.stringify({
               index:row.index,providerId:provider.providerId,
               confirmed:"create_fresh_front_only_private_cost_only"
             })
           });
           const report=await response.json() as Recovery;
           if(!response.ok)throw Error(report.error??report.status);
           reports.push({...report,title:row.title,
             providerId:provider.providerId,
             providerName:report.providerName??provider.providerName});
           if((report.verifiedOptions??0)>0&&
             report.verifiedOptions===report.totalOptions){
             complete=true;break;
           }
         }catch(error){
           reports.push({title:row.title,providerId:provider.providerId,
             providerName:provider.providerName,
             status:"HOLD_PROVIDER_REJECTED_FRESH_FRONT_ONLY",
             error:error instanceof Error?error.message:
               "Supplier would not verify a front-only print record."});
         }
         setRecovery([...reports]);
       }
       if(!row.providers.length){
         reports.push({title:row.title,providerId:0,
           status:"HOLD_NO_VERIFIED_US_FRONT_SUPPLIER",
           error:"No independently eligible provider and shipping combination."});
       }else if(!complete){
         // Cost remains on hold. Do not assume another provider is cheaper.
       }
       setRecovery([...reports]);
     }
     const full=heldStyles.filter(index=>{
       const title=PENDING_MERCH_PRICE_REVIEW[index].title;
       return reports.some(r=>r.title===title&&
         (r.verifiedOptions??0)>0&&r.verifiedOptions===r.totalOptions);
     }).length;
     setMessage("Fresh supplier verification: "+full+
       "/4 styles have complete front-only shop-cost proposals. "+
       (4-full)+" remain on HOLD. No customer checkout, order, "+
       "printing or public product changed.");
   }catch(error){
     setMessage(error instanceof Error?error.message:
       "Private quote recovery could not complete.");
   }finally{setWorking(false);}
 }
 function copyResult(){
   // An in-progress report omits suppliers still being checked.
   // The owner must see the result of all four garments first.
   if(working||loading||recovery.length===0)return;
   const lines=[
     "NOVÉA — FRESH FRONT-ONLY SUPPLIER COST REVIEW (PRIVATE)",
     message,
     ...recovery.flatMap(r=>[
       r.title+" | "+(r.providerName??"Provider "+r.providerId)+
       " | "+r.status+" | "+
       (r.error??((r.verifiedOptions??0)+"/"+(r.totalOptions??0)+
         " exact front-only costs verified")),
       ...(r.variants??[]).map(v=>v.option+
         ": exact one-sided cost "+usd(v.exactManufacturingCostCents)+
         ", included US shipping "+usd(v.usShippingCents)+
         ", NOT-APPROVED retail proposal "+usd(v.proposedRetailCents)+
         (v.proposedRetailCents===null?" — "+v.diagnostic:""))
     ]),
     "No old neck-print record modified. Nothing purchased, published or printed."
   ];
   void navigator.clipboard.writeText(lines.join("\n"))
     .then(()=>setCopied(true)).catch(()=>setCopied(false));
 }
 const complete=recovery.filter(r=>(r.verifiedOptions??0)>0&&
   r.verifiedOptions===r.totalOptions);
 return <section aria-label="Fresh front-only supplier cost recovery"
   style={{margin:"16px 0",padding:18,border:"2px solid #BFD3E3",
     borderRadius:12,background:"#F7FAFC",display:"grid",gap:12}}>
   <h3 style={{margin:0,color:"#493B43",fontSize:20}}>
     Fresh Front-Only Supplier Recovery — Four Held Styles
   </h3>
   <p style={{margin:0}}>
     <strong>A different approach:</strong> leave every old neck-print
     supplier record unchanged. NOVÉA checks the original fixed U.S.
     provider and up to three other providers for the same garment.
     A fresh unpublished cost-only record contains only the verified front
     position. Any extra neck print makes its cost HOLD, not approved.
   </p>
   <div style={{display:"grid",gap:8}}>
     {heldStyles.map(index=>{
       const title=PENDING_MERCH_PRICE_REVIEW[index].title;
       const row=research.find(x=>x.index===index);
       const providers=row?eligible(row):[];
       return <div key={title} style={{padding:12,background:"#FFF",
         border:"1px solid #DDD5CC",borderRadius:9,fontSize:14}}>
         <strong>{title}</strong>
         <div>{!row?"Looking up supplier options...":
           providers.length?
             providers.map(p=>(p.providerName??"Provider "+p.providerId)+
               " ("+(p.options?.length??0)+" front-print options; "+
               (p.options?.[0]?.shippingMethod??"US shipping")+" "+
               usd(p.options?.[0]?.usShippingCents)+")").join(" · "):
             "No verified U.S. front-only supplier for this exact garment: "+(
               (row.providersReviewed??[])
                 .filter(p=>p.status==="HOLD_NECK_PRINT_CAPABLE_SUPPLIER")
                 .map(p=>(p.providerName??"Supplier "+p.providerId)+
                   " adds/permits neck printing")
                 .slice(0,3).join("; ")||
               row.error||row.status.replaceAll("_"," "))}</div>
       </div>;
     })}
   </div>
   <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
     <button type="button" onClick={()=>void prepareClean()}
       disabled={loading||working||research.every(r=>eligible(r).length===0)}
       style={{...buttonStyle,opacity:loading||working?0.65:1}}>
       {working?"Checking fresh front-only shop costs...":
         "Recover 4 Front-Only Clothing Costs — No Purchase"}
     </button>
     {recovery.length>0&&<button type="button"
       disabled={working||loading}
       onClick={copyResult}
       style={{...buttonStyle,opacity:working||loading?0.6:1}}>
       {working?"Checking remaining suppliers…":
        copied?"Copied!":"Copy Complete Fresh Supplier Results"}
     </button>}
   </div>
   <p role="status" style={{margin:0,fontWeight:700}}>{message}</p>
   {recovery.length>0&&<div style={{display:"grid",gap:8}}>
     <strong>New, independently checked private shop records: {complete.length} complete</strong>
     {recovery.map((r,i)=><article key={r.title+":"+r.providerId+":"+i}
       style={{padding:12,borderRadius:9,background:"#FFF",
         border:"1px solid #DDD5CC",fontSize:14}}>
       <strong>{r.title} — {r.providerName??"Provider "+r.providerId}</strong>
       <div>{r.status.replaceAll("_"," ")}</div>
       {r.error&&<div style={{fontWeight:700}}>{r.error}</div>}
       {r.verifiedOptions!==undefined&&
         <div>{r.verifiedOptions}/{r.totalOptions} front-only cost options verified.</div>}
       {(r.variants??[]).map(v=><div key={v.variantId}
         style={{marginTop:5,paddingTop:5,borderTop:"1px solid #E9E2DD"}}>
         {v.option}: manufacturing {usd(v.exactManufacturingCostCents)},
         U.S. shipping {usd(v.usShippingCents)},
         private proposed retail {usd(v.proposedRetailCents)}
         {v.proposedRetailCents===null&&
           <div>HOLD: {v.diagnostic}</div>}
       </div>)}
     </article>)}
   </div>}
   <p style={{fontSize:13,margin:0}}>
     Private record creation does not authorize selling any SKU. Actual
     customer artwork, final prices, shipping, refunds and fulfillment
     must pass separate production checks. No Printful integration is changed.
   </p>
 </section>;
}
