"use client";
import {isHiddenProduct} from "../../../lib/hidden-products";
import {useEffect,useMemo,useRef,useState} from "react";
import {supabase} from "../../../lib/supabase";
import {NOV_PUBLIC_288_STYLES} from "../../../lib/nov-public-288-styles";
import {NOV_LEGACY_STYLES,legacyStyle} from "../../../lib/nov-legacy-styles";
/** Newer catalog first, then older products moving onto the same system. */
const PUBLIC_IDS=new Set(NOV_PUBLIC_288_STYLES.map(s=>s.blueprintId));
const ALL_STYLES:ReadonlyArray<{blueprintId:number;title:string;category?:string}>=[
  ...NOV_PUBLIC_288_STYLES,
  ...NOV_LEGACY_STYLES.filter(s=>!PUBLIC_IDS.has(s.blueprintId))];

/** Owner tool: fix ONE product's sizes/colors and photos right now, and say
 * in plain words what happened. No orders, charges or price changes to
 * already-approved options. */
type Report={listedAdded?:number;templateVariants:number;enabledBefore:number;printAreaBefore:number;
  added:number;priced:number;held:string[];ok:boolean;error?:string;printAreaDetail?:string};

async function ownerPost(path:string,json?:unknown){
  const {data}=await supabase.auth.getSession();
  const token=data.session?.access_token;
  if(!token)throw Error("Sign in to NOVÉA Management first.");
  const r=await fetch(path,{method:"POST",cache:"no-store",
    headers:{Authorization:"Bearer "+token,
      ...(json!==undefined?{"Content-Type":"application/json"}:{})},
    ...(json!==undefined?{body:JSON.stringify(json)}:{})});
  let body:Record<string,unknown>={};
  try{body=await r.json();}catch{/* reported below */}
  if(!r.ok)throw Error(String(body.detail??body.error??("HTTP "+r.status)));
  return body;
}
const HELD:Record<string,string>={
  SUPPLIER_VARIANT_LIMIT:"Printify allows 100 options per product; the rest can't be added.",
};

/** A product with no private cost record: find a supplier (U.S. first,
 * otherwise any country) and create its hidden DO NOT PRINT cost record.
 * Never published, ordered or charged. Safe to repeat: an existing record
 * is reused, not duplicated. */
async function createCostRecord(id:number,title:string):Promise<string>{
  // An older product keeps the supplier it already uses (no substitution).
  const fixed=legacyStyle(id)?.providerId;
  if(fixed){
    const prep=await ownerPost("/api/admin/expansion-288-prepare-costs",{
      confirmed:"prepare_private_unpublished_shop_costs_only",international:true,
      items:[{blueprintId:id,providerId:fixed,title}]});
    const res=(prep.results as Array<{status:string;reason:string}>|undefined)?.[0];
    return res?.status==="PRICE_PROPOSAL_READY"?"":(res?.reason||res?.status||"Cost record could not be created");
  }
  const audit=await ownerPost("/api/admin/expansion-288",{ids:[id],international:true});
  const rev=(audit.reviewed as Array<{blueprintId:number;usProviderId:number|null;
    candidates?:number[];reason:string}>|undefined)?.find(x=>x.blueprintId===id);
  const providers=[...new Set([rev?.usProviderId,...(rev?.candidates??[])])]
    .filter((x):x is number=>typeof x==="number"&&x>0);
  if(!providers.length)return "No supplier found: "+(rev?.reason??"lookup failed");
  let last="Cost record could not be created";
  // Try each supplier (U.S. first) until one ships this product to the U.S.
  for(const providerId of providers){
    const prep=await ownerPost("/api/admin/expansion-288-prepare-costs",{
      confirmed:"prepare_private_unpublished_shop_costs_only",international:true,
      items:[{blueprintId:id,providerId,title}]});
    const res=(prep.results as Array<{status:string;reason:string}>|undefined)?.[0];
    if(res?.status==="PRICE_PROPOSAL_READY")return "";
    last=res?.reason||res?.status||last;
    if(/multiple existing/i.test(last))return last;
  }
  return last;
}
type Row={id:number;title:string;offered:number;onSale:number;added:number;problem:string};
const SAVE="novea-fix-all-v1";
function loadRows():Row[]{try{return JSON.parse(localStorage.getItem(SAVE)??"[]") as Row[];}catch{return [];}}
function saveRows(r:Row[]){try{localStorage.setItem(SAVE,JSON.stringify(r));}catch{/* fine */}}

