"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {supabase} from "../../../lib/supabase";
import {NOV_PUBLIC_288_STYLES} from "../../../lib/nov-public-288-styles";
import {activateReviewedGroups,photographOptions,recoverAllVariants,registerSavedProducts} from "../run-everything";
type Product={
  blueprintId:number;title:string;brand:string;category:string;
  image:string;source:string;
};
type Audit={
  blueprintId:number;status:string;usProviderId:number|null;
  usProviderName:string|null;reason:string;
};
type Saved={items:Product[];audits:Record<string,Audit>;deepCheckedIds?:number[];reserveCheckedIds?:number[]};
type PriceResult={
  blueprintId:number;title:string;providerId:number;providerName?:string;
  status:string;reason:string;shippableVariants?:number;shopRecords?:number;
  pricedVariants:number;quotableVariants:number;
  hiddenCostRecordId?:string|null;hiddenRecordCreated?:boolean;
  samples:Array<{variantId:number;option:string;manufacturingCostCents:number;
    basicUSShippingCents:number;proposedRetailCents:number;
    modeledContributionCents:number}>;
};
/** Recalculate already-verified Printify cost snapshots at the new $5
 * contribution target WITHOUT contacting Printify or creating any records.
 * Fixed U.S. shipping, the 2.9% + $0.30 illustrative card fee and $1 seasonal
 * buffer remain in the price. Any missing/invalid cost remains unpriced.
 */
function repriceSavedResultsForFive(rows:Record<string,PriceResult>){
  const converted:Record<string,PriceResult>={};
  for(const [key,result] of Object.entries(rows)){
    if(!result||typeof result!=="object"||!Array.isArray(result.samples)){
      converted[key]=result;continue;
    }
    const repriced=result.samples.map(sample=>{
      const cost=sample.manufacturingCostCents,ship=sample.basicUSShippingCents;
      if(!Number.isSafeInteger(cost)||cost<=0||!Number.isSafeInteger(ship)||ship<0)
        return sample;
      let proposed:number|null=null;
      for(let dollars=1;dollars<=500;dollars++){
        const retail=dollars*100-1;
        const fee=Math.ceil(retail*.029)+30;
        if(retail-cost-ship-fee-100>=500){proposed=retail;break;}
      }
      if(proposed===null)return sample;
      const fee=Math.ceil(proposed*.029)+30;
      return {...sample,proposedRetailCents:proposed,
        modeledContributionCents:proposed-cost-ship-fee-100};
    });
    converted[key]={...result,samples:repriced};
  }
  return converted;
}
const PRICE_KEY="novea_private_288_exact_cost_20261212";
const STORE_KEY="novea_private_288_discovery_20261212";
const btn={padding:"12px 16px",borderRadius:9,border:"1px solid #8C667A",
  color:"#3A2531",background:"#EADCE5",fontWeight:700,cursor:"pointer"};
