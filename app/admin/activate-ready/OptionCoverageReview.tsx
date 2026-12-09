"use client";
import {useState} from "react";
import {supabase} from "../../../lib/supabase";

type Example={variantId:number;option:string;status:string};
type Row={
 title:string;blueprintId:number;providerId:number;status:string;
 catalogVariantCount:number|null;approvedVariantCount:number;
 additionalSupplierVariantCount:number|null;
 approvedNotAvailableCount:number|null;
 approvedNotAvailableIds?:number[];additionalSupplierExamples:Example[];
 reason?:string;
};
type Batch={
 readOnly:boolean;results:Row[];
 totalProviderStyleGroups:number;totalOwnerApprovedExactSkuRows:number;
 nextOffset:number|null;error?:string;
};
/** Owner-only read-only inventory coverage. Never registers or prices items. */
export default function OptionCoverageReview(){
 const [working,setWorking]=useState(false);
 const [rows,setRows]=useState<Row[]>([]);
 const [progress,setProgress]=useState("");
 const [finished,setFinished]=useState(false);
 const [fullCount,setFullCount]=useState(0);
 const [approvedCount,setApprovedCount]=useState(0);
 async function inspect(){
   if(working)return;
   setWorking(true);setRows([]);setFinished(false);
   setProgress("Signing in to review current supplier choices...");
   const report:Row[]=[];
   let totalGroups=0,totalApproved=0;
   try{
     const {data:{session}}=await supabase.auth.getSession();
     if(!session?.access_token)throw Error("Sign in as the NOVÉA owner.");
     let offset:number|null=0;
     while(offset!==null){
       setProgress("Comparing exact NOVÉA SKUs against Printify: "+
         report.length+(totalGroups?"/"+totalGroups:"")+" styles/providers.");
       const response=await fetch("/api/admin/product-option-coverage?offset="+offset,{
         headers:{Authorization:"Bearer "+session.access_token},
         cache:"no-store"
       });
       const body=await response.json() as Batch;
       if(!response.ok||body.readOnly!==true||
         !Array.isArray(body.results)||
         body.results.length<1)
         throw Error(body.error??"Supplier option coverage could not be checked.");
       totalGroups=body.totalProviderStyleGroups;
       totalApproved=body.totalOwnerApprovedExactSkuRows;
       report.push(...body.results);
       setRows([...report]);setFullCount(totalGroups);
       setApprovedCount(totalApproved);
       offset=body.nextOffset;
     }
     const additional=report.reduce((sum,r)=>sum+
       (r.additionalSupplierVariantCount??0),0);
     const problems=report.filter(r=>r.status==="CATALOG_UNAVAILABLE").length;
     setProgress("Reviewed "+report.length+
       " provider/style combinations and "+totalApproved+
       " already-approved exact SKUs. "+additional+
       " additional currently listed supplier variant(s) need "+
       "separate cost and retail verification. "+
       (problems?"Supplier lookups unavailable: "+problems+". ":"")+
       "No prices, products or checkout changed.");
   }catch(error){
     setProgress("Audit incomplete: "+(error instanceof Error?
       error.message:"Supplier lookup unavailable.")+
       " Existing approved merchandise remains unchanged.");
   }finally{setWorking(false);setFinished(true);}
 }
 const additional=rows.filter(r=>r.status==="ADDITIONAL_SUPPLIER_CHOICES_FOUND");
 const unavailable=rows.filter(r=>r.status==="CATALOG_UNAVAILABLE"||
   (r.approvedNotAvailableCount??0)>0);
 function copyReport(){
   const lines=[
     "NOVÉA — COMPLETE SUPPLIER VARIANT COVERAGE AUDIT (READ-ONLY)",
     progress,"",
     ...rows.flatMap(r=>[
       r.title+" | blueprint "+r.blueprintId+" / provider "+r.providerId+
       " | "+r.status+
       " | Printify available "+(r.catalogVariantCount??"not verified")+
       " | NOVÉA approved "+r.approvedVariantCount+
       " | additional "+(r.additionalSupplierVariantCount??"not verified"),
       ...(r.additionalSupplierExamples??[]).map(v=>
         "  BROWSE ONLY: "+v.option+" (supplier SKU "+v.variantId+")"),
       ...(r.reason?["  "+r.reason]:[])
     ]),
     "Nothing was purchased, manufactured, published or priced."
   ];
   void navigator.clipboard.writeText(lines.join("\n"));
 }
 return <section style={{margin:"28px 0 0",padding:18,borderRadius:12,
   border:"1px solid #D3C4CE",background:"#FFFDFB"}}>
   <h2 style={{fontSize:22,margin:"0 0 12px",color:"#652c46"}}>
     Review All Supplier Sizes, Colors, Shapes &amp; Quantities
   </h2>
   <p style={{lineHeight:1.6}}>
     Checks every approved NOVÉA product/provider pair against Printify's
     current catalog, not just the first three options displayed in the shop.
     This identifies additional available variants without selling them at
     invented prices. It is a private, read-only inventory audit.
   </p>
   <button type="button" onClick={()=>void inspect()} disabled={working}
     style={{padding:"12px 17px",fontWeight:700,background:"#BFD3E3",
       border:"1px solid #A3BBCE",borderRadius:8,color:"#342d36",
       cursor:working?"wait":"pointer"}}>
     {working?"Reviewing Supplier Options...":
       "Check All Product Options — No Purchase"}
   </button>
   <p role="status" style={{fontSize:14,fontWeight:700,margin:"14px 0"}}>
     {progress}
   </p>
   {rows.length>0&&<>
     <p style={{fontSize:14}}>
       <strong>{rows.length}/{fullCount}</strong> supplier/style
       comparisons checked · <strong>{approvedCount}</strong> exact NOVÉA
       configured SKUs across these approved groups.
     </p>
     <button type="button" onClick={copyReport}
       style={{padding:"9px 13px",border:"1px solid #B9A8B3",
         borderRadius:8,background:"#fff",cursor:"pointer"}}>
       Copy Full Supplier Options Report
     </button>
     <p style={{fontSize:14,marginTop:15}}>
       Product/provider groups with additional sizes or choices:
       <strong> {additional.length}</strong>. Supplier lookup problems or
       currently unavailable approved SKUs: <strong>{unavailable.length}</strong>.
     </p>
     <div style={{display:"grid",gap:8,maxHeight:520,overflowY:"auto"}}>
       {rows.map(row=><details key={row.title+":"+row.blueprintId+":"+row.providerId}
         style={{border:"1px solid #E0D8DE",padding:"10px 12px",
           borderRadius:8,background:"#fff"}}>
         <summary style={{cursor:"pointer",fontWeight:700}}>
           {row.title} — {row.additionalSupplierVariantCount===null?
             "Supplier catalog unavailable":
             row.additionalSupplierVariantCount===0?
             "All currently available variants already mapped":
             row.additionalSupplierVariantCount+" additional variants"}
         </summary>
         <p style={{fontSize:13,margin:"8px 0"}}>
           Blueprint {row.blueprintId}, fixed provider {row.providerId}.
           NOVÉA has {row.approvedVariantCount} configured SKU(s) for
           this provider; Printify currently lists {row.catalogVariantCount??"unknown"}.
           This is not a checkout or production authorization.
         </p>
         {row.reason&&<p style={{color:"#754859",fontSize:13}}>{row.reason}</p>}
         {(row.additionalSupplierExamples??[]).length>0&&<>
           <strong style={{fontSize:13}}>Additional Printify options (not priced for NOVÉA)</strong>
           <ul style={{fontSize:13,lineHeight:1.6}}>
             {row.additionalSupplierExamples.map(v=>
               <li key={v.variantId}>{v.option} — not yet orderable</li>)}
           </ul>
           {(row.additionalSupplierVariantCount??0)>row.additionalSupplierExamples.length&&
             <p style={{fontSize:13}}>
               Plus {(row.additionalSupplierVariantCount??0)-
                 row.additionalSupplierExamples.length} more in Printify.
               Copy the report for the complete reviewed counts.
             </p>}
         </>}
         {(row.approvedNotAvailableCount??0)>0&&<p style={{fontSize:13}}>
           {row.approvedNotAvailableCount} NOVÉA configured SKU(s)
           are not in this provider's current available catalog.
           They must not be sold until reverified.
         </p>}
       </details>)}
     </div>
     {finished&&<p style={{fontSize:13,lineHeight:1.5}}>
       Important: Printify may offer more choices through a DIFFERENT
       provider for the same product. That requires separate U.S. supplier
       shipping, artwork and exact-cost approval before NOVÉA can sell it.
     </p>}
   </>}
 </section>;
}