export default function FixProduct(){
  const [query,setQuery]=useState("");
  const [allRows,setAllRows]=useState<Row[]>([]);
  const [allBusy,setAllBusy]=useState(false);
  const [allNote,setAllNote]=useState("");
  const stopRef=useRef(false);
  useEffect(()=>{setAllRows(loadRows());},[]);
  const [photoBusy,setPhotoBusy]=useState(false);
  const [photoNote,setPhotoNote]=useState("");
  const photoStop=useRef(false);
  async function makeAllPhotos(){
    photoStop.current=false;setPhotoBusy(true);let made=0,waits=0;
    try{
      for(;;){
        if(photoStop.current){setPhotoNote("Paused. "+made+" photos made. Click again to continue.");break;}
        const r=await ownerPost("/api/cron/option-photos?limit=2");
        if(r.busy===true){
          setPhotoNote("Waiting for the automatic photo job to finish its turn… ("+made+" made so far)");
          if(++waits>40)break;
          await new Promise(res=>setTimeout(res,20000));continue;
        }
        waits=0;
        for(const x of Array.isArray(r.results)?r.results as Array<Record<string,unknown>>:[])
          if(typeof x.photos==="number")made+=x.photos;
        if(r.complete===true||!Number(r.processed??0)){
          setPhotoNote("All done. "+made+" color/style photos made this run.");break;}
        setPhotoNote("Making photos… "+made+" made"+
          (Number.isFinite(Number(r.done))&&Number.isFinite(Number(r.styles))?
            " · product "+String(r.done)+" of "+String(r.styles):"")+". Keep this tab open.");
        await new Promise(res=>setTimeout(res,2000));
      }
    }catch(e){setPhotoNote("Stopped: "+(e instanceof Error?e.message:"unavailable")+". Click again to continue.");}
    finally{setPhotoBusy(false);}
  }
  async function fixAll(fresh:boolean,retryProblems=false){
    stopRef.current=false;setAllBusy(true);
    let rows=fresh?[]:loadRows();
    if(retryProblems)rows=rows.filter(r=>!r.problem);
    rows=rows.filter(r=>!isHiddenProduct(r.id));
    const done=new Set(rows.map(r=>r.id));
    const list=ALL_STYLES.filter(s=>!done.has(s.blueprintId)&&!isHiddenProduct(s.blueprintId));
    for(const [i,s] of list.entries()){
      if(stopRef.current)break;
      setAllNote("Fixing "+(rows.length+1)+" of "+ALL_STYLES.length+": "+s.title+"…");
      const row:Row={id:s.blueprintId,title:s.title,offered:0,onSale:0,added:0,problem:""};
      for(let attempt=0;attempt<3;attempt++){
        try{
          let r=await ownerPost("/api/cron/recover-owner-prices?blueprintId="+s.blueprintId);
          if(r.found===false){
            setAllNote("Creating a cost record for "+s.title+"…");
            const why=await createCostRecord(s.blueprintId,s.title);
            r=await ownerPost("/api/cron/recover-owner-prices?blueprintId="+s.blueprintId);
            if(r.found===false){row.problem=why||"No private cost record yet";break;}
          }
          const reps=(r.reports as Report[]??[]);
          row.offered=reps.reduce((a,x)=>a+(x.templateVariants||0),0);
          row.added=reps.reduce((a,x)=>a+(x.added||0)+(x.listedAdded||0),0);
          row.onSale=Number(r.optionsOnSale??0);
          const errs=reps.filter(x=>x.error).map(x=>"Printify: "+x.error);
          const held=[...new Set(reps.flatMap(x=>x.held))].map(h=>HELD[h]??h);
          const detail=reps.map(x=>x.printAreaDetail).find(Boolean);
          if(detail)held.push("("+detail+")");
          row.problem=[...errs,...held].join(" · ");
          if(!row.problem&&row.onSale===0)row.problem="Nothing on sale (price check didn't pass)";
          break;
        }catch(e){
          row.problem="Stopped: "+(e instanceof Error?e.message:"unavailable");
          if(/sign in/i.test(row.problem)){stopRef.current=true;break;}
          await new Promise(res=>setTimeout(res,15000));
        }
      }
      if(stopRef.current&&/sign in/i.test(row.problem)){setAllNote(row.problem);break;}
      rows=[...rows,row];saveRows(rows);setAllRows(rows);
      if(i<list.length-1)await new Promise(res=>setTimeout(res,1500));
    }
    setAllNote(stopRef.current?"Paused. Click Continue to pick up where it stopped.":
      "Finished all "+rows.length+" products.");
    setAllBusy(false);
  }
  const [busy,setBusy]=useState<number|null>(null);
  const [lines,setLines]=useState<string[]>([]);
  // Every product the shop shows, so "Fix one product" can find any of them
  // (some newer products are only in the shop catalog, not the lists above).
  const [shopStyles,setShopStyles]=useState<Array<{blueprintId:number;title:string;category?:string}>>([]);
  useEffect(()=>{
    fetch("/api/expansion-catalog",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{
      const items=Array.isArray(j?.items)?j.items as Array<{blueprintId:unknown;title:unknown;category?:unknown}>:[];
      setShopStyles(items.filter(x=>Number.isSafeInteger(x.blueprintId)&&typeof x.title==="string")
        .map(x=>({blueprintId:x.blueprintId as number,title:x.title as string,
          category:typeof x.category==="string"?x.category:undefined})));
    }).catch(()=>{/* search still covers the main lists */});
  },[]);
  const matches=useMemo(()=>{
    const q=query.trim().toLowerCase();
    if(q.length<2)return [];
    const seen=new Set<number>();
    return [...ALL_STYLES,...shopStyles].filter(s=>{
      if(seen.has(s.blueprintId)||!s.title.toLowerCase().includes(q))return false;
      seen.add(s.blueprintId);return true;
    }).slice(0,12);
  },[query,shopStyles]);
  async function fix(id:number,title:string){
    setBusy(id);
    const out:string[]=["Fixing "+title+"…"];
    setLines([...out]);
    try{
      const r=await ownerPost("/api/cron/recover-owner-prices?blueprintId="+id);
      if(r.found===false){
        out.push("This product has no private cost record yet. Run the green "+
          "Price & Activate Everything button once; it creates it.");
      }else{
        for(const rep of (r.reports as Report[]??[])){
          if(rep.error){out.push("Printify said: "+rep.error);continue;}
          if(rep.listedAdded)out.push("Added "+rep.listedAdded+" sizes/colors to the Printify cost record.");
          out.push("Printify offers "+rep.templateVariants+" options for this product. "+
            "Before: "+rep.printAreaBefore+" were set up. "+
            (rep.added?"Added "+rep.added+" more sizes/colors.":"Nothing new to add.")+" "+
            "Now priced: "+rep.priced+".");
          for(const h of new Set(rep.held))out.push("Note: "+(HELD[h]??h));
          if(rep.printAreaDetail)out.push("Detail: "+rep.printAreaDetail);
        }
        out.push("On sale now: "+String(r.optionsOnSale??0)+" options (each at $5+ profit).");
      }
      setLines([...out]);
      out.push("Making photos of each option…");setLines([...out]);
      try{
        const p=await ownerPost("/api/cron/option-photos?redo=1&blueprintId="+id);
        const res=Array.isArray(p.results)?p.results as Array<Record<string,unknown>>:[];
        out.push(p.busy?"Photos are already being made for another product; they'll follow automatically.":
          res.length&&typeof res[0].photos==="number"?"Photos ready for "+res[0].photos+" options."+
            (res[0].note?" ("+String(res[0].note)+")":"")+
            (res[0].rejectedSample?"\nExample of a skipped picture: "+String(res[0].rejectedSample):""):
          res.length&&res[0].error?"Photos: "+String(res[0].error):"Photos are up to date.");
      }catch(e){out.push("Photos: "+(e instanceof Error?e.message:"unavailable"));}
      out.push("Done. Refresh the shop page to see it.");
    }catch(e){
      out.push("Stopped: "+(e instanceof Error?e.message:"unavailable"));
    }
    setLines([...out]);setBusy(null);
  }
  return <main style={{maxWidth:760,margin:"30px auto",padding:"0 18px",
    fontFamily:"system-ui,sans-serif",color:"#3b2a31"}}>
    <p style={{margin:"0 0 12px"}}><a href="/admin" style={{color:"#652C46",fontWeight:700,textDecoration:"none"}}>← Back to Management</a></p>
    <h1 style={{color:"#652C46"}}>Fix all products</h1>
    <p>Fixes every product, one after another: adds all sizes and colors Printify
      offers (each at $5+ profit) and puts them on sale. It takes about an hour.
      Keep this tab open and the laptop awake. If it stops, click <b>Continue</b>;
      it picks up where it left off. Photos follow automatically afterward.</p>
    <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
      <button type="button" disabled={allBusy||busy!==null} onClick={()=>fixAll(allRows.length===0)}
        style={{background:"#4F8A5E",color:"white",border:"none",borderRadius:10,
        padding:"14px 22px",fontWeight:800,fontSize:17,cursor:"pointer",opacity:allBusy?.6:1}}>
        {allBusy?"Fixing…":allRows.length&&allRows.length<ALL_STYLES.length?"Continue":"Fix ALL products"}</button>
      {allBusy&&<button type="button" onClick={()=>{stopRef.current=true;}}
        style={{border:"1px solid #b9a2af",background:"white",borderRadius:10,padding:"14px 18px"}}>Pause</button>}
      {!allBusy&&allRows.some(r=>r.problem)&&<button type="button" onClick={()=>fixAll(false,true)}
        style={{background:"#652C46",color:"white",border:"none",borderRadius:10,
        padding:"14px 22px",fontWeight:800,fontSize:17,cursor:"pointer"}}>
        Retry the {allRows.filter(r=>r.problem).length} that need attention</button>}
      {!allBusy&&allRows.length>0&&<button type="button" onClick={()=>fixAll(true)}
        style={{border:"1px solid #b9a2af",background:"white",borderRadius:10,padding:"14px 18px"}}>Start over</button>}
    </div>
    {allNote&&<p style={{fontWeight:700}}>{allNote}</p>}
    {allRows.length>0&&<div style={{background:"#f7f3f5",border:"1px solid #e3d6dc",borderRadius:10,padding:14,fontSize:14}}>
      <b>{allRows.length} done · {allRows.filter(r=>!r.problem).length} fine · {allRows.reduce((a,r)=>a+r.added,0)} sizes/colors added · {allRows.filter(r=>r.problem).length} need attention</b>
      {allRows.some(r=>r.problem)&&<table style={{width:"100%",marginTop:10,borderCollapse:"collapse"}}>
        <thead><tr style={{textAlign:"left"}}><th>Product</th><th>On sale / offered</th><th>Why</th></tr></thead>
        <tbody>{allRows.filter(r=>r.problem).map(r=><tr key={r.id} style={{borderTop:"1px solid #e3d6dc"}}>
          <td>{r.title}</td><td>{r.onSale} / {r.offered}</td><td>{r.problem}</td></tr>)}</tbody>
      </table>}
      <details style={{marginTop:10}}><summary>All products</summary>
        <table style={{width:"100%",borderCollapse:"collapse"}}><tbody>{allRows.map(r=><tr key={r.id} style={{borderTop:"1px solid #eee"}}>
          <td>{r.title}</td><td>{r.onSale} on sale of {r.offered}</td><td>{r.added?"+"+r.added:""}</td></tr>)}</tbody></table>
      </details>
    </div>}
    <h2 style={{color:"#652C46",marginTop:34}}>Make color photos for all products</h2>
    <p>Makes a real photo for every color and style, so the shop picture matches what
      the shopper picks. Run it after Fix all products finishes. Keep the tab open;
      if it stops, click again and it continues.</p>
    <div style={{display:"flex",gap:10}}>
      <button type="button" disabled={photoBusy||allBusy} onClick={()=>void makeAllPhotos()}
        style={{background:"#4F8A5E",color:"white",border:"none",borderRadius:10,
        padding:"14px 22px",fontWeight:800,fontSize:17,cursor:"pointer",opacity:photoBusy?.6:1}}>
        {photoBusy?"Making photos…":"Make all photos"}</button>
      {photoBusy&&<button type="button" onClick={()=>{photoStop.current=true;}}
        style={{border:"1px solid #b9a2af",background:"white",borderRadius:10,padding:"14px 18px"}}>Pause</button>}
    </div>
    {photoNote&&<p style={{fontWeight:700}}>{photoNote}</p>}
    <h2 style={{color:"#652C46",marginTop:34}}>Fix one product</h2>
    <p style={{background:"#EEF6EF",border:"1px solid #4F8A5E",borderRadius:10,padding:10}}>
      Read-only checks: <a href="/admin/checks" style={{fontWeight:700,color:"#2F5E3B"}}>Low profits &amp; new Printify products →</a></p>
    <p>Type a product name, then click <b>Fix</b>. It adds every size and color
      Printify offers (priced at $5+ profit), makes its option photos, and tells
      you what happened. No orders or charges; approved prices stay the same.</p>
    <input value={query} onChange={e=>setQuery(e.target.value)} autoFocus
      placeholder="e.g. 1/4-Zip Sweater" style={{width:"100%",fontSize:18,padding:12,
      border:"2px solid #b9a2af",borderRadius:10,boxSizing:"border-box"}}/>
    <ul style={{listStyle:"none",padding:0}}>
      {matches.map(s=><li key={s.blueprintId} style={{display:"flex",alignItems:"center",
        justifyContent:"space-between",gap:12,padding:"10px 0",borderBottom:"1px solid #eee"}}>
        <span>{s.title} <small style={{color:"#8a7a80"}}>({s.category})</small></span>
        <button type="button" disabled={busy!==null} onClick={()=>fix(s.blueprintId,s.title)}
          style={{background:"#4F8A5E",color:"white",border:"none",borderRadius:8,
          padding:"10px 16px",fontWeight:700,cursor:"pointer",opacity:busy!==null?.6:1}}>
          {busy===s.blueprintId?"Fixing…":"Fix"}</button>
      </li>)}
    </ul>
    {lines.length>0&&<pre style={{whiteSpace:"pre-wrap",background:"#f7f3f5",
      border:"1px solid #e3d6dc",borderRadius:10,padding:14,fontSize:14}}>
      {lines.join("\n")}</pre>}
    <ChangePrices titles={[...new Set([...ALL_STYLES,...shopStyles].map(s=>s.title))]}/>
  </main>;
}

