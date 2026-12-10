"use client";

import {useState} from "react";
import {supabase} from "../../../lib/supabase";
import {PENDING_MERCH_PRICE_REVIEW} from "../../../lib/pending-merch-price-review";

type ReadOnlyQuote={
 title?:string;variantId?:number;option?:string;status?:string;reason?:string;
 exactManufacturingCostCents?:number;usShippingCents?:number;
 proposedRetailCents?:number;conservativeContributionCents?:number;
 printPositions?:string[];
 registrationSafe?:boolean;registeredStatus?:string;
 checkoutConfigPresent?:boolean;checkoutVariantAllowlisted?:boolean;
};
type SupplierOption={
 variantId:number;option:string;status:string;
 printPosition:string;decorationMethod?:string|null;printWidth?:number;printHeight?:number;
 exactShopManufacturingCostCents?:number|null;
 proposedRetailCents?:number|null;usShippingCents?:number;
 shippingMethod?:string;modeledContributionCents?:number|null;reason?:string;
};
type ApronAudit={
 status?:string;title?:string;providersReviewed?:Array<{
  providerId?:number;country?:string;status?:string;options?:SupplierOption[];
 }>;error?:string;
};
type Result={
 title:string;variantId:number;option:string;status:"PASS_QUOTE_ONLY"|"HOLD";
 cost?:number|null;shipping?:number|null;retail?:number|null;
 contribution?:number|null;reason:string;
};
const otherQuotes=[
 {title:"Sublimation Socks",id:45132},
 {title:"Classic Dad Cap",id:105372},
 {title:"Accessory Pouch w T-bottom",id:44526},
 {title:"Custom Pin Buttons",id:62070},
 {title:"Cushioned Crew Socks",id:71924},
 {title:"Poker Playing Cards",id:72763},
 {title:"Tablet Folio Case",id:111492}
] as const;
const apronQuotes=[
 {title:"Kitchen Apron",providerId:80,position:"front",decoration:"",ids:[397068]},
 {title:"Full-Length Apron",providerId:217,position:"front_dtf",decoration:"dtf",
  ids:[250676,250677,250678,250679,250680,250681,250682]},
 {title:"Waist Apron with Pockets",providerId:217,position:"front_pocket_dtf",decoration:"dtf",
  ids:[316169,316171,316173,316174,316175]}
] as const;
const ownerQuotedSamples:Record<number,{cost:number;shipping:number;retail:number}>={
 397068:{cost:1532,shipping:789,retail:2999},
 250676:{cost:1893,shipping:589,retail:3199},
 316169:{cost:1385,shipping:589,retail:2699}
};
const money=(c:number|null|undefined)=>
 typeof c==="number"&&Number.isFinite(c)?"$"+(c/100).toFixed(2):"Not verified";
const style={
 background:"#BFD3E3",border:"1px solid #A9C1D1",color:"#342d36",
 borderRadius:9,padding:"12px 17px",fontWeight:700 as const,cursor:"pointer"
};