const pause=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
export default function BulkExpansion288(){
  const [items,setItems]=useState<Product[]>([]);
  const [audits,setAudits]=useState<Record<string,Audit>>({});
  const [running,setRunning]=useState(false);
  const [message,setMessage]=useState("");
  const [showAll,setShowAll]=useState(false);
  const [deepCheckedIds,setDeepCheckedIds]=useState<number[]>([]);
  const [reserveCheckedIds,setReserveCheckedIds]=useState<number[]>([]);
  const [priceReviews,setPriceReviews]=useState<Record<string,PriceResult>>({});
  const [priceSyncMessage,setPriceSyncMessage]=useState("");
  const cancel=useRef(false);
  // One-click "Price & Activate Everything" run (owner-started only).
  const AUTO_STAGES=["activate","restore","audit","deep","costs","prepare",
    "costs2","save","variants","register","photos","done"] as const;
  type AutoStage=typeof AUTO_STAGES[number];
  const [autoStage,setAutoStage]=useState<AutoStage|null>(null);
  const [autoLog,setAutoLog]=useState<string[]>([]);
  const autoRun=useRef(false);
  const autoBusy=useRef(false);
  const autoLastMessage=useRef("");
  const logAuto=(line:string)=>setAutoLog(lines=>[...lines,line]);
  // Save owner-verified supplier prices to the private server when NOVÉA
  // Management is open, without requiring a download or manual copy.
  const lastAutoSynced=useRef("");
  const autoSyncInProgress=useRef(false);
  useEffect(()=>{
    try{
      const raw=window.localStorage.getItem(STORE_KEY);
      if(!raw)return;
      const state=JSON.parse(raw) as Saved;
      if(Array.isArray(state.items)&&state.audits&&
         typeof state.audits==="object"){
        setItems(state.items);setAudits(state.audits);
        if(Array.isArray(state.deepCheckedIds))
          setDeepCheckedIds(state.deepCheckedIds.filter(Number.isSafeInteger));
        if(Array.isArray(state.reserveCheckedIds))
          setReserveCheckedIds(state.reserveCheckedIds.filter(Number.isSafeInteger));
        const priced=window.localStorage.getItem(PRICE_KEY);
        if(priced){
          const parsed=JSON.parse(priced) as Record<string,PriceResult>;
          if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed)){
            const reviewed=repriceSavedResultsForFive(parsed);
            setPriceReviews(reviewed);
            try{window.localStorage.setItem(PRICE_KEY,JSON.stringify(reviewed));
          window.dispatchEvent(new Event("novea-owner-prices-updated"));}
            catch{/* Saved browser state remains available in memory. */}
          }
        }
      }
    }catch{/* No prior private audit progress to recover. */}
  },[]);
  function save(items:Product[],audits:Record<string,Audit>,
    deeper:number[]=deepCheckedIds,reserves:number[]=reserveCheckedIds){
    setItems(items);setAudits(audits);setDeepCheckedIds(deeper);
    setReserveCheckedIds(reserves);
    try{window.localStorage.setItem(STORE_KEY,JSON.stringify({
      items,audits,deepCheckedIds:deeper,reserveCheckedIds:reserves}));}
    catch{/* Session still displays the running audit. */}
  }
  /** Long owner batches can outlive an access token.
   * Read the CURRENT Supabase session for every request instead of keeping
   * the access token from when the owner clicked Start.
   *
   * Only a definitive owner-auth rejection is safe to resend; the endpoint
   * checks authorization before any supplier record creation. Network/POST
   * timeouts must never be automatically retried, since Printify may have
   * accepted the create request.
   */
  async function api(path:string,_initialToken:string,body?:object){
    const sessionToken=async(forceRefresh=false)=>{
      const {data,error}=forceRefresh?
        await supabase.auth.refreshSession():
        await supabase.auth.getSession();
      const active=data.session?.access_token;
      if(error||!active)throw Error(
        "NOVÉA owner session expired. Sign in again in this same browser, "+
        "then return to Management and resume. Saved progress is preserved.");
      return active;
    };
    const requestWithToken=async(token:string)=>fetch(path,{
      method:body?"POST":"GET",cache:"no-store",
      headers:{
        Authorization:"Bearer "+token,
        ...(body?{"Content-Type":"application/json"}:{})
      },
      ...(body?{body:JSON.stringify(body)}:{})
    });
    let response=await requestWithToken(await sessionToken());
    let result=await response.json();
    if(path==="/api/admin/expansion-288-prepare-costs"&&
       response.status===403&&
       result?.error==="NOVÉA owner sign-in required."){
      // Authorization failed BEFORE the endpoint attempted any write.
      // This is the only POST failure that is unambiguously safe to retry.
      response=await requestWithToken(await sessionToken(true));
      result=await response.json();
    }
    if(!response.ok){
      if(response.status===403)throw Error(
        "NOVÉA owner sign-in is no longer accepted. Sign in again in "+
        "the same browser and resume; completed cost records are saved.");
      throw Error(result?.error??"NOVÉA supplier check failed.");
    }
    return result;
  }
  async function start(){
    if(running)return;
    cancel.current=false;setRunning(true);setMessage("");
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw Error(
        "Sign in to NOVÉA Management as the owner first.");
      const token=session.access_token;
      let selected=items,checked={...audits};
      if(selected.length===0){
        setMessage("Discovering current Printify blueprints and excluding NOVÉA products…");
        const data=await api("/api/admin/expansion-288",token);
        if(!Array.isArray(data.items)||data.researchCandidates!==data.items.length)
          throw Error("Supplier discovery returned an incomplete batch.");
        selected=data.items as Product[];
        if(selected.length!==288){
          save(selected,checked);
          throw Error("Printify returned only "+selected.length+
            " distinct eligible candidate blueprints. No extra styles were invented.");
        }
        save(selected,checked);
      }
      const unreviewed=selected.filter(x=>!checked[String(x.blueprintId)]);
      if(!unreviewed.length){
        setMessage("All 288 candidates have initial U.S.-provider audit results. "+
          "Exact supplier print costs, delivered retail and owner approval are still required.");
        return;
      }
      // One user action; intentionally paced to respect Printify's published
      // 100 catalog API requests/minute limit. Keep this browser tab open.
      for(let i=0;i<unreviewed.length;i+=5){
        if(cancel.current){setMessage("Batch paused; progress saved. Resume any time.");break;}
        const chunk=unreviewed.slice(i,i+5);
        const audited=Object.keys(checked).length;
        setMessage("Checking U.S. supplier locations · "+
          audited+"/"+selected.length+" candidate styles reviewed…");
        try{
          const response=await api("/api/admin/expansion-288",token,{
            ids:chunk.map(x=>x.blueprintId)
          });
          if(!Array.isArray(response.reviewed)||
             response.reviewed.length!==chunk.length)
            throw Error("Partial supplier response");
          for(const record of response.reviewed as Audit[]){
            if(chunk.some(c=>c.blueprintId===record.blueprintId))
              checked[String(record.blueprintId)]=record;
          }
          save(selected,{...checked});
        }catch(e){
          // A transient timeout never means a style is not available.
          setMessage("The supplier check was interrupted: "+
            (e instanceof Error?e.message:"Unknown supplier error")+
            ". Batch progress is saved; choose Resume to continue.");
          break;
        }
        if(i+5<unreviewed.length&&!cancel.current)
          await pause(15000);
      }
      if(!cancel.current&&Object.keys(checked).length===selected.length)
        setMessage("All 288 distinct product styles received their initial "+
          "supplier-location review. Products with unverified suppliers "+
          "remain privately held; none is automatically published.");
    }catch(e){
      setMessage(e instanceof Error?e.message:"Bulk discovery failed.");
    }finally{setRunning(false);}
  }
  /** Revisit only held candidate blueprints, never all 288 again.
   * Owner-authenticated read-only Printify catalog lookups. Nothing is sold.
   * Preserve completed batches in this browser so interrupted work resumes.
   */
  async function recheckHeld(){
    if(running||items.length===0)return;
    cancel.current=false;setRunning(true);setMessage("");
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw Error(
        "Sign in to NOVÉA Management as the owner first.");
      const heldItems=items.filter(p=>!!audits[String(p.blueprintId)]&&
        audits[String(p.blueprintId)].status!=="US_PROVIDER_IDENTIFIED");
      const todo=heldItems.filter(p=>!deepCheckedIds.includes(p.blueprintId));
      if(!todo.length){
        setMessage("These held candidates already received the deeper location check. "+
          "Copy their details for alternative supplier and product research.");
        return;
      }
      let next={...audits},done=[...deepCheckedIds];
      for(let i=0;i<todo.length;i+=2){
        if(cancel.current){
          setMessage("Deeper U.S. supplier search paused; results are saved.");
          break;
        }
        const chunk=todo.slice(i,i+2);
        setMessage("Checking additional provider locations for held products · "+
          Math.min(i+1,todo.length)+"–"+Math.min(i+2,todo.length)+
          " of "+todo.length+" remaining…");
        const response=await api("/api/admin/expansion-288",session.access_token,{
          ids:chunk.map(x=>x.blueprintId),deep:true
        });
        if(!Array.isArray(response.reviewed)||
          response.reviewed.length!==chunk.length||
          response.reviewed.some((r:Audit)=>!chunk.some(
            p=>p.blueprintId===r.blueprintId)))
          throw Error("Deep supplier response was incomplete; progress is saved.");
        for(const record of response.reviewed as Audit[]){
          next[String(record.blueprintId)]=record;
          if(!done.includes(record.blueprintId))done.push(record.blueprintId);
        }
        save(items,{...next},[...done]);
        if(i+2<todo.length&&!cancel.current)await pause(15000);
      }
      if(!cancel.current){
        const found=items.filter(p=>
          next[String(p.blueprintId)]?.status==="US_PROVIDER_IDENTIFIED").length;
        setMessage("Deeper supplier search finished. "+found+
          " of 288 now have a U.S. provider identified. "+
          "Others remain private pending alternative sourcing; exact costs and prices "+
          "are still unverified.");
      }
    }catch(e){
      setMessage("Deeper supplier search stopped: "+
        (e instanceof Error?e.message:"Unknown supplier error")+
        ". Existing results are saved; choose Search again to resume.");
    }finally{setRunning(false);}
  }
  /** Keep the original verified 225, then replace held slots with genuinely
   * different Printify blueprints that pass a fresh U.S.-provider location audit.
   * This DOES NOT verify cost, checkout or retail price and publishes nothing.
   * Check attempts are persisted, so Resume never re-checks the same reserve.
   */
  async function replaceHeld(){
    if(running||items.length!==288||
       items.some(p=>!audits[String(p.blueprintId)]))return;
    cancel.current=false;setRunning(true);setMessage("");
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw Error("Sign in as the NOVÉA owner first.");
      const token=session.access_token;
      const reserveData=await api("/api/admin/expansion-288?reserves=1",token);
      if(!reserveData.readOnly||!Array.isArray(reserveData.items))
        throw Error("No current, private Printify reserve catalog was returned.");
      let selected=[...items],checked={...audits},attempted=[...reserveCheckedIds];
      const unavailable=()=>selected.filter(p=>
        checked[String(p.blueprintId)]?.status!=="US_PROVIDER_IDENTIFIED").length;
      const previous=new Set(selected.map(p=>p.blueprintId));
      const reserves=(reserveData.items as Product[]).filter(p=>
        Number.isSafeInteger(p.blueprintId)&&!previous.has(p.blueprintId)&&
        !attempted.includes(p.blueprintId));
      let substituted=0,examined=0;
      for(let i=0;i<reserves.length&&unavailable()>0;i+=5){
        if(cancel.current){setMessage("Replacement sourcing paused. Progress saved.");break;}
        const chunk=reserves.slice(i,i+5);
        setMessage("Searching new U.S. suppliers · "+unavailable()+
          " held slots remain · "+examined+" reserve blueprints checked.");
        const response=await api("/api/admin/expansion-288",token,{
          ids:chunk.map(p=>p.blueprintId)});
        if(!Array.isArray(response.reviewed)||response.reviewed.length!==chunk.length)
          throw Error("The replacement supplier check was incomplete.");
        for(const candidate of chunk){
          const record=(response.reviewed as Audit[]).find(r=>
            r.blueprintId===candidate.blueprintId);
          if(!record)throw Error("A reserve supplier result is missing.");
          attempted.push(candidate.blueprintId);examined++;
          if(record.status!=="US_PROVIDER_IDENTIFIED")continue;
          const slot=selected.findIndex(p=>
            checked[String(p.blueprintId)]?.status!=="US_PROVIDER_IDENTIFIED");
          if(slot<0)continue;
          delete checked[String(selected[slot].blueprintId)];
          selected[slot]=candidate;
          checked[String(candidate.blueprintId)]=record;
          substituted++;
        }
        save(selected,{...checked},deepCheckedIds,[...attempted]);
        if(i+5<reserves.length&&unavailable()>0&&!cancel.current)
          await pause(15000);
      }
      if(!cancel.current)setMessage(unavailable()===0?
        "All 288 unique candidate blueprints now have U.S. providers identified. "+
        "Exact costs, shipping, $5 margin and checkout approval are STILL required. "+
        "Public browsing is unchanged; no checkout was activated.":
        "Found "+substituted+" new U.S.-provider replacements. "+unavailable()+
        " held slots remain. Supplier inventory is limited; no products were released.");
    }catch(e){
      setMessage("Replacement search stopped: "+
        (e instanceof Error?e.message:"Supplier lookup unavailable")+
        ". Completed results are saved; run the search again to resume.");
    }finally{setRunning(false);}
  }
  /** Authenticated read-only review of exact Printify shop manufacturing
   * costs and basic US shipping. No product, payment or order is created.
   */
  /** First use ONE shop-inventory scan to classify missing costs across
   * 288 products. Only actual-cost matches need expensive variant/shipping
   * checks. Read-only and resumable with all U.S. audit results preserved.
   */
  async function reviewCosts(){
    // Price all currently verified U.S. providers. Held styles should never
    // prevent otherwise eligible products receiving exact shop-cost quotes.
    const eligible=items.filter(p=>
      audits[String(p.blueprintId)]?.status==="US_PROVIDER_IDENTIFIED"&&
      Number.isSafeInteger(audits[String(p.blueprintId)]?.usProviderId)&&
      (audits[String(p.blueprintId)]?.usProviderId??0)>0);
    if(running||items.length!==288||eligible.length===0)return;
    cancel.current=false;setRunning(true);setMessage("");
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw Error("Sign in as the NOVÉA owner first.");
      const token=session.access_token;
      let examined={...priceReviews};
      const savePriceReports=()=>{
        setPriceReviews({...examined});
        try{window.localStorage.setItem(PRICE_KEY,JSON.stringify(examined));
          window.dispatchEvent(new Event("novea-owner-prices-updated"));}
        catch{/* Reports remain available for this browser session. */}
      };
      const needsCoverage=eligible.filter(p=>
        !examined[String(p.blueprintId)]||
        examined[String(p.blueprintId)]?.status==="HOLD_SUPPLIER_READ");
      if(needsCoverage.length){
        setMessage("Checking existing Printify shop manufacturing costs for "+
          needsCoverage.length+" candidates in one inventory scan…");
        const res=await api("/api/admin/expansion-288-costs",token,{
          mode:"coverage",
          items:needsCoverage.map(p=>({blueprintId:p.blueprintId,
            providerId:audits[String(p.blueprintId)]!.usProviderId,title:p.title}))
        });
        if(res.readOnly!==true||res.coverageOnly!==true||
          !Array.isArray(res.results)||res.results.length!==needsCoverage.length||
          res.results.some((r:PriceResult)=>!needsCoverage.some(p=>
            p.blueprintId===r.blueprintId)))
          throw Error("Printify cost coverage returned an incomplete response.");
        for(const result of res.results as PriceResult[])
          examined[String(result.blueprintId)]=result;
        savePriceReports();
      }
      const detail=eligible.filter(p=>examined[String(p.blueprintId)]?.
        status==="SHOP_COST_FOUND_AWAITING_VERIFICATION");
      if(!detail.length){
        const missing=eligible.filter(p=>
          examined[String(p.blueprintId)]?.status==="HOLD_EXACT_SHOP_COST").length;
        const quotes=eligible.filter(p=>
          examined[String(p.blueprintId)]?.status==="PRICE_PROPOSAL_READY").length;
        setMessage("Cost coverage finished: "+quotes+
          " fully quoted; "+missing+" need exact unpublished shop cost records. "+
          "No product was published or ordered.");
        return;
      }
      for(let i=0;i<detail.length;i+=2){
        if(cancel.current){setMessage("Detailed supplier checks paused; progress saved.");break;}
        const batch=detail.slice(i,i+2);
        setMessage("Verifying exact variant, U.S. shipping and retail price · "+
          Math.min(i+2,detail.length)+"/"+detail.length+
          " products with shop costs…");
        const res=await api("/api/admin/expansion-288-costs",token,{
          items:batch.map(p=>({blueprintId:p.blueprintId,
            providerId:audits[String(p.blueprintId)]!.usProviderId,title:p.title}))
        });
        if(res.readOnly!==true||!Array.isArray(res.results)||
          res.results.length!==batch.length||
          res.results.some((r:PriceResult)=>!batch.some(p=>
            p.blueprintId===r.blueprintId)))
          throw Error("Exact supplier cost review returned incomplete results.");
        for(const result of res.results as PriceResult[])
          examined[String(result.blueprintId)]=result;
        savePriceReports();
        if(i+2<detail.length&&!cancel.current)await pause(15000);
      }
      if(!cancel.current){
        const quotes=eligible.filter(p=>examined[String(p.blueprintId)]?.
          status==="PRICE_PROPOSAL_READY").length;
        const missing=eligible.filter(p=>examined[String(p.blueprintId)]?.
          status==="HOLD_EXACT_SHOP_COST").length;
        setMessage("Review finished: "+quotes+
          " shipping-included proposals; "+missing+
          " missing exact shop cost records. These are not supplier failures. "+
          "No payments, orders or listings were created.");
      }
    }catch(e){
      setMessage("Cost review stopped: "+
        (e instanceof Error?e.message:"Supplier lookup unavailable")+
        ". Saved results are preserved. Choose Review again to retry.");
    }finally{setRunning(false);}
  }
  /** An explicit owner-initiated Printify write. Creates ONLY unpublished,
   * red-X DO NOT PRINT shop templates to obtain actual variant.cost records.
   * Never touches the NOVÉA sale allowlist, payment or manufacturing APIs.
   * Results survive pauses and reloading this same browser.
   */
  async function preparePrivateCosts(){
    if(running||items.length!==288)return;
    const pending=items.filter(p=>
      audits[String(p.blueprintId)]?.status==="US_PROVIDER_IDENTIFIED"&&
      Number.isSafeInteger(audits[String(p.blueprintId)]?.usProviderId)&&
      (audits[String(p.blueprintId)]?.usProviderId??0)>0&&[
      "HOLD_EXACT_SHOP_COST",
      "HOLD_PRIVATE_COST_PREPARATION",
      "HOLD_PRIVATE_RECORD_COST_UNAVAILABLE"
    ].includes(priceReviews[String(p.blueprintId)]?.status??""));
    if(!pending.length)return;
    if(!autoRun.current&&!window.confirm(
      "Create UNPUBLISHED Printify cost-only records for "+pending.length+
      " products? Each uses a clear DO NOT PRINT marker. This does not publish "+
      "NOVÉA listings, charge a card, submit an order, or start production."))return;
    cancel.current=false;setRunning(true);setMessage("");
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw Error("Sign in as the NOVÉA owner first.");
      const token=session.access_token;
      const priced={...priceReviews};
      let done=0;
      for(let i=0;i<pending.length;i+=2){
        if(cancel.current){
          setMessage("Unpublished cost preparation paused. Completed results saved.");
          break;
        }
        const batch=pending.slice(i,i+2);
        setMessage("Preparing PRIVATE Printify shop cost records · "+
          (i+1)+"–"+Math.min(i+2,pending.length)+" of "+
          pending.length+" missing-cost products…");
        let res:Record<string,unknown>;
        try{
          res=await api("/api/admin/expansion-288-prepare-costs",token,{
            confirmed:"prepare_private_unpublished_shop_costs_only",
            items:batch.map(p=>({blueprintId:p.blueprintId,
              providerId:audits[String(p.blueprintId)]!.usProviderId,
              title:p.title}))
          }) as Record<string,unknown>;
        }catch(err){
          // Network timeouts may occur AFTER Printify accepted either
          // product create. Never resubmit either uncertain write.
          const ambiguous=err instanceof TypeError||
            err instanceof DOMException||
            /timeout|aborted|network/i.test(err instanceof Error?err.message:"");
          if(ambiguous){
            for(const p of batch){
              priced[String(p.blueprintId)]={
                blueprintId:p.blueprintId,title:p.title,
                providerId:audits[String(p.blueprintId)]!.usProviderId!,
                status:"HOLD_AMBIGUOUS_CREATE",
                reason:"The two-style batch timed out. A private Printify product may already exist. Check supplier inventory before retrying.",
                pricedVariants:0,quotableVariants:0,samples:[]
              };
            }
            setPriceReviews({...priced});
            try{window.localStorage.setItem(PRICE_KEY,JSON.stringify(priced));
          window.dispatchEvent(new Event("novea-owner-prices-updated"));}
            catch{/* Keep in session. */}
          }
          throw err;
        }
        if(res.privateCostRecordsOnly!==true||res.storefrontPublished!==false||
          res.ordersCreated!==0||res.paymentsCreated!==0||
          !Array.isArray(res.results)||res.results.length!==batch.length||
          res.results.some((r:PriceResult)=>!batch.some(p=>
            p.blueprintId===r.blueprintId)))
          throw Error("A private supplier-cost preparation response is incomplete.");
        for(const record of res.results as PriceResult[]){
          priced[String(record.blueprintId)]=record;
          done++;
        }
        setPriceReviews({...priced});
        try{window.localStorage.setItem(PRICE_KEY,JSON.stringify(priced));
          window.dispatchEvent(new Event("novea-owner-prices-updated"));}
        catch{/* Still available in this browser session. */}
        // Two distinct blueprints, one inventory scan, saved together.
        // Moderate pacing keeps catalog reads below Printify limits.
        if(i+2<pending.length&&!cancel.current)await pause(6000);
      }
      if(!cancel.current){
        const ready=items.filter(p=>
          priced[String(p.blueprintId)]?.status==="PRICE_PROPOSAL_READY").length;
        const left=items.filter(p=>
          priced[String(p.blueprintId)]?.status==="HOLD_EXACT_SHOP_COST").length;
        setMessage("Private cost record review finished for "+done+" products. "+
          ready+" preliminary price proposals available, "+left+
          " have no shop cost record yet. Other blocked products need separate "+
          "supplier review. No customer listings, payments or orders created.");
      }
    }catch(e){
      const detail=e instanceof Error?e.message:"Supplier unavailable";
      if(/owner session expired|owner sign-in|Sign in again/i.test(detail)){
        setMessage("Private cost preparation paused for owner sign-in. "+
          "Sign in again in this SAME browser, refresh NOVÉA Management, "+
          "then resume the remaining products. Completed records are saved. "+
          detail);
      }else{
        setMessage("Private cost-record preparation stopped: "+detail+
          ". Completed results are saved. If a create request timed out, "+
          "the supplier record may already exist. Do not blindly retry "+
          "that same product until its private shop record is confirmed.");
      }
    }finally{setRunning(false);}
  }
  /** One secure, owner-authenticated save. Keep all 288 exact supplier IDs
   * and full per-variant costs in private NOVÉA Storage, not in downloads.
   * It DOES NOT approve any checkout SKU, charge a card or place an order.
   */
  async function savePricingSnapshot(
    styles:Product[],supplierAudits:Record<string,Audit>,
    quotes:Record<string,PriceResult>,automatic=false
  ):Promise<boolean>{
    if(styles.length!==288||
       !Object.values(quotes).some(q=>q.status==="PRICE_PROPOSAL_READY")){
      if(!automatic)setPriceSyncMessage("No completed supplier prices are available to save yet.");
      return false;
    }
    try{
      if(!automatic)setPriceSyncMessage("Saving exact supplier prices privately…");
      const {data,error}=await supabase.auth.getSession();
      const token=data.session?.access_token;
      if(error||!token)throw Error("Sign in as the NOVÉA owner to save prices.");
      const response=await fetch("/api/admin/expansion-price-sync",{
        method:"POST",cache:"no-store",
        headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
        body:JSON.stringify({items:styles,audits:supplierAudits,priceReviews:quotes})
      });
      const result=await response.json();
      if(!response.ok||!result.saved)throw Error(
        result.error??"Private price save failed.");
      setPriceSyncMessage("Saved "+result.quotedStyles+
        " product proposals / "+result.quotedOptions+
        " exact option prices to NOVÉA. No download needed.");
      return true;
    }catch(error){
      setPriceSyncMessage("Private price sync not saved: "+
        (error instanceof Error?error.message:"Try again while signed in."));
      return false;
    }
  }
  useEffect(()=>{
    // Only an authenticated owner with the exact 288-product batch can sync.
    // A missing session makes no requests and leaves browser data intact.
    if(running||items.length!==288||autoSyncInProgress.current)return;
    if(!Object.values(priceReviews).some(q=>q.status==="PRICE_PROPOSAL_READY"))return;
    const signature=JSON.stringify(priceReviews);
    if(signature===lastAutoSynced.current)return;
    let active=true;
    void (async()=>{
      const {data:{session},error}=await supabase.auth.getSession();
      if(!active||error||!session?.access_token||autoSyncInProgress.current)return;
      autoSyncInProgress.current=true;
      try{
        const saved=await savePricingSnapshot(items,audits,priceReviews,true);
        if(saved)lastAutoSynced.current=signature;
      }finally{autoSyncInProgress.current=false;}
    })().catch(()=>{autoSyncInProgress.current=false;});
    return()=>{active=false;};
  },[items,audits,priceReviews,running]);
  /** Restore the owner's saved 288-product audit and exact-cost work from
   * private NOVÉA storage when this browser has none (or less) saved, so a
   * one-click run never starts over or rediscovers a different product set. */
  async function restoreForAuto(){
    let nextItems=items,nextAudits={...audits},nextPrices={...priceReviews};
    try{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token)throw Error("Sign in as the NOVÉA owner first.");
      const res=await api("/api/admin/expansion-price-sync",session.access_token);
      const saved=res?.saved===true?res.quoteData as {
        items?:Product[];audits?:Record<string,Audit>;
        priceReviews?:Record<string,PriceResult>}|null:null;
      if(saved&&Array.isArray(saved.items)&&saved.items.length===288){
        const sameSet=nextItems.length===288&&nextItems.every(p=>
          saved.items!.some(s=>s.blueprintId===p.blueprintId));
        if(nextItems.length!==288)nextItems=saved.items;
        if(nextItems.length===288&&(sameSet||nextItems===saved.items)){
          for(const [k,v] of Object.entries(saved.audits??{}))
            if(!nextAudits[k])nextAudits[k]=v;
          for(const [k,v] of Object.entries(saved.priceReviews??{}))
            if(!nextPrices[k]||(nextPrices[k].status!=="PRICE_PROPOSAL_READY"&&
              v.status==="PRICE_PROPOSAL_READY")){
              nextPrices[k]=v;
              // A saved price is only valid with the supplier it was audited for.
              if(saved.audits?.[k])nextAudits[k]=saved.audits[k];
            }
        }
        logAuto("• Restored saved supplier checks and prices for "+
          Object.values(nextPrices).filter(q=>q.status==="PRICE_PROPOSAL_READY").length+
          " products.");
      }
    }catch(e){
      logAuto("• Saved pricing could not be loaded ("+
        (e instanceof Error?e.message:"unavailable")+"); continuing.");
    }
    if(nextItems.length!==288){
      // Same owner-approved 288 styles customers already browse.
      nextItems=NOV_PUBLIC_288_STYLES.map(s=>({blueprintId:s.blueprintId,
        title:s.title,brand:s.brand,category:s.category,image:s.image,
        source:"NOV_PUBLIC_288_STYLES"}));
      logAuto("• Using the 288 products already listed in your shop.");
    }
    save(nextItems,nextAudits);
    setPriceReviews(nextPrices);
    try{window.localStorage.setItem(PRICE_KEY,JSON.stringify(nextPrices));
      window.dispatchEvent(new Event("novea-owner-prices-updated"));}
    catch{/* Kept in memory for this run. */}
  }
  function startEverything(fromLink=false){
    if(running||autoStage)return;
    if(!fromLink&&!window.confirm(
      "Price & activate everything? This turns on checkout for every product "+
      "that passes its U.S. supplier, exact cost, shipping and $5 profit checks, "+
      "and creates hidden DO NOT PRINT Printify cost records where a cost is "+
      "missing. No orders, charges or production. Approved prices are not "+
      "changed. Keep this tab open until it says Finished."))return;
    autoRun.current=true;cancel.current=false;autoLastMessage.current="";
    setAutoLog(["Started "+new Date().toLocaleTimeString()]);
    setAutoStage("activate");
  }
  function stopEverything(){
    cancel.current=true;autoRun.current=false;setAutoStage(null);
    logAuto("Stopped by owner. Everything completed so far is saved.");
  }
  useEffect(()=>{
    if(new URLSearchParams(window.location.search).get("auto")!=="everything")return;
    window.history.replaceState(null,"",window.location.pathname);
    startEverything(true);
  },[]);
  // Runs one stage at a time with current page state; each existing step
  // keeps its own safety checks and saves its progress as it goes.
  useEffect(()=>{
    if(!autoStage||running||autoBusy.current)return;
    if(message&&message!==autoLastMessage.current){
      autoLastMessage.current=message;logAuto("   "+message);
    }
    const stage=autoStage;
    const next=AUTO_STAGES[AUTO_STAGES.indexOf(stage)+1]??null;
    autoBusy.current=true;
    const run=async()=>{
      switch(stage){
        case "activate":
          logAuto("Step 1 of 6 — Turning on products that are already priced…");
          {const r=await activateReviewedGroups(logAuto);
           logAuto("   "+r.active+" options on sale, "+r.held+" held"+
             (r.failedGroups?", "+r.failedGroups+" group(s) need review":"")+".");}
          break;
        case "restore":
          logAuto("Step 2 of 6 — Loading your 288 new products…");
          await restoreForAuto();break;
        case "audit":
          logAuto("Step 3 of 6 — Checking U.S. suppliers (only ones not checked yet)…");
          await start();break;
        case "deep":await recheckHeld();break;
        case "costs":
          logAuto("Step 4 of 6 — Reading real Printify costs and U.S. shipping…");
          await reviewCosts();break;
        case "prepare":
          logAuto("Step 5 of 6 — Getting missing costs (hidden DO NOT PRINT records)…");
          await preparePrivateCosts();break;
        case "costs2":await reviewCosts();break;
        case "save":
          logAuto("Step 6 of 6 — Saving $5-profit prices and turning products on…");
          logAuto((await savePricingSnapshot(items,audits,priceReviews))?
            "   Prices saved and eligible products registered for checkout.":
            "   Prices could not be saved yet — see the message below.");
          break;
        case "variants":
          logAuto("Adding every available size and color (reading all cost records)…");
          await recoverAllVariants(logAuto,()=>!autoRun.current);break;
        case "register":await registerSavedProducts(logAuto);break;
        case "photos":
          logAuto("Making a photo for every size, color and style…");
          await photographOptions(logAuto,()=>!autoRun.current);break;
        case "done":{
          const ready=items.filter(p=>
            priceReviews[String(p.blueprintId)]?.status==="PRICE_PROPOSAL_READY").length;
          const options=items.reduce((n,p)=>n+(priceReviews[String(p.blueprintId)]?.
            status==="PRICE_PROPOSAL_READY"?priceReviews[String(p.blueprintId)].samples.length:0),0);
          logAuto("Finished "+new Date().toLocaleTimeString()+". New products with verified "+
            "$5-profit prices: "+ready+" of "+items.length+" ("+options+" size/color options). "+
            (items.length-ready)+" still held — each reason is listed below. "+
            "The automatic supplier check (twice an hour) keeps adding options as costs come in.");
          autoRun.current=false;
          break;
        }
      }
    };
    void run().catch(e=>logAuto("   Step stopped: "+
      (e instanceof Error?e.message:"unavailable")+" — continuing."))
      .finally(()=>{
        autoBusy.current=false;
        if(autoRun.current||stage==="done")setAutoStage(stage==="done"?null:next);
      });
  });
  async function copyHeld(){
    const heldItems=items.filter(p=>!!audits[String(p.blueprintId)]&&
      audits[String(p.blueprintId)].status!=="US_PROVIDER_IDENTIFIED");
    const report=[
      "NOVÉA HELD PRODUCT SOURCING LIST — read-only audit, not for sale",
      "Total held: "+heldItems.length,
      ...heldItems.map(p=>{
        const a=audits[String(p.blueprintId)];
        return "Blueprint "+p.blueprintId+" | "+p.title+
          " | "+p.category+" | "+a.status+" | "+a.reason;
      })
    ].join("\n");
    try{
      await navigator.clipboard.writeText(report);
      setMessage("Copied "+heldItems.length+
        " held product names, blueprint IDs and review reasons. Paste the list into our chat.");
    }catch{
      setMessage("Clipboard not available here. Open this page over HTTPS and try again.");
    }
  }
  const reviewed=items.filter(x=>audits[String(x.blueprintId)]);
  const usApproved=reviewed.filter(x=>
    audits[String(x.blueprintId)]?.status==="US_PROVIDER_IDENTIFIED");
  const held=reviewed.filter(x=>
    audits[String(x.blueprintId)]?.status!=="US_PROVIDER_IDENTIFIED");
  const priceReviewed=items.filter(p=>!!priceReviews[String(p.blueprintId)]).length;
  const priceProposed=items.filter(p=>
    priceReviews[String(p.blueprintId)]?.status==="PRICE_PROPOSAL_READY").length;
  const priceHeld=priceReviewed-priceProposed;
  const priceRequestErrors=items.filter(p=>
    priceReviews[String(p.blueprintId)]?.status==="HOLD_SUPPLIER_READ").length;
  const missingShopCosts=items.filter(p=>
    priceReviews[String(p.blueprintId)]?.status==="HOLD_EXACT_SHOP_COST").length;
  const pendingExactChecks=items.filter(p=>
    priceReviews[String(p.blueprintId)]?.status==="SHOP_COST_FOUND_AWAITING_VERIFICATION").length;
  const privateCostRecords=items.filter(p=>
    !!priceReviews[String(p.blueprintId)]?.hiddenCostRecordId).length;
  const privateCostHolds=items.filter(p=>
    priceReviews[String(p.blueprintId)]?.status==="HOLD_PRIVATE_COST_PREPARATION"||
    priceReviews[String(p.blueprintId)]?.status==="HOLD_PRIVATE_RECORD_COST_UNAVAILABLE").length;
  const ambiguousCreationChecks=items.filter(p=>
    priceReviews[String(p.blueprintId)]?.status==="HOLD_AMBIGUOUS_CREATE").length;
  const byCategory=Object.entries(items.reduce((acc,product)=>{
    acc[product.category]=(acc[product.category]??0)+1;return acc;
  },{} as Record<string,number>)).sort((a,b)=>b[1]-a[1]);
  const shown=showAll?items:items.slice(0,25);
  return <main style={{maxWidth:1060,margin:"auto",padding:"24px 16px 60px",
    color:"#3C3036",fontFamily:"Arial,sans-serif",lineHeight:1.55}}>
    <p style={{margin:"0 0 12px"}}><a href="/admin" style={{color:"#652C46",fontWeight:700,textDecoration:"none"}}>← Back to Management</a></p>
    <Link href="/admin/supplier-pricing" style={{color:"#652C46"}}>
      Back to Supplier & Pricing Review
    </Link>
    <h1 style={{color:"#652C46",marginBottom:5}}>NOVÉA · 400 Distinct Products Goal</h1>
    <section style={{background:"#EEF6EF",border:"2px solid #4F8A5E",borderRadius:12,
      padding:18,margin:"14px 0"}}>
      <h2 style={{margin:"0 0 6px",fontSize:20,color:"#2F5E3B"}}>
        Price & Activate Everything</h2>
      <p style={{margin:"0 0 10px",fontSize:14}}>One click runs every step in order:
        turns on already-priced products, checks U.S. suppliers, reads real
        Printify costs, sets $5-profit prices with free U.S. shipping, and
        turns on checkout for everything that passes. No orders, charges or
        production. Approved prices are never changed.</p>
      {!autoStage?
        <button type="button" disabled={running} style={{...btn,
          background:"#4F8A5E",color:"white",border:"none",fontSize:16,
          opacity:running?.6:1}} onClick={()=>startEverything()}>
          Price & Activate Everything</button>:
        <button type="button" style={btn} onClick={stopEverything}>
          Stop (progress is saved)</button>}
      {autoStage&&<p style={{fontWeight:700,color:"#2F5E3B"}}>
        Running… keep this tab open. This can take 30–60 minutes.</p>}
      {autoLog.length>0&&<pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",
        background:"white",border:"1px solid #CFE0D3",borderRadius:8,padding:10,
        maxHeight:340,overflowY:"auto",fontSize:12.5}}>{autoLog.join("\n")}</pre>}
    </section>
    <p>All 400 product styles are already browsable in NOVÉA's main shop.
      This owner-only review checks manufacturing costs and U.S. shipping for
      the 288 additions. Sizes and colors are not counted separately.
      A listing stays visible even when its checkout price is not approved.</p>
    <p style={{margin:"15px 0",fontSize:16}}>
      <Link href="/admin/fixed-prices" style={{
        display:"inline-block",padding:"12px 17px",background:"#EADCE5",
        border:"1px solid #BC96AD",borderRadius:10,color:"#412D3B",
        fontWeight:700,textDecoration:"none"}}>
        Review fixed prices for all 400 products · $5 target
      </Link>
    </p>
    <section style={{background:"#FCF5EB",border:"1px solid #E4D5C7",
      padding:20,borderRadius:12,margin:"16px 0"}}>
      <div style={{display:"flex",flexWrap:"wrap",gap:25,marginBottom:12}}>
        <strong>Target: 288 new styles</strong>
        <strong>Discovered: {items.length}</strong>
        <strong>Supplier checked: {reviewed.length}</strong>
        <strong>U.S. provider identified: {usApproved.length}</strong>
        <strong>Held for review: {held.length}</strong>
        <strong>New customer listings: 288 (browse-only)</strong>
      </div>
      <div style={{height:9,borderRadius:6,background:"#E3DAD6",overflow:"hidden"}}>
        <div style={{height:"100%",width:(items.length?
          100*reviewed.length/items.length:0)+"%",background:"#8F6980"}}/>
      </div>
      <p style={{fontSize:13,color:"#6E5961"}}>
        U.S. provider identified does NOT mean a product is approved to sell.
        For every style, a real Printify shop cost and verified shipping are
        required before proposing a retail price with at least $5 modeled
        contribution after card fees and seasonal allowance.
      </p>
      <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
        <button type="button" disabled={running} style={{
          ...btn,opacity:running?.6:1}} onClick={()=>void start()}>
          {running?"Review running…":items.length===0?
            "Build & Review One 288-Product Batch":
            reviewed.length===items.length?
              "Review Complete":"Resume One 288-Product Batch"}
        </button>
        {running&&<button type="button" style={btn}
          onClick={()=>{cancel.current=true;setMessage(
            "Stopping after the current supplier request. Audit results are saved.");}}>
          Pause & Save Progress
        </button>}
        {held.length>0&&reviewed.length===items.length&&
          <button type="button" disabled={running} style={{
            ...btn,background:"#DDEAE4",opacity:running?.6:1}}
            onClick={()=>void recheckHeld()}>
            Search U.S. Suppliers for {held.length} Held Products
          </button>}
        {held.length>0&&reviewed.length===items.length&&
          <button type="button" disabled={running} style={{
            ...btn,background:"#E4EDDF",opacity:running?.6:1}}
            onClick={()=>void replaceHeld()}>
            Find New U.S. Products to Replace {held.length} Held Styles
          </button>}
        {items.length===288&&usApproved.length>0&&
          <button type="button" disabled={running} style={{
            ...btn,background:"#DCE8F2",opacity:running?.6:1}}
            onClick={()=>void reviewCosts()}>
            {priceRequestErrors>0?"Retry "+priceRequestErrors+" Failed Supplier Requests":
              priceReviewed===288?"Cost Reports Complete":
              priceReviewed>0?"Resume Exact Cost & Shipping Review":
              "Get Actual Prices for "+usApproved.length+" U.S.-Supplier Products"}
          </button>}
        {priceProposed>0&&
          <button type="button" disabled={running} style={{
            ...btn,background:"#E4EDDF",opacity:running?.6:1}}
            onClick={()=>void savePricingSnapshot(items,audits,priceReviews)}>
            Save {priceProposed} Exact Prices to NOVÉA
          </button>}
        {(missingShopCosts>0||privateCostHolds>0)&&items.length===288&&usApproved.length>0&&
          <button type="button" disabled={running} style={{
            ...btn,background:"#E6DCE8",opacity:running?.6:1}}
            onClick={()=>void preparePrivateCosts()}>
            Get Exact Printify Prices for {missingShopCosts+privateCostHolds} Products
          </button>}
        {held.length>0&&
          <button type="button" disabled={running} style={{
            ...btn,background:"#F6EFF3",opacity:running?.6:1}}
            onClick={()=>void copyHeld()}>
            Copy {held.length} Held Product Details
          </button>}
      </div>
      {running&&<p style={{fontSize:13}}>Keep this page open while checking
        suppliers; this is a paced foreground review, not a background job.</p>}
      {message&&<p role="status" style={{fontWeight:650,color:"#652C46"}}>
        {message}
      </p>}
      {priceSyncMessage&&<p role="status" style={{fontSize:13,color:"#365C46"}}>
        {priceSyncMessage}
      </p>}
    </section>
    {items.length===288&&<section style={{background:"#F9FCFE",
      border:"1px solid #CADDE8",borderRadius:12,padding:16,marginTop:16}}>
      <h2 style={{margin:"0 0 8px",fontSize:20,color:"#36536C"}}>
        Exact Printify Costs & Shipping</h2>
      <p style={{margin:"0 0 10px"}}>
        <strong>Reviewed: {priceReviewed}/288</strong> ·
        $5-target preliminary price proposals: <strong>{priceProposed}</strong> ·
        Still blocked: <strong>{priceHeld}</strong>
        {priceRequestErrors>0&&<span> · Supplier request errors:
          <strong> {priceRequestErrors}</strong></span>}
        {missingShopCosts>0&&<span> · Missing exact shop costs:
          <strong> {missingShopCosts}</strong></span>}
        {pendingExactChecks>0&&<span> · Needs final variant/shipping check:
          <strong> {pendingExactChecks}</strong></span>}
        {privateCostRecords>0&&<span> · Private supplier cost records:
          <strong> {privateCostRecords}</strong></span>}
        {privateCostHolds>0&&<span> · Private cost creation issues:
          <strong> {privateCostHolds}</strong></span>}
        {ambiguousCreationChecks>0&&<span> · Check uncertain Printify requests before retry:
          <strong> {ambiguousCreationChecks}</strong></span>}
      </p>
      <p style={{fontSize:13,color:"#625865",margin:"0 0 8px"}}>
        Price calculations require a real matching Printify shop manufacturing cost,
        valid print area, published basic U.S. shipping and at least $5 modeled
        contribution after card fees and the $1 seasonal allowance.
        Supplier-request errors from the earlier checker can be retried.
        Products without an identified U.S. provider remain in supplier review
        while prices for verified providers proceed independently.
        Missing exact shop costs can be obtained through the separate
        owner-authorized UNPUBLISHED cost-record action above. Those private
        Printify templates contain conspicuous DO NOT PRINT artwork and are
        not customer products. They do not place orders or collect payments.
        Nothing is released to customers before exact retail and checkout approval.
      </p>
      {priceProposed>0&&<p role="status" style={{fontSize:13,color:"#35644F"}}>
        Existing verified-cost proposals were recalculated for the lower $5 target
        using saved data. No new supplier requests, payments, or price approvals.
      </p>}
      {priceReviewed>0&&<div style={{maxHeight:360,overflowY:"auto"}}>
        {items.filter(p=>priceReviews[String(p.blueprintId)]).map(p=>{
          const record=priceReviews[String(p.blueprintId)];
          const sample=record.samples?.[0];
          return <div key={p.blueprintId} style={{borderTop:"1px solid #DEE8EA",
            padding:"8px 0",fontSize:13}}>
            <strong>{p.title}</strong> · {record.status}
            {sample&&<span> · Proposed from {"$"}{(sample.proposedRetailCents/100).toFixed(2)}
              · {record.pricedVariants} exact-cost SKU(s)</span>}
            <div style={{color:"#685C65"}}>{record.reason}</div>
          </div>;
        })}
      </div>}
    </section>}
    {byCategory.length>0&&<section style={{background:"white",padding:16,
      border:"1px solid #E5DADD",borderRadius:12}}>
      <h2 style={{margin:"0 0 10px",fontSize:20,color:"#652C46"}}>
        Batch by product category</h2>
      <div style={{display:"flex",gap:9,flexWrap:"wrap"}}>
        {byCategory.map(([category,count])=><span key={category}
          style={{border:"1px solid #DBCFD4",borderRadius:20,
            padding:"7px 12px",fontSize:13}}>{category}: <b>{count}</b></span>)}
      </div>
    </section>}
    {items.length>0&&<section style={{marginTop:25}}>
      <h2 style={{color:"#652C46",fontSize:22}}>All-new product discovery list</h2>
      <p style={{fontSize:13}}>Genuine Printify blueprint names and photos.
        Product research only—no unavailable items will appear in the
        customer shop.</p>
      <div style={{display:"grid",gridTemplateColumns:
        "repeat(auto-fill,minmax(190px,1fr))",gap:12}}>
        {shown.map(p=><article key={p.blueprintId}
          style={{border:"1px solid #DDD1D7",borderRadius:9,
            padding:12,background:"white"}}>
          {p.image&&<img src={p.image} alt={p.title+" — Printify catalog example"}
            loading="lazy" style={{width:"100%",height:130,
              objectFit:"contain",background:"#F8F6F3"}}/>}
          <h3 style={{fontSize:14,margin:"7px 0 3px"}}>{p.title}</h3>
          <p style={{fontSize:12,margin:0,color:"#755E6A"}}>{p.category}</p>
          <p style={{fontSize:12,margin:"7px 0 0"}}>
            {audits[String(p.blueprintId)]?.status==="US_PROVIDER_IDENTIFIED"
              ?"U.S. provider located · Retail not yet approved":
              audits[String(p.blueprintId)]?
                "Supplier review needed":"Awaiting supplier check"}
          </p>
        </article>)}
      </div>
      {items.length>25&&<button type="button" style={{...btn,marginTop:16}}
        onClick={()=>setShowAll(v=>!v)}>
        {showAll?"Show First 25":"Show All "+items.length+" Candidate Products"}
      </button>}
    </section>}
    <p style={{marginTop:25,fontSize:13,color:"#6C5B62"}}>
      No customer checkout, active product registration, Stripe payment,
      supplier order, or Printify manufacturing is triggered by this page.
      Only final verified, priced, owner-approved products count toward
      NOVÉA's goal of 400 purchasable styles.
    </p>
  </main>;
}
