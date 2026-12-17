"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {supabase} from "../../../lib/supabase";
import {NOV_PUBLIC_288_STYLES} from "../../../lib/nov-public-288-styles";
import {NOV_FIVE_DOLLAR_PRICE_QUOTES} from "../../../lib/nov-archived-288-prices";
import {NOV_PUBLIC_PRICE_BENCHMARKS} from "../../../lib/nov-public-price-benchmarks";
import {NOV_OWNER_AUDIT_STYLE_QUOTES,NOV_OWNER_AUDIT_UNMATCHED,NOV_OWNER_AUDIT_HELD} from "../../../lib/nov-owner-audit-price-summaries";

type Sample={variantId:number;option:string;manufacturingCostCents:number;
  basicUSShippingCents:number;proposedRetailCents:number;
  modeledContributionCents:number};
type PrivatePrice={blueprintId:number;status:string;samples?:Sample[]};
type SyncedSnapshot={items:Array<{blueprintId:number;title:string;category:string;image:string}>;
  priceReviews:Record<string,PrivatePrice>;quotedStyles:number;quotedOptions:number;
  savedAt:string;checkoutApproved:false};
type DailyPriceReport={
  kind:"NOVEA_DAILY_FIXED_PRICE_CHECK";startedAt:string;finishedAt:string;status:string;
  hasExactSupplierSnapshot:boolean;stylesWithExactRecords:number;stylesChecked:number;
  stylesFailed:number;stylesNotChecked:number;optionsChecked:number;
  stylesMissingExactProposal?:number;
  pendingExactStyles?:Array<{title:string;status:string}>;
  optionsOK:number;optionsFlagged:number;customerPricesChanged:number;productsRemoved:number;
  issues:Array<{title:string;option:string;reason:string;fixedRetailCents:number}>
};
type ExistingRow={title:string;variantId:number;option:string;
  currentCents:number;proposedCents:number;costCents:number;
  shippingCents:number;reserveCents:number;contributionCents:number;
  deltaCents:number};
type ExistingStyle={title:string;variantCount:number;currentFromCents:number;
  proposedFromCents:number;maximumPossibleReductionCents:number;
  status:string;variants:ExistingRow[]};
type ExistingReview={readOnly:true;targetContributionCents:500;
  existingShopCatalogStyles:number;newBrowseStyles:number;
  expectedTotalCatalogStyles:number;existingStylesWithCostBasedProposals:number;
  conflictedVariantIds:number[];styles:ExistingStyle[]};

const target=500, seasonal=100;
const savedKey="novea_private_288_exact_cost_20261212";
function validCents(n:unknown,min=0):n is number{
  return typeof n==="number"&&Number.isSafeInteger(n)&&n>=min;
}
function dollars(cents:number){return "$"+(cents/100).toFixed(2);}
function fixedProposal(cost:number,shipping:number){
  if(!validCents(cost,1)||!validCents(shipping))return null;
  for(let i=1;i<=500;i++){
    const retail=i*100-1;
    const card=Math.ceil(retail*.029)+30;
    const contribution=retail-cost-shipping-card-seasonal;
    if(contribution>=target)return {retail,contribution,card};
  }
  return null;
}
type NewRow={blueprintId:number;title:string;category:string;
  status:"Owner audit proposal"|"Cost-based proposal"|"Public planning estimate"|"Exact cost needed";variantCount:number;
  fixedFromCents:number|null;contributionCents:number|null;
  sampleCostCents:number|null;sampleShippingCents:number|null};