export default function FullQuoteCheckoutReview(){
 const [running,setRunning]=useState(false);
 const [progress,setProgress]=useState("");
 const [rows,setRows]=useState<Result[]>([]);
 const [error,setError]=useState("");
 const [ran,setRan]=useState(false);
 const [registrationBusy,setRegistrationBusy]=useState(false);
 const [activationBusy,setActivationBusy]=useState(false);
 const [bulkBusy,setBulkBusy]=useState(false);
 const [bulkMessage,setBulkMessage]=useState("");
 const [bulkCopied,setBulkCopied]=useState(false);
 const [bulkResults,setBulkResults]=useState<Array<{
   title:string;status:string;variantIds?:number[];
   variants?:number;retailCents?:number;reason?:string
 }>>([]);
 const [activationStatus,setActivationStatus]=useState("");
 const [activationResults,setActivationResults]=useState<Array<{
  title:string;status:string;reason?:string;variants?:number
 }>>([]);
 async function activateQuotedStyles(){
  if(bulkBusy||activationBusy||running||costBusy||registrationBusy)return;
  if(!window.confirm(
    "Activate all ten previously quoted NOVÉA product styles for LIVE CUSTOMER "+
    "SALES when the verified supplier allows it? This checks every exact "+
    "manufacturing cost, U.S. shipping rate, and print location, then "+
    "registers ONLY the qualifying products as ACTIVE. Future customer "+
    "purchases may charge their own cards and enter NOVÉA's established "+
    "manual fulfillment workflow. This action creates no payments, "+
    "Printify orders, or manufacturing. Held styles and unsuitable "+
    "variants stay blocked. Continue?"
  ))return;
  setBulkBusy(true);setBulkCopied(false);setBulkResults([]);
  const completed:typeof bulkResults=[];
  const targets=[
    ...otherQuotes.map(v=>({title:v.title,isApron:false})),
    ...apronQuotes.map(v=>({title:v.title,isApron:true}))
  ];
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("Sign in as the NOVÉA owner first.");
   for(let i=0;i<targets.length;i++){
     const target=targets[i];
     setBulkMessage("Live seller registration "+(i+1)+"/10: "+target.title);
     try{
       const response=await fetch(target.isApron?
         "/api/admin/register-quoted-apron":
         "/api/admin/register-quoted-accessory",{
        method:"POST",cache:"no-store",
        headers:{Authorization:"Bearer "+session.access_token,
          "Content-Type":"application/json"},
        body:JSON.stringify({
         title:target.title,
         confirmed:target.isApron?
          "register_quoted_apron_after_exact_supplier_validation":
          "register_exact_quoted_accessory_for_retail"
        })
       });
       const result=await response.json() as {
         status?:string;title?:string;reason?:string;error?:string;
         variants?:number;retailCents?:number;variantId?:number
       };
       completed.push({title:target.title,
        status:response.ok&&result.title===target.title?
          result.status??"HOLD":"HOLD",
        reason:result.reason??result.error,
        variants:result.variants??(target.isApron?undefined:1),
        retailCents:result.retailCents});
     }catch(e){
       completed.push({title:target.title,status:"HOLD",
        reason:e instanceof Error?e.message:"Supplier activation unavailable."});
     }
     setBulkResults([...completed]);
   }
   const active=completed.filter(x=>[
    "ACTIVATED_SALE_GATED","ALREADY_ACTIVE_SALE_GATED",
    "REGISTERED_ACTIVE_SALE_GATED","ALREADY_REGISTERED_SALE_GATED"
   ].includes(x.status)).length;
   setBulkMessage(active+"/10 styles registered ACTIVE at their exact "+
     "owner-reviewed prices; "+(10-active)+
     " HOLD pending correction. Customer ordering remains subject to "+
     "per-variant live supplier availability and manual fulfillment checks.");
  }catch(e){
    setBulkMessage(e instanceof Error?e.message:"Owner activation unavailable.");
  }finally{setBulkBusy(false);}
 }
 function copyBulk(){
   void navigator.clipboard.writeText([
     "NOVÉA — LIVE RETAIL ACTIVATION OF TEN QUOTED PRODUCT STYLES",
     bulkMessage,
     ...bulkResults.map(x=>x.title+" | "+x.status+
       (x.variants?" | "+x.variants+" sample/approved options":"")+
       (x.retailCents?" | delivered retail "+money(x.retailCents):"")+
       (x.reason?" | HOLD reason: "+x.reason:"")),
     "Existing held products were not changed. No customer charges or supplier orders were created by owner registration."
   ].join("\n")).then(()=>setBulkCopied(true)).catch(()=>setBulkCopied(false));
 }
  async function registerAprons(){
  if(activationBusy||running||costBusy||registrationBusy)return;
  if(!window.confirm("REGISTER the three supplier-verified apron styles (13 exact options) as ACTIVE NOVÉA catalog records? This does not enable the separate checkout release, collect payments, create Printify orders, or begin manufacturing. Continue?"))return;
  setActivationBusy(true);setActivationResults([]);
  const results:typeof activationResults=[];
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("Sign in as the verified NOVÉA owner.");
   for(const title of ["Kitchen Apron","Full-Length Apron","Waist Apron with Pockets"]){
    setActivationStatus("Rechecking fixed supplier and registering "+title+"…");
    try{
     const response=await fetch("/api/admin/register-quoted-apron",{
      method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+session.access_token,
       "Content-Type":"application/json"},
      body:JSON.stringify({
       confirmed:"register_quoted_apron_after_exact_supplier_validation",
       title
      })
     });
     const data=await response.json() as{
      title?:string;status?:string;reason?:string;error?:string;variants?:number
     };
     results.push({title,status:response.ok&&data.title===title?
      data.status??"HOLD":"HOLD",reason:data.reason??data.error,
      variants:data.variants});
    }catch(e){
     results.push({title,status:"HOLD",
      reason:e instanceof Error?e.message:"Seller registration unavailable."});
    }
    setActivationResults([...results]);
   }
   const ok=results.filter(x=>x.status==="REGISTERED_ACTIVE_SALE_GATED"||
    x.status==="ALREADY_REGISTERED_SALE_GATED").length;
   setActivationStatus("Registration: "+ok+"/3 apron styles passed. "+
    "Each checkout still requires an active seller record and exact live supplier recheck.");
  }catch(e){
   setActivationStatus(e instanceof Error?e.message:"Registration unavailable.");
  }finally{setActivationBusy(false);}
 }
 function copyActivation(){
  void navigator.clipboard.writeText([
   "NOVÉA — THREE APRON STYLE REGISTRATION",
   new Date().toISOString(),
   "No payments, supplier orders or manufacturing created by this registration. Checkout requires exact live supplier verification.",
   ...activationResults.map(x=>x.title+" | "+x.status+
    " | "+(x.variants??"unknown")+" variants"+
    (x.reason?" | "+x.reason:""))
  ].join("\n"));
 }

 const [registrationStatus,setRegistrationStatus]=useState("");
 const [registrationRows,setRegistrationRows]=useState<Array<{
  title:string;variants:number;status:string;
  expectedStoredItemPriceCents:number|null;priceCustomerPaysCents:number|null;
 }>>([]);
 async function reviewRegistration(){
  if(registrationBusy||running||costBusy)return;
  setRegistrationBusy(true);setRegistrationStatus("");setRegistrationRows([]);
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("Sign in to NOVÉA Management as the owner.");
   const response=await fetch("/api/admin/private-quote-registration-readiness",{
    cache:"no-store",headers:{Authorization:"Bearer "+session.access_token}
   });
   const data=await response.json() as{
    error?:string;ownerOnly?:boolean;readOnly?:boolean;
    totalStyles?:number;totalVariants?:number;
    rows?:typeof registrationRows;checkoutReleaseEnabled?:boolean;
   };
   if(!response.ok||!data.ownerOnly||!data.readOnly||
     data.totalStyles!==10||data.totalVariants!==20||!Array.isArray(data.rows))
    throw Error(data.error??"Private seller registration details are unavailable.");
   setRegistrationRows(data.rows);
   setRegistrationStatus("Checked 10 styles / 20 quoted variants. "+
    (data.checkoutReleaseEnabled?"Retail release flag present.":"All new checkout remains blocked.")+
    " No products, payments or orders were created.");
  }catch(e){
   setRegistrationStatus(e instanceof Error?e.message:"Registration review unavailable.");
  }finally{setRegistrationBusy(false);}
 }
 function copyRegistration(){
  void navigator.clipboard.writeText([
   "NOVÉA — TEN STYLES / 20 VARIANTS — STORE REGISTRATION READINESS",
   new Date().toISOString(),"Read-only. No checkout, order or product registration.",
   ...registrationRows.map(x=>x.title+" | "+x.variants+" variants | "+x.status+
    " | Stored base "+money(x.expectedStoredItemPriceCents)+
    " | Retail with included US shipping "+money(x.priceCustomerPaysCents))
  ].join("\n"));
 }

 const [costBusy,setCostBusy]=useState(false);
 const [costProgress,setCostProgress]=useState("");
 const [colorQuoteRows,setColorQuoteRows]=useState<Array<{
  sku:number;title:string;status:string;cost:number|null;
  shipping:number|null;retail:number|null;error:string;
 }>>([]);

 async function quoteMissingApronColors(){
  if(costBusy||running)return;
  if(!window.confirm("Create or reuse up to 10 private, UNPUBLISHED Printify cost-only records for the missing apron colors? They will say DO NOT PRINT and will not be published, ordered, charged or manufactured. No retail prices will be activated."))return;
  setCostBusy(true);setCostProgress("");setColorQuoteRows([]);
  const missing=[
   {sku:250677,title:"Full-Length Apron — Hunter"},
   {sku:250678,title:"Full-Length Apron — Khaki"},
   {sku:250679,title:"Full-Length Apron — Faded Blue"},
   {sku:250680,title:"Full-Length Apron — Navy"},
   {sku:250681,title:"Full-Length Apron — Red"},
   {sku:250682,title:"Full-Length Apron — White"},
   {sku:316171,title:"Waist Apron — Navy"},
   {sku:316173,title:"Waist Apron — Red"},
   {sku:316174,title:"Waist Apron — Royal"},
   {sku:316175,title:"Waist Apron — Black"}
  ] as const;
  const collected:typeof colorQuoteRows=[];
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("Sign in to NOVÉA Management as the owner.");
   for(let n=0;n<missing.length;n++){
    const item=missing[n];
    setCostProgress("Retrieving exact supplier cost "+(n+1)+"/10: "+item.title);
    try{
     const res=await fetch("/api/admin/new-eight-private-cost",{
      method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+session.access_token,
       "Content-Type":"application/json"},
      body:JSON.stringify({
       confirmed:"prepare_eight_private_unpublished_costs_only",index:n+10
      })
     });
     const data=await res.json() as{
      title?:string;variantId?:number;status?:string;error?:string;
      exactManufacturingCostCents?:number|null;usShippingCents?:number|null;
      proposedRetailCents?:number|null
     };
     if(data.variantId!==undefined&&data.variantId!==item.sku)
      throw Error("Supplier returned a different SKU.");
     collected.push({sku:item.sku,title:item.title,
      status:res.ok?data.status??"HOLD":"HOLD",
      cost:data.exactManufacturingCostCents??null,
      shipping:data.usShippingCents??null,
      retail:data.proposedRetailCents??null,
      error:data.error??""});
    }catch(e){
     collected.push({sku:item.sku,title:item.title,status:"HOLD",
      cost:null,shipping:null,retail:null,
      error:e instanceof Error?e.message:"Quote unavailable"});
    }
    setColorQuoteRows([...collected]);
   }
   const valid=collected.filter(x=>x.status==="PRICE_PROPOSAL_READY_NOT_APPROVED").length;
   setCostProgress("Private quote review complete: "+valid+"/10 additional apron colors have exact costs. Use Verify All 20 Options to check supplier and checkout preflight. No payments or orders.");
  }catch(e){
   setCostProgress(e instanceof Error?e.message:"Owner-only cost audit unavailable.");
  }finally{setCostBusy(false);}
 }

 async function review(){
  if(running)return;
  setRunning(true);setRows([]);setError("");setRan(false);
  const collected:Result[]=[];
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session?.access_token)throw Error("Sign in to NOVÉA Management as the owner.");
   const headers={Authorization:"Bearer "+session.access_token};
   for(let i=0;i<otherQuotes.length;i++){
    const expected=otherQuotes[i];
    setProgress("Checking "+(i+1)+"/20: "+expected.title);
    try{
     const response=await fetch("/api/admin/validate-private-quote?index="+i,{
      headers,cache:"no-store"
     });
     const result=await response.json() as ReadOnlyQuote;
     const safe=response.ok&&result.status==="SUPPLIER_PASS_QUOTE_ONLY"&&
      result.registrationSafe===true&&result.checkoutConfigPresent===true&&
      result.variantId===expected.id&&result.title===expected.title;
     collected.push({
      title:expected.title,variantId:expected.id,option:result.option??"",
      status:safe?"PASS_QUOTE_ONLY":"HOLD",
      cost:result.exactManufacturingCostCents,
      shipping:result.usShippingCents,retail:result.proposedRetailCents,
      contribution:result.conservativeContributionCents,
      reason:safe?"Exact supplier quote, basic shipping, print layout, and checkout prerequisites passed. Activation still required.":
       result.reason??result.status??"Supplier/checkout checks incomplete."
     });
    }catch(err){
     collected.push({title:expected.title,variantId:expected.id,option:"",
      status:"HOLD",reason:err instanceof Error?err.message:"Audit unavailable."});
    }
    setRows([...collected]);
   }
   for(const apron of apronQuotes){
    const reviewIndex=PENDING_MERCH_PRICE_REVIEW.findIndex(p=>p.title===apron.title);
    setProgress("Checking all "+apron.ids.length+" colors of "+apron.title);
    let data:ApronAudit|null=null;
    let responseOK=false;
    if(reviewIndex>=0){
     try{
      const response=await fetch("/api/admin/pending-merch-price-review?index="+reviewIndex,{
       headers,cache:"no-store"
      });
      data=await response.json() as ApronAudit;
      responseOK=response.ok&&data.title===apron.title;
     }catch{/* A failed remote check must hold all options. */}
    }
    for(const id of apron.ids){
     const matching=(data?.providersReviewed??[])
      .filter(p=>p.providerId===apron.providerId&&p.country==="US")
      .flatMap(p=>p.options??[]).filter(x=>x.variantId===id);
     const option=matching.length===1?matching[0]:null;
     const retail=option?.proposedRetailCents??null;
     const cost=option?.exactShopManufacturingCostCents??null;
     const shipping=option?.usShippingCents??null;
     const fee=retail!==null?Math.ceil(retail*0.029)+30:null;
     const seasonal=Date.now()>=Date.UTC(2026,9,15)&&Date.now()<Date.UTC(2027,0,18)?40:0;
     const contribution=retail!==null&&cost!==null&&shipping!==null&&fee!==null
      ?retail-cost-shipping-fee-seasonal:null;
     const sample=ownerQuotedSamples[id];
     const valid=responseOK&&option?.status==="EXACT_COST_FOUND_PRICE_PROPOSAL_ONLY"&&
      option.printPosition===apron.position&&
      (apron.decoration===""||((option.decorationMethod??"").toLowerCase()===apron.decoration))&&
      Number.isSafeInteger(option.printWidth)&&(option.printWidth??0)>=100&&
      Number.isSafeInteger(option.printHeight)&&(option.printHeight??0)>=100&&
      cost!==null&&cost>0&&shipping!==null&&shipping>0&&
      retail!==null&&retail%100===99&&contribution!==null&&contribution>=500&&
      (!sample||(cost<=sample.cost&&shipping<=sample.shipping&&retail<=sample.retail));
     collected.push({
      title:apron.title,variantId:id,option:option?.option??"Supplier color not verified",
      status:valid?"PASS_QUOTE_ONLY":"HOLD",cost,shipping,retail,contribution,
      reason:valid?"Supplier cost, print placement and U.S. shipping passed; still needs exact editor/checkout activation.":
       option?.reason??data?.error??"Exact matching U.S. supplier cost, color, print method or margin not verified."
     });
     setRows([...collected]);
    }
   }
   setRan(true);
   setProgress("Read-only review finished: "+
    collected.filter(x=>x.status==="PASS_QUOTE_ONLY").length+
    "/20 variants passed supplier preflight. None were activated or charged.");
  }catch(e){
   setError(e instanceof Error?e.message:"Owner-only review unavailable.");
  }finally{setRunning(false);}
 }
 function copyApronQuotes(){
  const report=[
   "NOVÉA — TEN MISSING APRON COLOR SUPPLIER QUOTES",
   new Date().toISOString(),
   "Unpublished DO NOT PRINT records only. No orders, payments, or production.",
   ...colorQuoteRows.flatMap(x=>[
    x.title+" | SKU "+x.sku+" | "+x.status,
    "Exact manufacturing "+money(x.cost)+
      " | basic US shipping "+money(x.shipping)+
      " | proposed retail "+money(x.retail)+
      (x.error?" | Error: "+x.error:"")
   ])
  ].join("\n");
  void navigator.clipboard.writeText(report);
 }
 function copyResults(){
  const report=[
   "NOVÉA — SUPPLIER & CHECKOUT PREFLIGHT (READ ONLY)",
   new Date().toISOString(),
   "No customer payments, production, product activations or Printify orders.",
   ...rows.map(r=>[
    r.title+" — "+r.option+" — SKU "+r.variantId+" — "+r.status,
    "Manufacturing "+money(r.cost)+" | basic US shipping "+money(r.shipping)+
    " | proposed retail "+money(r.retail)+" | conservative modeled contribution "+money(r.contribution),
    "Reason: "+r.reason,""
   ].join("\n"))
  ].join("\n");
  void navigator.clipboard.writeText(report);
 }
 return <section id="complete-merch-preflight" style={{
  background:"white",border:"1px solid #DDD5CC",borderRadius:14,padding:20,
  marginBottom:18,display:"grid",gap:12
 }}>
  <h2 style={{margin:0,fontSize:21,color:"#652C46"}}>
   Live release — seven accessories and three apron styles
  </h2>
  <p style={{margin:0}}>
   These ten styles (20 fixed variants) have owner-reviewed prices and
   private supplier manufacturing-cost records. The single action below
   independently verifies each product with Printify and registers only
   the matching styles as ACTIVE NOVÉA seller listings. Customer checkout
   remains protected by present-day costs, printing, shipping, and the
   existing manual fulfillment workflow.
  </p>
  <button type="button" style={{...style,background:"#DDEBDD",
    borderColor:"#A6C5AF",opacity:bulkBusy?0.65:1}}
    disabled={bulkBusy||activationBusy||running||costBusy||registrationBusy}
    onClick={()=>void activateQuotedStyles()}>
    {bulkBusy?"Rechecking and activating qualified products...":
      "Activate All 10 Verified Styles for Customer Sale"}
  </button>
  {bulkMessage&&<p role="status" style={{margin:0,fontWeight:700}}>
    {bulkMessage}
  </p>}
  {bulkResults.length>0&&<>
    <button type="button" style={style} disabled={bulkBusy}
      onClick={copyBulk}>
      {bulkCopied?"Copied":"Copy Full Retail Activation Results"}
    </button>
    <div style={{display:"grid",gap:6,fontSize:13}}>
      {bulkResults.map(r=><p key={r.title} style={{margin:0}}>
        <strong>{r.title}</strong> — {r.status.replaceAll("_"," ")}
        {r.reason&&<span> · {r.reason}</span>}
      </p>)}
    </div>
  </>}
  <h3 style={{margin:0,fontSize:18,color:"#652C46"}}>
   Supplier and checkout preflight — 20 variants
  </h3>
  <p style={{margin:0}}>
   This checks the seven non-apron quotes plus 13 selected apron colors
   (including the three quoted apron options). It verifies live supplier
   information, private manufacturing records, U.S. shipping, and proposed margins.
   This check creates no payment, order, or production. It does not approve retail.
  </p>
  <p style={{margin:0}}>
   If any apron color fails its current exact manufacturing-cost check,
   the owner-only button below can recover that option's private,
   unpublished DO NOT PRINT supplier quote. Previously verified colors
   do not need new records, and customer checkout is never bypassed.
  </p>
  <button type="button" disabled={costBusy||running} style={{
   ...style,opacity:costBusy||running?0.65:1
  }} onClick={()=>void quoteMissingApronColors()}>
   {costBusy?"Retrieving 10 exact apron color costs…":
    "Verify 10 Missing Apron Color Costs — No Purchase"}
  </button>
  {costProgress&&<p role="status" style={{margin:0}}>{costProgress}</p>}
  {colorQuoteRows.length>0&&<button type="button" onClick={copyApronQuotes} style={style}>
   Copy 10 Apron Color Cost Quotes
  </button>}
  {colorQuoteRows.length>0&&<div style={{display:"grid",gap:5,fontSize:13}}>
   {colorQuoteRows.map(x=><p key={x.sku} style={{margin:0}}>
    <strong>{x.title}</strong> · SKU {x.sku} ·
    {x.status==="PRICE_PROPOSAL_READY_NOT_APPROVED"
     ?" Exact cost "+money(x.cost)+" · US shipping "+money(x.shipping)+
       " · private retail proposal "+money(x.retail)
     :" HOLD — "+(x.error||x.status)}
   </p>)}
  </div>}
  <button type="button" disabled={running||costBusy} style={{
   ...style,opacity:running||costBusy?0.65:1
  }} onClick={()=>void review()}>
   {running?"Checking suppliers and prices…":"Verify All 20 Options — No Purchase"}
  </button>
  <button type="button" disabled={registrationBusy||running||costBusy}
   style={{...style,opacity:registrationBusy||running||costBusy?0.65:1}}
   onClick={()=>void reviewRegistration()}>
   {registrationBusy?"Checking current store registration…":
    "Check 10 Product Registrations — No Purchase"}
  </button>
  {registrationStatus&&<p role="status" style={{margin:0}}>{registrationStatus}</p>}
  {registrationRows.length>0&&<>
   <button type="button" onClick={copyRegistration} style={style}>
    Copy Product Registration Readiness Report
   </button>
   <div style={{display:"grid",gap:6,fontSize:13}}>
    {registrationRows.map(x=><p key={x.title} style={{margin:0}}>
     <strong>{x.title}</strong> · {x.variants} variants ·
     {x.status.replace(/_/g," ")} · retail {money(x.priceCustomerPaysCents)}
    </p>)}
   </div>
  </>}
  <button type="button" disabled={activationBusy||registrationBusy||running||costBusy}
   style={{...style,opacity:activationBusy||registrationBusy||running||costBusy?0.65:1}}
   onClick={()=>void registerAprons()}>
   {activationBusy?"Registering verified apron styles…":
    "Register 3 Verified Apron Styles — No Purchase"}
  </button>
  {activationStatus&&<p role="status" style={{margin:0}}>{activationStatus}</p>}
  {activationResults.length>0&&<>
   <button type="button" onClick={copyActivation} style={style}>
    Copy Apron Registration Results
   </button>
   <div style={{fontSize:13,display:"grid",gap:6}}>
    {activationResults.map(x=><p style={{margin:0}} key={x.title}>
     <strong>{x.title}</strong> · {x.status.replace(/_/g," ")} {x.reason??""}
    </p>)}
   </div>
  </>}
  {progress&&<p role="status" style={{margin:0}}>{progress}</p>}
  {error&&<p role="alert" style={{margin:0,color:"#a33"}}>{error}</p>}
  {rows.length>0&&<>
   <button type="button" onClick={copyResults} style={style}>
    Copy Full Supplier and Checkout Preflight Report
   </button>
   <div style={{overflowX:"auto"}}>
    <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
     <thead><tr style={{borderBottom:"2px solid #B4C8D8",textAlign:"left"}}>
      <th style={{padding:7}}>Style / verified option</th>
      <th style={{padding:7}}>Manufacturing</th>
      <th style={{padding:7}}>US shipping</th>
      <th style={{padding:7}}>Retail proposal</th>
      <th style={{padding:7}}>Status</th>
     </tr></thead>
     <tbody>{rows.map(r=><tr key={r.variantId} style={{borderBottom:"1px solid #EEE"}}>
      <td style={{padding:7}}><strong>{r.title}</strong><br/>
       {r.option||"Option unavailable"} (SKU {r.variantId})</td>
      <td style={{padding:7}}>{money(r.cost)}</td>
      <td style={{padding:7}}>{money(r.shipping)}</td>
      <td style={{padding:7}}>{money(r.retail)}</td>
      <td style={{padding:7}}>
       <strong style={{color:r.status==="HOLD"?"#A33":"#355E43"}}>
        {r.status==="HOLD"?"HOLD":"Supplier preflight passed"}
       </strong>
       {r.status==="HOLD"&&<div style={{maxWidth:260}}>{r.reason}</div>}
      </td>
     </tr>)}</tbody>
    </table>
   </div>
  </>}
  {ran&&<p style={{margin:0,fontWeight:700,color:"#652C46"}}>
   This read-only supplier preflight creates no payments, orders or
   supplier manufacturing. Retail activation is managed separately above;
   every actual customer checkout still requires an active seller listing
   and a fresh exact-variant supplier, cost and shipping verification.
  </p>}
 </section>;
}