/** Owner tool: change the customer price of single options. Shows Printify's
 * current cost, shipping and the profit at each price before saving. */
type PriceRow={variantId:number;option:string;priceCents:number;costCents:number;costIsLive:boolean;shippingCents:number;profitCents:number;shopperPaysShipping?:boolean};
const money=(c:number)=>(c<0?"-$":"$")+(Math.abs(c)/100).toFixed(2);
const toCents99=(text:string)=>{const n=Number(text.replace(/[^0-9.]/g,""));if(!Number.isFinite(n)||n<=0)return null;return Math.max(199,Math.floor(n)*100+99);};
function ChangePrices({titles}:{titles:string[]}){
  const [q,setQ]=useState("");
  const [title,setTitle]=useState<string|null>(null);
  const [rows,setRows]=useState<PriceRow[]>([]);
  const [edits,setEdits]=useState<Record<number,string>>({});
  const [msg,setMsg]=useState("");
  const [busy,setBusy]=useState(false);
  // Owner 1/1 (onesie): who prints it, which spots the cost is for, and a cheaper U.S. company.
  type Info={blueprintId?:number;printer?:string;spots?:string[];canPriceOneSpot?:boolean};
  type Cheaper={printer:string;options:number;optionsNow:number;costs?:{low:number;high:number;ship:number}};
  const [info,setInfo]=useState<Info>({});
  const [other,setOther]=useState<Cheaper|null>(null);
  const spotName=(s:string)=>s.replace(/_/g," ");
  const nowTotal=rows.length?Math.max(...rows.map(r=>r.costCents+r.shippingCents)):0;
  const otherTotal=other?.costs?other.costs.high+other.costs.ship:0;
  async function oneSpot(){
    if(!title)return;setBusy(true);setMsg("Asking Printify for the one-spot cost…");
    try{const r=await ownerPost("/api/admin/price-tool",{action:"oneSpot",title}) as Info&{spot:string;beforeCents:number|null;afterCents:number|null;options?:PriceRow[]};
      setRows(r.options??rows);setInfo(r);
      setMsg(r.beforeCents===null||r.afterCents===null?"Done, but Printify hasn't sent the new cost yet. Open this product again in a minute.":
        "Done. Printify's cost for printing the "+spotName(r.spot)+" only: "+money(r.afterCents)+" (it was showing "+money(r.beforeCents)+").");}
    catch(e){setMsg(e instanceof Error?e.message:"Could not check.");}
    setBusy(false);
  }
  async function cheaper(step:"switchCheck"|"switchConfirm"){
    if(!title||!info.blueprintId)return;
    setBusy(true);setMsg(step==="switchCheck"?"Checking other U.S. print companies… (up to a minute)":"Switching…");
    try{const r=await ownerPost("/api/admin/print-locations",{action:step,id:info.blueprintId,cheaper:true}) as Cheaper;
      if(step==="switchCheck"){setOther(r);setMsg("");}
      else{const t=title;await load(t);setMsg("Switched to "+r.printer+". Your prices and the new costs are shown above.");}}
    catch(e){setMsg(e instanceof Error?e.message:"Could not check.");}
    setBusy(false);
  }
  const found=useMemo(()=>{const s=q.trim().toLowerCase();return s.length<2?[]:titles.filter(t=>t.toLowerCase().includes(s)).slice(0,10);},[q,titles]);
  async function load(t:string){
    setBusy(true);setMsg("Loading Printify's current costs…");setTitle(t);setRows([]);setEdits({});setInfo({});setOther(null);
    try{const r=await ownerPost("/api/admin/price-tool",{action:"load",title:t}) as Info&{options?:PriceRow[]};setRows(r.options??[]);setInfo(r);setMsg("");}
    catch(e){setMsg(e instanceof Error?e.message:"Could not load.");}
    setBusy(false);
  }
  useEffect(()=>{const t=new URLSearchParams(window.location.search).get("price");
    if(t){setQ(t);void load(t);}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const fee=(c:number)=>Math.ceil(c*0.029)+30;
  const proposed=(r:PriceRow)=>{const e=edits[r.variantId];return e===undefined?null:toCents99(e);};
  async function save(){
    if(!title)return;
    const prices:Record<string,number>={};
    for(const r of rows){const p=proposed(r);if(p!==null&&p!==r.priceCents)prices[String(r.variantId)]=p;}
    if(!Object.keys(prices).length){setMsg("No price changes to save.");return;}
    if(!window.confirm("Save "+Object.keys(prices).length+" new price(s) for "+title+"? Shoppers see them within about a minute."))return;
    setBusy(true);setMsg("Saving…");
    try{const r=await ownerPost("/api/admin/price-tool",{action:"save",title,prices}) as {changed?:string[];options?:PriceRow[]};
      setRows(r.options??rows);setEdits({});setMsg("Saved: "+(r.changed??[]).join(", "));}
    catch(e){setMsg(e instanceof Error?e.message:"Could not save.");}
    setBusy(false);
  }
  const cell={padding:"6px 8px",borderBottom:"1px solid #eee",fontSize:14} as const;
  return <section style={{marginTop:40}}>
    <h2 style={{color:"#652C46"}}>Change prices</h2>
    <p>Pick a product to see each option's <b>Printify cost</b>, shipping, your price and your <b>profit</b> (after the card fee).
      Type a new price (it rounds to .99) and click <b>Save prices</b>. A price that would lose money can't be saved.</p>
    <input value={q} onChange={e=>setQ(e.target.value)} placeholder="e.g. Kids Fine Jersey Tee"
      style={{width:"100%",fontSize:18,padding:12,border:"2px solid #b9a2af",borderRadius:10,boxSizing:"border-box"}}/>
    {found.length>0&&!title&&<ul style={{listStyle:"none",padding:0}}>{found.map(t=><li key={t} style={{padding:"8px 0",borderBottom:"1px solid #eee",display:"flex",justifyContent:"space-between",gap:10}}>
      <span>{t}</span><button type="button" disabled={busy} onClick={()=>void load(t)}
        style={{background:"#652C46",color:"white",border:"none",borderRadius:8,padding:"8px 14px",fontWeight:700,cursor:"pointer"}}>Prices</button></li>)}</ul>}
    {title&&<div style={{marginTop:14}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}>
        <b style={{fontSize:17}}>{title}</b>
        <button type="button" onClick={()=>{setTitle(null);setRows([]);setEdits({});setMsg("");}}
          style={{border:"1px solid #b9a2af",background:"white",borderRadius:8,padding:"6px 12px",cursor:"pointer"}}>Choose another product</button>
      </div>
      {rows.length>0&&<>
        <div style={{background:"#f7f3f5",borderRadius:10,padding:12,margin:"12px 0",lineHeight:1.6}}>
          {info.printer&&<>Printed by <b>{info.printer}</b><br/></>}
          {!!info.spots?.length&&<>This cost is for printing on: <b>{info.spots.map(spotName).join(" + ")}</b></>}
          {info.canPriceOneSpot&&<p style={{margin:"8px 0"}}>That&apos;s more than one spot, so the cost looks higher than an ordinary order.{" "}
            <button type="button" disabled={busy} onClick={()=>void oneSpot()}
              style={{background:"#652C46",color:"white",border:"none",borderRadius:8,padding:"8px 14px",fontWeight:700,cursor:"pointer"}}>Show the one-spot cost</button></p>}
          {!other?<p style={{margin:"8px 0 0"}}><button type="button" disabled={busy||!info.blueprintId} onClick={()=>void cheaper("switchCheck")}
            style={{background:"white",color:"#652C46",border:"1px solid #652C46",borderRadius:8,padding:"8px 14px",fontWeight:700,cursor:"pointer"}}>Look for a cheaper U.S. print company</button></p>:
          other.costs&&<p style={{margin:"8px 0 0"}}><b>{other.printer}</b>: {money(other.costs.high)} + {money(other.costs.ship)} shipping, {other.options} options (you have {other.optionsNow} now).{" "}
            {otherTotal<nowTotal?<button type="button" disabled={busy} onClick={()=>{if(window.confirm("Switch "+title+" to "+other.printer+"? New orders would be printed there."))void cheaper("switchConfirm");}}
              style={{background:"#4F8A5E",color:"white",border:"none",borderRadius:8,padding:"8px 14px",fontWeight:700,cursor:"pointer"}}>Switch and save {money(nowTotal-otherTotal)} each</button>:<b>Not cheaper, so stay where you are.</b>}</p>}
        </div>
        <p style={{margin:"10px 0"}}>Set all to: <input placeholder="23.99" style={{width:90,padding:6}} onKeyDown={e=>{if(e.key==="Enter"){const v=(e.target as HTMLInputElement).value;setEdits(Object.fromEntries(rows.map(r=>[r.variantId,v])));}}}/> <small>(press Enter)</small></p>
        <div style={{overflowX:"auto"}}><table style={{borderCollapse:"collapse",width:"100%"}}>
          <thead><tr style={{textAlign:"left",background:"#f7f3f5"}}>
            <th style={cell}>Option</th><th style={cell}>Printify</th><th style={cell}>Shipping</th><th style={cell}>Your price</th><th style={cell}>Profit</th><th style={cell}>New price</th><th style={cell}>New profit</th></tr></thead>
          <tbody>{rows.map(r=>{const p=proposed(r);const np=p===null?null:r.shopperPaysShipping?p-r.costCents-fee(p+r.shippingCents):p-r.costCents-r.shippingCents-fee(p);
            return <tr key={r.variantId}>
              <td style={cell}>{r.option}</td>
              <td style={cell}>{money(r.costCents)}{r.costIsLive?"":" *"}</td>
              <td style={cell}>{money(r.shippingCents)}{r.shopperPaysShipping&&<><br/><small>shopper pays</small></>}</td>
              <td style={cell}>{money(r.priceCents)}</td>
              <td style={{...cell,color:r.profitCents<500?"#b3261e":"#2F6B3E",fontWeight:700}}>{money(r.profitCents)}</td>
              <td style={cell}><input value={edits[r.variantId]??""} placeholder={(r.priceCents/100).toFixed(2)}
                onChange={e=>setEdits(x=>({...x,[r.variantId]:e.target.value}))} style={{width:80,padding:5}}/></td>
              <td style={{...cell,color:np===null?"#999":np<0?"#b3261e":np<500?"#b26a00":"#2F6B3E",fontWeight:700}}>
                {np===null?"—":money(np)}{np!==null&&p!==null?" ("+money(p)+")":""}</td>
            </tr>;})}</tbody>
        </table></div>
        <p style={{fontSize:13,color:"#6b5a62"}}>Red = under $5 profit. Profit is after Printify's cost, shipping and the card fee.
          {rows.some(r=>!r.costIsLive)?" * = Printify's current cost couldn't be read; the saved cost is shown.":""}</p>
        <button type="button" disabled={busy} onClick={()=>void save()}
          style={{background:"#4F8A5E",color:"white",border:"none",borderRadius:8,padding:"12px 18px",fontWeight:700,cursor:"pointer",fontSize:16}}>Save prices</button>
      </>}
    </div>}
    {msg&&<p style={{marginTop:10,fontWeight:700}}>{msg}</p>}
  </section>;
}