const historicQuoteById=new Map(NOV_FIVE_DOLLAR_PRICE_QUOTES.map(q=>[q.blueprintId,q]));
const ownerAuditById=new Map(NOV_OWNER_AUDIT_STYLE_QUOTES.map(q=>[q.blueprintId,q]));
const publicBenchmarksById=new Map(NOV_PUBLIC_PRICE_BENCHMARKS.map(q=>[q.blueprintId,q]));
function privateRows(shared?:Record<string,PrivatePrice>):NewRow[]{
  let saved:Record<string,PrivatePrice>={};
  try{
    const raw=window.localStorage.getItem(savedKey);
    if(raw){
      const parsed=JSON.parse(raw);
      if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed))saved=parsed;
    }
  }catch{/* No local private price reports in this browser. */}
  if(shared&&Object.keys(shared).length)saved=shared;
  return NOV_PUBLIC_288_STYLES.map(p=>{
    const report=saved[String(p.blueprintId)];
    // Saved exact-cost quotes take precedence. If the browser lost its local
    // records, the dated supplier-audit summary still supplies a conservative
    // $5-target preliminary quote. It never authorizes customer checkout.
    const historic=historicQuoteById.get(p.blueprintId);
    const ownerQuote=ownerAuditById.get(p.blueprintId);
    const benchmark=publicBenchmarksById.get(p.blueprintId);
    const benchmarkPrice=benchmark?fixedProposal(
      benchmark.startingProductionCents,benchmark.startingUSShippingCents):null;
    const quotes=(report?.samples??[]).flatMap(s=>{
      if(!validCents(s?.manufacturingCostCents,1)||
         !validCents(s?.basicUSShippingCents))return [];
      const priced=fixedProposal(s.manufacturingCostCents,s.basicUSShippingCents);
      return priced?[{...priced,cost:s.manufacturingCostCents,
        shipping:s.basicUSShippingCents}]:[];
    });
    quotes.sort((a,b)=>a.retail-b.retail);
    return {
      blueprintId:p.blueprintId,title:p.title,category:p.category,
      status:quotes.length?"Cost-based proposal" as const:
        ownerQuote?"Owner audit proposal" as const:
        historic?"Cost-based proposal" as const:
        benchmarkPrice?"Public planning estimate" as const:"Exact cost needed" as const,
      variantCount:quotes.length||ownerQuote?.quotedSkuCount||historic?.quotedSkuCount||0,
      fixedFromCents:quotes[0]?.retail??ownerQuote?.retailCents??historic?.retailCents??benchmarkPrice?.retail??null,
      contributionCents:quotes[0]?.contribution??(ownerQuote||historic?null:benchmarkPrice?.contribution??null),
      sampleCostCents:quotes[0]?.cost??(ownerQuote||historic?null:benchmark?.startingProductionCents??null),
      sampleShippingCents:quotes[0]?.shipping??(ownerQuote||historic?null:benchmark?.startingUSShippingCents??null)
    };
  });
}
export default function FixedPriceReviewPage(){
  const [newRows,setNewRows]=useState<NewRow[]>([]);
  const [existing,setExisting]=useState<ExistingReview|null>(null);
  const [synced,setSynced]=useState<SyncedSnapshot|null>(null);
  const [dailyReport,setDailyReport]=useState<DailyPriceReport|null>(null);
  const [dailyStatus,setDailyStatus]=useState("First daily check has not run yet.");
  const [authMessage,setAuthMessage]=useState("Checking owner pricing records…");
  const [term,setTerm]=useState("");
  const [scope,setScope]=useState("all");
  const [status,setStatus]=useState("all");
  useEffect(()=>{
    setNewRows(privateRows());
    let active=true;
    (async()=>{
      try{
        const {data,error}=await supabase.auth.getSession();
        if(error||!data.session?.access_token)throw Error("Sign in as NOVÉA owner in this browser to review existing approved supplier costs.");
        const ownerHeaders={Authorization:"Bearer "+data.session.access_token};
        const [response,syncedResponse,dailyResponse]=await Promise.all([
          fetch("/api/admin/fixed-price-review",{headers:ownerHeaders,cache:"no-store"}),
          fetch("/api/admin/expansion-price-sync",{headers:ownerHeaders,cache:"no-store"}),
          fetch("/api/admin/daily-price-report",{headers:ownerHeaders,cache:"no-store"})
        ]);
        if(dailyResponse.ok){
          const result=await dailyResponse.json();
          if(active&&result.hasReport&&result.report){
            setDailyReport(result.report as DailyPriceReport);
            setDailyStatus("");
          }else if(active&&typeof result.message==="string"){
            setDailyStatus(result.message);
          }
        }
        if(syncedResponse.ok){
          const snapshot=await syncedResponse.json();
          if(snapshot.saved&&snapshot.quoteData&&active){
            const rows=snapshot.quoteData as SyncedSnapshot;
            setSynced(rows);
            setNewRows(privateRows(rows.priceReviews));
          }
        }
        const dataJson=await response.json();
        if(!response.ok||dataJson.readOnly!==true)
          throw Error(dataJson.error??"Existing fixed-price comparisons could not be loaded.");
        if(!active)return;
        setExisting(dataJson as ExistingReview);
        setAuthMessage("");
      }catch(e){
        if(active)setAuthMessage(e instanceof Error?e.message:"Owner price review unavailable.");
      }
    })();
    return()=>{active=false;};
  },[]);
  const [searchingNew,setSearchingNew]=useState(false);
  const [newSearchMessage,setNewSearchMessage]=useState("");
  const [newCandidates,setNewCandidates]=useState<Array<{blueprintId:number;title:string;category:string;brand:string;image:string}>>([]);
  const [reviewingNew,setReviewingNew]=useState(false);
  const [newReviews,setNewReviews]=useState<Array<{title:string;status:string;reason?:string;samples?:Sample[]}>>([]);
  async function register106(){
    if(reviewingNew)return;
    setReviewingNew(true);
    try{
      const quotes=JSON.parse(localStorage.getItem("novea_500_candidate_review_v1")||"[]").filter((q:any)=>q.status==="PRICE_PROPOSAL_READY");
      if(quotes.length!==106)throw Error("Expected 106 saved quotes.");
      const {data}=await supabase.auth.getSession();
      if(!data.session)throw Error("Owner sign-in required.");
      const headers={Authorization:"Bearer "+data.session.access_token,"Content-Type":"application/json"};
      setNewSearchMessage("Registering saved prices — loading product metadata only…");
      const response=await fetch("/api/admin/expansion-288?reserves=1",{headers,cache:"no-store"});
      if(!response.ok)throw Error("Product metadata unavailable.");
      const catalog=await response.json();
      const items=quotes.map((q:any)=>{const p=catalog.items.find((p:any)=>p.blueprintId===q.blueprintId&&p.title===q.title);if(!p)throw Error("Missing metadata: "+q.title);return p;});
      const audits=Object.fromEntries(quotes.map((q:any)=>[q.blueprintId,{blueprintId:q.blueprintId,status:"PROVIDER_IDENTIFIED",usProviderId:q.providerId,usProviderName:q.providerName}]));
      const priceReviews=Object.fromEntries(quotes.map((q:any)=>[q.blueprintId,q]));
      const result=await fetch("/api/admin/expansion-106-register",{method:"POST",headers,body:JSON.stringify({items,audits,priceReviews})});
      const report=await result.json();
      if(!result.ok)throw Error(report.error||"Registration failed.");
      setNewSearchMessage(JSON.stringify(report));
    }catch(e){setNewSearchMessage(e instanceof Error?e.message:"Registration failed.");}
    finally{setReviewingNew(false);}
  }
  async function reviewSelectedNew(){
    if(reviewingNew)return;
    setReviewingNew(true);
    try{
      const {data}=await supabase.auth.getSession();
      if(!data.session?.access_token)throw Error("Owner sign-in required.");
      const headers={Authorization:"Bearer "+data.session.access_token,"Content-Type":"application/json"};
      const preferred=new Set(["Cotton Throw Pillow","Custom Shape Mat","Custom Shaped Pillows","Crushed Velvet Blanket","Faux Fur Blanket","Hooded Sherpa Fleece Blanket","Outdoor Rug","Outdoor Pillows","Picnic Blanket","Satin Pillowcase","Woven Wall Tapestry","Wall Clock","Comforter","Cotton Duvet Cover","Fitted Sheet (AOP)","Felt Storage Box","Laundry Bag","Christmas Tree Skirts","Tufted Floor Pillow, Round","Custom Shape Night Light (UV)","Clear Stadium Backpack","Clutch Bag","Commuter Backpack","Convertible Tote","Crossbody Backpack","Duffel Bag","Faux Leather Travel Bag","Handwoven Straw Bag","Holographic Makeup Bag","Leather Toiletry Bag","Luggage Cover","Luggage Tag","Multifunctional Diaper Backpack","Travel Belt Bag","Waterproof Travel Bag","Napkins, 4-set","Oven Mitts","PLA Bento Box with Band and Utensils","Quilted Placemat","Tablecloth","Waffle Weave Kitchen Hand Towel","Heart-Shaped Mug","Frosted Glass Coffee Mug, 11oz","Jumbo Mug, 20oz","Latte Mug","Plastic Tumbler with Straw","Thermos Food Jar, 25oz","Adult Santa Barbara Zip Hoodie","All-American Pocket Tee","Athletic Joggers (AOP)","Bomber Jacket","Champion Sweatshirt","Denim Jacket","Easy Care Sweater Vest","Easy Care V-Neck Sweater","Classic Organic Tee","Classic Oversized Tee","Cloud Tie-Dye Sweatpant","Champion Women's Heritage Cropped T-Shirt","Women's Concept Stretch Button-Front Cardigan","Women's Long Sleeve Button-Front Blouse","Women's Micro Rib Raglan Baby Tee","Athletic Long Shorts (AOP)","Men's Classic Sneakers","Flip Flops","Organic Rib Baby Tee","Soft Fleece Baby Blanket","Toddler Full-Zip Fleece Hoodie","Youth Hooded Towel","Youth Joggers (AOP)","Youth Leggings (AOP)","Youth Removable-Strap Sandals","Kid's EVA Foam Clogs (AOP)","Youth Sponge Fleece Crewneck Sweatshirt","Minky Sleeping Bag","Magnetic Powerbank","UV Phone Sanitizer and Wireless Charging Pad","Blackwater Outdoor Bluetooth Speaker","Kindle Case","Clear MacBook Cases","Compact Travel Mirror","Double Zipper Jewelry Box","Semi-Automatic Foldable Umbrella","Custom Cut Photo Pendant","Custom Shape Metal Pin","Porcelain Magnet, Square","Double-Sided Keychain Charm","Car Air Freshener","Car Seat Covers","Car Sun Shades","Car Steering Wheel Cover","License Plate","License Plate Frame","Golf Ball Marker","Coloring Book","Board Book","Wirobound Softcover Notebook, A5","Business Card Holder","Business Cards","Fine Art Postcards","Ceramic Photo Tile","Custom Metal Signs","Custom Cut Standee","Free-Standing Wooden Decor","Mahjong Mat","Gallery Board with Stand"]);
      preferred.delete("Oven Mitts");
      preferred.delete("Custom Cut Photo Pendant");
      preferred.add("Hockey Puck");
      preferred.add("Hanging Toiletry Kit");
      const selected=newCandidates.filter(p=>preferred.has(p.title));
      const key="novea_500_candidate_review_v1";
      let results:typeof newReviews=[];
      try{results=JSON.parse(localStorage.getItem(key)||"[]");if(!Array.isArray(results))results=[];}catch{results=[];}
      results=results.filter(r=>r.status==="PRICE_PROPOSAL_READY"&&preferred.has(r.title));
      const completed=new Set(results.map(r=>r.title));
      setNewReviews(results);
      const pending=selected.filter(p=>!completed.has(p.title));
      for(let i=0;i<pending.length;i+=2){
        const batch=pending.slice(i,i+2);
        setNewSearchMessage("Checking "+batch.map(p=>p.title).join(" / ")+" · "+results.length+" of "+selected.length);
        const d=await fetch("/api/admin/expansion-288",{method:"POST",headers,body:JSON.stringify({ids:batch.map(p=>p.blueprintId),international:true,deep:true})});
        if(!d.ok)throw Error("Supplier lookup interrupted; resume using the same button.");
        const auditData=await d.json();
        const audits=auditData.reviewed??[];
        const items=batch.flatMap(p=>{const a=audits.find((a:{blueprintId:number})=>a.blueprintId===p.blueprintId);return a?.usProviderId?[{blueprintId:p.blueprintId,providerId:a.usProviderId,title:p.title}]:[];});
        let quotes:Array<{blueprintId:number;title:string;status:string;reason?:string;samples?:Sample[]}>=[];
        if(items.length){
          const c=await fetch("/api/admin/expansion-288-prepare-costs",{method:"POST",headers,body:JSON.stringify({confirmed:"prepare_private_unpublished_shop_costs_only",international:true,items})});
          if(!c.ok)throw Error("Cost lookup interrupted; resume using the same button.");
          quotes=(await c.json()).results??[];
        }
        for(const p of batch){
          const q=quotes.find(q=>q.blueprintId===p.blueprintId);
          const a=audits.find((a:{blueprintId:number})=>a.blueprintId===p.blueprintId);
          results.push(q?{...q,title:p.title}:{title:p.title,status:a?.status??"HOLD",reason:a?.reason??"No supplier result",samples:[]});
        }
        localStorage.setItem(key,JSON.stringify(results));setNewReviews([...results]);
        if(i+2<pending.length)await new Promise(resolve=>setTimeout(resolve,3000));
      }
      setNewSearchMessage(results.filter(r=>r.status==="PRICE_PROPOSAL_READY").length+" exact cost proposals; "+results.length+" reviewed. No products activated.");
    }catch(e){setNewSearchMessage(e instanceof Error?e.message:"Review interrupted.");}
    finally{setReviewingNew(false);}
  }
  async function findNewProducts(){
    if(searchingNew)return;
    setSearchingNew(true);setNewSearchMessage("Searching connected Printify catalog…");
    try{
      const {data}=await supabase.auth.getSession();
      if(!data.session?.access_token)throw Error("Sign in as NOVÉA owner first.");
      const [reserveResponse,catalogResponse]=await Promise.all([
        fetch("/api/admin/expansion-288?reserves=1",{headers:{Authorization:"Bearer "+data.session.access_token},cache:"no-store"}),
        fetch("/api/expansion-catalog",{cache:"no-store"})
      ]);
      if(!reserveResponse.ok||!catalogResponse.ok)throw Error("Catalog search unavailable; existing products unchanged.");
      const reserve=await reserveResponse.json(),catalog=await catalogResponse.json();
      if(!Array.isArray(reserve.items)||!Array.isArray(catalog.items)||!catalog.exactSupplierSnapshotAvailable)throw Error("Complete existing catalog records unavailable; cannot safely deduplicate.");
      const normalize=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      const current=[...NOV_PUBLIC_288_STYLES,...catalog.items,...(synced?.items??[])];
      const ids=new Set(current.map(p=>p.blueprintId));
      const names=new Set([...current.map(p=>normalize(p.title)),...(existing?.styles??[]).map(p=>normalize(p.title))]);
      const candidates:typeof newCandidates=[];
      for(const p of reserve.items){
        if(!Number.isSafeInteger(p.blueprintId)||typeof p.title!=="string"||ids.has(p.blueprintId)||names.has(normalize(p.title)))continue;
        ids.add(p.blueprintId);names.add(normalize(p.title));candidates.push(p);
      }
      setNewCandidates(candidates);
      setNewSearchMessage(candidates.length+" distinct reserve candidates found. Target: 106 new sellable styles. Supplier costs, options and checkout still require verification.");
    }catch(e){setNewSearchMessage(e instanceof Error?e.message:"Search failed.");}
    finally{setSearchingNew(false);}
  }
  const [finding,setFinding]=useState(false);
  const [findMessage,setFindMessage]=useState("");
  const [foundReports,setFoundReports]=useState<Record<string,PrivatePrice & {reason?:string}>>({});
  async function findMissing(){
    if(finding)return;
    setFinding(true);
    const reports={...foundReports};
    try{
      const todo=newRows.filter(p=>p.fixedFromCents===null&&!reports[String(p.blueprintId)]?.samples?.length);
      async function call(path:string,body:object){
        const {data}=await supabase.auth.getSession();
        if(!data.session?.access_token)throw Error("Sign in as owner first.");
        const response=await fetch(path,{method:"POST",headers:{Authorization:"Bearer "+data.session.access_token,"Content-Type":"application/json"},body:JSON.stringify(body)});
        const result=await response.json();
        if(!response.ok)throw Error(result.error??"Supplier request failed");
        return result;
      }
      for(let n=0;n<todo.length;n++){
        const p=todo[n];
        setFindMessage("Checking "+(n+1)+"/"+todo.length+" — "+p.title);
        const audit=await call("/api/admin/expansion-288",{ids:[p.blueprintId],deep:true,international:true});
        const a=audit.reviewed?.[0];
        if(a?.blueprintId!==p.blueprintId)throw Error("Unexpected supplier identity");
        if(a.status!=="US_PROVIDER_IDENTIFIED"&&a.status!=="PROVIDER_IDENTIFIED"){
          reports[String(p.blueprintId)]={blueprintId:p.blueprintId,status:a.status,reason:a.reason};
        }else{
          const result=await call("/api/admin/expansion-288-costs",{items:[{blueprintId:p.blueprintId,providerId:a.usProviderId,title:p.title}],international:true});
          const row=result.results?.[0];
          if(row?.blueprintId!==p.blueprintId)throw Error("Unexpected price identity");
          reports[String(p.blueprintId)]=row;
        }
        setFoundReports({...reports});
        if(n+1<todo.length)await new Promise(resolve=>setTimeout(resolve,12000));
      }
      setFindMessage("Review complete. "+Object.values(reports).filter(r=>r.samples?.length).length+" exact quotes found. Existing prices unchanged.");
    }catch(e){setFindMessage(e instanceof Error?e.message:"Supplier review interrupted.");}
    finally{setFinding(false);}
  }
  const [checkingAll,setCheckingAll]=useState(false);
  const [checkAllMessage,setCheckAllMessage]=useState("");
  async function checkAllPrices(){
    if(checkingAll)return;
    setCheckingAll(true);setCheckAllMessage("Running supplier audit and catalog price review…");
    try{
      const {data}=await supabase.auth.getSession();
      if(!data.session?.access_token)throw Error("Sign in as owner first.");
      const headers={Authorization:"Bearer "+data.session.access_token};
      const [audit,comparison,catalog]=await Promise.all([
        fetch("/api/cron/daily-price-check",{method:"POST",headers}),
        fetch("/api/admin/fixed-price-review",{headers,cache:"no-store"}),
        fetch("/api/expansion-catalog",{cache:"no-store"})
      ]);
      const result=await audit.json();
      if(!audit.ok)throw Error(result.error??"Supplier audit failed");
      const comparisonData=await comparison.json();
      if(comparison.ok&&comparisonData.readOnly===true)setExisting(comparisonData);
      const catalogData=await catalog.json();
      const rows=Array.isArray(catalogData.items)?catalogData.items:[];
      const reportResponse=await fetch("/api/admin/daily-price-report",{headers,cache:"no-store"});
      const reportData=await reportResponse.json();
      if(reportResponse.ok&&reportData.hasReport)setDailyReport(reportData.report);
      setCheckAllMessage("Audit "+result.status+" — "+result.stylesChecked+" saved supplier styles checked; "+result.flagged+" options flagged. "+rows.length+" expansion records returned. Existing comparison "+(comparison.ok?"loaded":"unavailable")+". Coverage gaps are shown below; not every catalog product has an exact supplier record. No prices changed.");
    }catch(e){setCheckAllMessage(e instanceof Error?e.message:"Audit interrupted.");}
    finally{setCheckingAll(false);}
  }
  const existingVariants=useMemo(()=>existing?.styles.flatMap(x=>x.variants)??[],[existing]);
  const readyNew=newRows.filter(x=>x.status==="Cost-based proposal"||x.status==="Owner audit proposal");
  const syncedItemsByTitle=new Map((synced?.items??[]).map(item=>[
    item.title.normalize("NFKC").replace(/[’‘]/g,"\u0027").toLowerCase().trim(),item
  ]));
  const replacementQuotes=NOV_OWNER_AUDIT_UNMATCHED.filter(q=>
    (scope==="all"||scope==="new")&&
    (status==="all"||status==="ready")&&
    q.title.toLowerCase().includes(term.toLowerCase().trim()));
  const heldQuotes=NOV_OWNER_AUDIT_HELD.filter(q=>
    (scope==="all"||scope==="new")&&
    (status==="all"||status==="missing")&&
    q.title.toLowerCase().includes(term.toLowerCase().trim()));
  const publicNew=newRows.filter(x=>x.status==="Public planning estimate");
  const filteredNew=newRows.filter(x=>
    (scope==="all"||scope==="new")&&
    (status==="all"||status==="ready"&&x.fixedFromCents!==null||
      status==="missing"&&x.fixedFromCents===null)&&
    (x.title.toLowerCase().includes(term.toLowerCase().trim())||
      x.category.toLowerCase().includes(term.toLowerCase().trim())));
  const filteredExisting=(existing?.styles??[]).filter(x=>
    (scope==="all"||scope==="existing")&&status!=="missing"&&
    x.title.toLowerCase().includes(term.toLowerCase().trim()));
  return <main className="novea-fixed-wrap">
    <p style={{margin:"0 0 12px"}}><a href="/admin" style={{color:"#652C46",fontWeight:700,textDecoration:"none"}}>← Back to Management</a></p>
    <Link href="/admin/expansion-288" className="novea-fixed-back">← NOVÉA Management</Link>
    <header className="novea-fixed-hero">
      <p>OWNER PRICE REVIEW · PRIVATE · NO CHANGES TO CHECKOUT</p>
      <h1>Fixed-price catalog review</h1>
      <p>Proposals end in .99 and include U.S. basic shipping, estimated card fees and the existing seasonal allowance. The new minimum modeled contribution target is <strong>$5 per item</strong>.</p>
      <p>Existing live prices are unchanged. The new 288 products remain in the public catalog whether or not their prices are ready. All price comparisons are visible here—no spreadsheet is needed.</p>
    </header>
    <div className="novea-fixed-stats">
      <div><strong>{newRows.filter(p=>p.fixedFromCents===null).length}</strong><span>Original styles missing prices</span></div>
      <div><strong>{existing?.existingStylesWithCostBasedProposals??"—"}</strong><span>Existing styles with cost comparisons</span></div>
      <div><strong>{readyNew.length}</strong><span>Original catalog styles with supplier-cost proposals</span></div>
      <div><strong>{NOV_OWNER_AUDIT_UNMATCHED.length}</strong><span>Replacement styles with owner-audited price proposals</span></div>
    </div>
    <p style={{margin:"12px 0 18px"}}><Link href="/admin/expansion-288" style={{display:"inline-block",padding:"11px 16px",border:"1px solid #ba97ac",borderRadius:9,background:"#eadce5",color:"#492b3e",fontWeight:700,textDecoration:"none"}}>Get missing exact supplier prices</Link> <span style={{fontSize:13}}>NOVÉA owner sign-in required. No checkout or customer orders are created.</span></p>
    <section style={{padding:16,border:"1px solid #ba97ac",borderRadius:9}}>
      <button type="button" disabled={searchingNew||finding||checkingAll} onClick={findNewProducts} style={{padding:"12px 16px",background:"#652c46",color:"white",fontWeight:700,borderRadius:9}}>{searchingNew?"Finding new products…":"Find New Products — Target 500"}</button>
      {newCandidates.length>0&&<button type="button" disabled={reviewingNew||searchingNew} onClick={reviewSelectedNew} style={{padding:"12px 16px",background:"#652c46",color:"white",fontWeight:700,borderRadius:9}}>{reviewingNew?"Reviewing supplier costs…":"Verify Selected 106 Products"}</button>}
      <button type="button" onClick={()=>{try{const saved=JSON.parse(localStorage.getItem("novea_500_candidate_review_v1")||"[]");const items=Array.isArray(saved)?saved.filter(r=>r.status==="PRICE_PROPOSAL_READY"):[];if(items.length!==106){setNewSearchMessage("Saved successful quotes: "+items.length+" of 106. Use the original browser profile.");return;}const blob=new Blob([JSON.stringify({kind:"NOVEA_500_EXACT_COST_PROPOSALS",items},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="novea-106-exact-prices.json";a.click();URL.revokeObjectURL(url);}catch{setNewSearchMessage("Unable to read saved quotes in this browser.");}}} style={{padding:"12px 16px",background:"#652c46",color:"white",fontWeight:700,borderRadius:9}}>Export 106 Exact Prices</button>
      <button type="button" disabled={reviewingNew} onClick={register106} style={{padding:"12px 16px",background:"#652c46",color:"white",fontWeight:700,borderRadius:9}}>Register 106 Saved Products</button>
      {newReviews.length>0&&<details><summary>{newReviews.length} supplier reviews</summary><ol>{newReviews.map(r=><li key={r.title}>{r.title} · {r.status} · {r.samples?.length??0} priced options · {r.reason}</li>)}</ol></details>}
      {newSearchMessage&&<p role="status">{newSearchMessage}</p>}
      {newCandidates.length>0&&<details><summary>View {newCandidates.length} reserve candidates</summary><ol>{newCandidates.map(p=><li key={p.blueprintId}>{p.title} · {p.category} · {p.brand}</li>)}</ol></details>}
      <button type="button" disabled={finding||checkingAll||!newRows.length} onClick={findMissing} style={{padding:"12px 16px",background:"#eadce5",color:"#492b3e",fontWeight:700,borderRadius:9}}> {finding?"Finding prices…":"Find Missing Prices — Original Products Only"}</button>
      <p>Read-only supplier search. No substitutions, purchases, new supplier records or retail changes. Keep this tab open.</p>
      <p role="status">{findMessage}</p>
      {Object.values(foundReports).map(r=><p key={r.blueprintId}>{newRows.find(p=>p.blueprintId===r.blueprintId)?.title}: {r.samples?.length?dollars(Math.min(...r.samples.map(s=>s.proposedRetailCents))):r.reason??r.status}</p>)}
    </section>
    {authMessage&&<p role="status" className="novea-fixed-notice">{authMessage}</p>}
    {synced&&<p role="status" style={{fontSize:14,color:"#355F4B"}}>Owner pricing saved to NOVÉA: {synced.quotedStyles} styles / {synced.quotedOptions} exact options. Checkout remains unchanged.</p>}
    <section aria-label="Daily fixed-price check" style={{border:"1px solid #e1d4dc",borderRadius:12,padding:"16px 20px",background:"#fff"}}>
      <h2>Daily fixed-price supplier check</h2>
      <button type="button" disabled={checkingAll||finding} onClick={checkAllPrices} style={{padding:"12px 16px",background:"#eadce5",color:"#492b3e",fontWeight:700,borderRadius:9}}>{checkingAll?"Checking product prices…":"Check All Product Prices"}</button>
      <p role="status">{checkAllMessage}</p>
      <p>Scheduled every day. NOVÉA compares saved exact Printify manufacturing costs and U.S. shipping with the fixed customer prices and flags differences. Prices never automatically change; products are never automatically removed.</p>
      {dailyReport?<div>
        <p><strong>Last check:</strong> {new Date(dailyReport.finishedAt).toLocaleString("en-US",{timeZone:"America/New_York"})} ET
          {" · "}<strong>Status:</strong> {dailyReport.status.replaceAll("_"," ")}
          {" · "}<strong>Exact options checked:</strong> {dailyReport.optionsChecked}
          {" · "}<strong>Flagged:</strong> {dailyReport.optionsFlagged}
        </p>
        {!dailyReport.hasExactSupplierSnapshot&&<p>Supplier audit details haven't synced to NOVÉA's server. Customer-facing prices remain fixed, but the checker cannot verify manufacturing and shipping costs until those records are saved.</p>}
        {!!dailyReport.stylesMissingExactProposal&&<p><strong>{dailyReport.stylesMissingExactProposal} product styles still lack a saved exact-cost price proposal.</strong> Their listings stay visible; the daily audit will never silently mark them complete.</p>}
        {!!dailyReport.pendingExactStyles?.length&&<details className="novea-price-details"><summary>View styles needing exact prices</summary><ul>{dailyReport.pendingExactStyles.map((row,i)=><li key={row.title+'-'+i}>{row.title} — {row.status.replaceAll('_',' ')}</li>)}</ul></details>}
        {(dailyReport.stylesFailed>0||dailyReport.stylesNotChecked>0)&&<p>{dailyReport.stylesFailed} supplier reads failed and {dailyReport.stylesNotChecked} styles were not reached. Those prices were not automatically changed.</p>}
        {dailyReport.issues.length>0&&<details className="novea-price-details">
          <summary>View {dailyReport.issues.length} flagged supplier options</summary>
          <div className="novea-fixed-table-wrap"><table>
            <thead><tr><th>Product</th><th>Option</th><th>Current fixed price</th><th>Issue</th></tr></thead>
            <tbody>{dailyReport.issues.map((issue,i)=><tr key={issue.title+"-"+i}>
              <td>{issue.title}</td><td>{issue.option}</td>
              <td>{dollars(issue.fixedRetailCents)}</td>
              <td>{issue.reason.replaceAll("_"," ")}</td>
            </tr>)}</tbody>
          </table></div>
        </details>}
      </div>:<p role="status">{dailyStatus}</p>}
    </section>
    <div className="novea-fixed-controls">
      <label>Find a product<input aria-label="Search price review" type="search" placeholder="Search product name" value={term} onChange={e=>setTerm(e.target.value)} /></label>
      <label>Collection<select value={scope} onChange={e=>setScope(e.target.value)}>
        <option value="all">All products</option>
        <option value="existing">Existing shop</option>
        <option value="new">288 additions</option>
      </select></label>
      <label>Price status<select value={status} onChange={e=>setStatus(e.target.value)}>
        <option value="all">All statuses</option>
        <option value="ready">Price available (including public benchmarks)</option>
        <option value="missing">Needs exact cost</option>
      </select></label>
    </div>
    {filteredExisting.length>0&&<section>
      <h2>Existing products — lower-price comparisons</h2>
      <p>Current fixed prices versus the lowest modeled .99 retail meeting the $5 target. The actual prices customers pay do not change until you approve a repricing.</p>
      <div className="novea-fixed-table-wrap"><table><thead><tr><th>Product</th><th>Options</th><th>Current lowest price</th><th>Proposed lowest price</th><th>Max reduction per option</th><th>Option details</th></tr></thead>
      <tbody>{filteredExisting.map(s=><tr key={s.title}><td>{s.title}</td><td>{s.variantCount}</td><td>{dollars(s.currentFromCents)}</td><td>{dollars(s.proposedFromCents)}</td><td>{s.maximumPossibleReductionCents>0?dollars(s.maximumPossibleReductionCents):"No reduction"}</td><td>
        <details className="novea-price-details">
          <summary>View {s.variantCount} price{ s.variantCount===1?"":"s" }</summary>
          <div className="novea-variant-price-table-wrap"><table>
            <thead><tr><th>Size / option</th><th>Current price</th><th>Proposed price</th><th>Reduction</th><th>Modeled contribution</th></tr></thead>
            <tbody>{s.variants.map(v=><tr key={v.variantId}>
              <td>{v.option}</td><td>{dollars(v.currentCents)}</td>
              <td><strong>{dollars(v.proposedCents)}</strong></td>
              <td>{v.deltaCents>0?dollars(v.deltaCents):"—"}</td>
              <td>{dollars(v.contributionCents)}</td>
            </tr>)}</tbody>
          </table></div>
        </details>
      </td></tr>)}</tbody>
      </table></div>
    </section>}
    {filteredNew.length>0&&<section>
      <h2>288 newer products — fixed-price proposals</h2>
      <p>All styles remain visible in the shop. The latest owner supplier-cost audit includes the lowest proposed price per matching product (not its complete size/color price list). Separate public planning estimates use Printify's regular-plan <em>starting</em> manufacturing and shipping figures; they are <strong>not</strong> exact U.S. shop-provider costs and cannot authorize checkout. None of these numbers approves all sizes or options.</p>
      <div className="novea-fixed-table-wrap"><table><thead><tr><th>Product</th><th>Supplier category</th><th>Status</th><th>Lowest quoted option</th><th>Supplier options quoted</th><th>Price source</th></tr></thead>
      <tbody>{filteredNew.map(p=><tr key={p.blueprintId}><td>{p.title}</td><td>{p.category}</td><td>{p.status}</td><td>{p.fixedFromCents===null?"—":dollars(p.fixedFromCents)}</td><td>{p.variantCount||"—"}</td><td>{p.status==="Public planning estimate"&&publicBenchmarksById.has(p.blueprintId)?<a href={publicBenchmarksById.get(p.blueprintId)!.supplierPage} target="_blank" rel="noreferrer">Printify public starting quote</a>:p.status==="Owner audit proposal"?"Owner supplier-cost audit summary":p.status==="Cost-based proposal"?"Previously saved exact shop costs":"Awaiting shop costs"}</td></tr>)}</tbody>
      </table></div>
    </section>}
    {replacementQuotes.length>0&&<section>
      <h2>63 replacement styles — audited price proposals</h2>
      <p>Replacement styles from the latest supplier audit. The stored owner report provides exact Printify IDs and individual variant prices once NOVÉA Management has saved them. Original listings stay visible; none of these proposals enables checkout.</p>
      <div className="novea-fixed-table-wrap"><table>
        <thead><tr><th>Replacement product</th><th>Lowest shipping-included proposal</th><th>Audited options</th><th>Supplier identity and exact prices</th></tr></thead>
        <tbody>{replacementQuotes.map(q=>{
          const match=syncedItemsByTitle.get(q.title.normalize("NFKC").replace(/[’‘]/g,"\u0027").toLowerCase().trim());
          const exact=match? synced?.priceReviews[String(match.blueprintId)]:undefined;
          const prices=exact?.status==="PRICE_PROPOSAL_READY"?exact.samples??[]:[];
          return <tr key={q.title}>
            <td>{q.title}</td>
            <td><strong>{dollars(prices.length?Math.min(...prices.map(p=>p.proposedRetailCents)):q.retailCents)}</strong></td>
            <td>{prices.length||q.quotedSkuCount}</td>
            <td>{match&&prices.length?<details className="novea-price-details">
              <summary>Printify #{match.blueprintId} · {prices.length} exact options</summary>
              <div className="novea-variant-price-table-wrap"><table>
                <thead><tr><th>Option</th><th>Fixed proposal</th><th>U.S. shipping</th><th>Modeled contribution</th></tr></thead>
                <tbody>{prices.map(p=><tr key={p.variantId}>
                  <td>{p.option}</td><td>{dollars(p.proposedRetailCents)}</td>
                  <td>{dollars(p.basicUSShippingCents)}</td>
                  <td>{dollars(p.modeledContributionCents)}</td>
                </tr>)}</tbody>
              </table></div>
            </details>:"Awaiting owner browser sync"}</td>
          </tr>;
        })}</tbody>
      </table></div>
    </section>}
    {heldQuotes.length>0&&<section>
      <h2>6 supplier holds — no safe price yet</h2>
      <p>These remain listed for browsing; checkout is not enabled. They need a printable supplier option or verified U.S. shipping before pricing.</p>
      <div className="novea-fixed-table-wrap"><table>
        <thead><tr><th>Product</th><th>Hold</th><th>Reason</th></tr></thead>
        <tbody>{heldQuotes.map(q=><tr key={q.title}><td>{q.title}</td><td>{q.status}</td><td>{q.reason}</td></tr>)}</tbody>
      </table></div>
    </section>}
    <footer className="novea-fixed-footer">Read-only proposal. No catalog listing is deleted, no retail price is updated, and no payment or Printify order is created.</footer>
    <style>{`
      .novea-fixed-wrap{max-width:1240px;margin:auto;padding:22px 16px 70px;color:#3c3036;font-family:Arial,sans-serif}
      .novea-fixed-wrap *{box-sizing:border-box}
      .novea-fixed-back{color:#653e57;font-size:14px}
      .novea-fixed-hero{background:linear-gradient(120deg,#eadce5,#f8f4ef,#e4edf5);padding:30px 24px;border-radius:15px;margin-top:19px}
      .novea-fixed-hero h1{font:600 clamp(27px,3vw,40px)/1.15 Georgia,serif;margin:12px 0;color:#463444}
      .novea-fixed-hero p{line-height:1.55;max-width:960px}
      .novea-fixed-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:22px 0}
      .novea-fixed-stats>div{border:1px solid #e1d4dc;padding:17px;background:#fff;border-radius:11px;display:flex;flex-direction:column;gap:5px}
      .novea-fixed-stats strong{font-size:30px;color:#603c55}
      .novea-fixed-stats span{font-size:13px;color:#66545e}
      .novea-fixed-controls{display:flex;flex-wrap:wrap;align-items:end;gap:12px;background:#f8f5f7;padding:16px;border-radius:12px;margin:20px 0}
      .novea-fixed-controls label{display:flex;flex-direction:column;gap:6px;flex:1;min-width:170px;font-weight:700;font-size:13px}
      .novea-fixed-controls input,.novea-fixed-controls select{height:43px;padding:8px;border:1px solid #cdb7c5;border-radius:8px;background:#fff;color:#3b3038}
      .novea-fixed-controls button{padding:12px 18px;border:1px solid #b68fa8;border-radius:9px;background:#eadce5;color:#382b35;font-weight:700;cursor:pointer}
      .novea-fixed-notice{color:#7b4040;background:#fff9f5;padding:12px 14px;border-radius:10px}
      .novea-fixed-wrap section{margin:25px 0}
      .novea-fixed-wrap section h2{font:600 24px Georgia,serif;margin:15px 0}
      .novea-fixed-wrap section>p{font-size:14px;line-height:1.6;color:#65525c}
      .novea-fixed-table-wrap{overflow-x:auto;border:1px solid #e5dde1;border-radius:11px;background:#fff;max-height:520px}
      .novea-fixed-wrap table{border-collapse:collapse;width:100%;font-size:14px}
      .novea-fixed-wrap th{text-align:left;position:sticky;top:0;background:#f3eaf0;z-index:1}
      .novea-fixed-wrap th,.novea-fixed-wrap td{border-bottom:1px solid #eee6eb;padding:12px 11px;white-space:normal}
      .novea-fixed-wrap tr:nth-child(even){background:#fcfafb}
      .novea-price-details summary{cursor:pointer;color:#603c55;font-weight:700;min-width:128px}
      .novea-variant-price-table-wrap{margin-top:8px;max-height:240px;overflow:auto;width:min(820px,78vw);border:1px solid #e1d4dc;border-radius:8px}
      .novea-variant-price-table-wrap table{min-width:590px;font-size:12px}
      .novea-variant-price-table-wrap th,.novea-variant-price-table-wrap td{padding:8px;white-space:normal}
      .novea-fixed-footer{margin-top:30px;border-top:1px solid #e3d8de;padding-top:18px;font-size:13px;color:#685962}
      @media(max-width:800px){.novea-fixed-stats{grid-template-columns:repeat(2,1fr)}.novea-fixed-hero{padding:22px 16px}}
    `}</style>
  </main>;
}
