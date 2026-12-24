"use client";
import {useEffect,useMemo,useState} from "react";
import {supabase} from "../../../lib/supabase";
import {isHiddenProduct,isHiddenTitle} from "../../../lib/hidden-products";
import {NOV_PUBLIC_288_STYLES} from "../../../lib/nov-public-288-styles";
import {NOV_LEGACY_STYLES} from "../../../lib/nov-legacy-styles";

/** Owner checks that only LOOK. Nothing here changes prices, products,
 * Printify, orders or charges. */
async function ownerPost(path:string,json:unknown){
  const {data}=await supabase.auth.getSession();
  const token=data.session?.access_token;
  if(!token)throw Error("Sign in to NOVÉA Management first.");
  const r=await fetch(path,{method:"POST",cache:"no-store",
    headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(json)});
  let body:Record<string,unknown>={};
  try{body=await r.json();}catch{/* reported below */}
  if(!r.ok)throw Error(String(body.error??("HTTP "+r.status)));
  return body;
}
const money=(c:number)=>(c<0?"-$":"$")+(Math.abs(c)/100).toFixed(2);
const BENCHMARK=500;
type Option={variantId:number;option:string;priceCents:number;costCents:number;costIsLive:boolean;shippingCents:number;profitCents:number};
type Low={title:string;options:Option[]};
type CatalogItem={blueprintId:number;title:string;brand:string;model:string};
const norm=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const box={border:"1px solid #e3d6dc",borderRadius:12,padding:"16px 18px",background:"white",marginTop:22} as const;
const btn={background:"#652C46",color:"white",border:"none",borderRadius:8,padding:"12px 18px",fontWeight:700,cursor:"pointer",fontSize:16} as const;
const cell={padding:"6px 8px",borderBottom:"1px solid #eee",fontSize:14,textAlign:"left"} as const;

export default function Checks(){
  // ---- Low profit ----
  const [lowBusy,setLowBusy]=useState(false);
  const [lowNote,setLowNote]=useState("");
  const [low,setLow]=useState<Low[]>([]);
  const [failed,setFailed]=useState<string[]>([]);
  async function findLow(){
    setLowBusy(true);setLow([]);setFailed([]);setLowNote("Getting your product list…");
    try{
      const {titles}=await ownerPost("/api/admin/price-tool",{action:"list"}) as {titles?:string[]};
      const list=titles??[];const found:Low[]=[];const bad:string[]=[];let done=0;
      const worker=async()=>{
        for(;;){const t=list.shift();if(!t)return;
          try{const v=await ownerPost("/api/admin/price-tool",{action:"load",title:t}) as {options?:Option[]};
            const under=(v.options??[]).filter(o=>o.profitCents<BENCHMARK);
            if(under.length){found.push({title:t,options:under});setLow([...found].sort((a,b)=>a.title.localeCompare(b.title)));}
          }catch{bad.push(t);setFailed([...bad]);}
          done++;setLowNote("Checked "+done+" of "+(titles??[]).length+" products…");
        }};
      await Promise.all([worker(),worker(),worker()]);
      const n=found.reduce((s,x)=>s+x.options.length,0);
      setLowNote(n?"Done. "+n+" option(s) in "+found.length+" product(s) make under $5. Nothing was changed.":
        "Done. All "+done+" products make $5 or more on every option. Nothing was changed.");
    }catch(e){setLowNote(e instanceof Error?e.message:"Check stopped.");}
    setLowBusy(false);
  }

  // ---- Free page sign-ups ----
  type Sub={email:string;newsletter:boolean;joinedAt:string;sends?:number;unsubscribedAt?:string};
  const [subs,setSubs]=useState<Sub[]|null>(null);
  const [subNote,setSubNote]=useState("");
  async function loadSubs(){
    setSubNote("Loading sign-ups…");
    try{const r=await ownerPost("/api/admin/free-page-subscribers",{}) as {subscribers?:Sub[]};setSubs(r.subscribers??[]);setSubNote("");}
    catch(e){setSubNote(e instanceof Error?e.message:"Could not load.");}
  }
  function downloadCsv(){
    if(!subs)return;
    const rows=[["email","newsletter","joined","emails_sent","unsubscribed"],...subs.map(s=>[s.email,s.newsletter&&!s.unsubscribedAt?"yes":"no",s.joinedAt.slice(0,10),String(s.sends??1),s.unsubscribedAt?s.unsubscribedAt.slice(0,10):""])];
    const csv=rows.map(r=>r.map(v=>'"'+v.replace(/"/g,'""')+'"').join(",")).join("\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="novea-free-page-signups.csv";a.click();
  }

  // ---- Print spots ----
  const [spotBusy,setSpotBusy]=useState(false);
  const [spotNote,setSpotNote]=useState("");
  const [spotRows,setSpotRows]=useState<Array<{title:string;positions:string[]}>>([]);
  async function findSpots(){
    setSpotBusy(true);setSpotRows([]);setSpotNote("Getting your product list…");
    try{
      const {titles}=await ownerPost("/api/admin/price-tool",{action:"list"}) as {titles?:string[]};
      const list=[...(titles??[])];const total=list.length;const found:Array<{title:string;positions:string[]}>=[];let done=0;
      const worker=async()=>{for(;;){const t=list.shift();if(!t)return;
        try{const r=await ownerPost("/api/admin/price-tool",{action:"spot",title:t}) as {positions?:string[]};
          const pos=r.positions??[];
          if(pos.some(x=>/back|sleeve/.test(x))){found.push({title:t,positions:pos});setSpotRows([...found].sort((a,b)=>a.title.localeCompare(b.title)));}
        }catch{/* skipped */}
        done++;setSpotNote("Checked "+done+" of "+total+"…");}};
      await Promise.all([worker(),worker(),worker()]);
      setSpotNote(found.length?"Done. "+found.length+" product(s) print on a back or sleeve. Nothing was changed.":"Done. No product prints on a back or sleeve. Nothing was changed.");
    }catch(e){setSpotNote(e instanceof Error?e.message:"Check stopped.");}
    setSpotBusy(false);
  }

  // ---- New Printify products ----
  const [newBusy,setNewBusy]=useState(false);
  const [newNote,setNewNote]=useState("");
  const [missing,setMissing]=useState<CatalogItem[]>([]);
  const [filter,setFilter]=useState("");
  type Price={fromCents:number|null;usFromCents:number|null;printers:number};
  const [priceMap,setPriceMap]=useState<Record<number,Price>>({});
  const [priceBusy,setPriceBusy]=useState(false);
  const [priceNote,setPriceNote]=useState("");
  async function loadPrices(list:CatalogItem[]){
    const todo=list.filter(m=>!priceMap[m.blueprintId]).map(m=>m.blueprintId);
    if(!todo.length){setPriceNote("Prices already shown.");return;}
    setPriceBusy(true);let done=0;
    for(let i=0;i<todo.length;i+=10){
      try{
        const r=await ownerPost("/api/admin/printify-catalog",{action:"prices",ids:todo.slice(i,i+10)}) as {prices?:Array<Price&{blueprintId:number}>};
        const add:Record<number,Price>={};for(const p of r.prices??[])add[p.blueprintId]=p;
        setPriceMap(m=>({...m,...add}));
      }catch{/* keep going */}
      done=Math.min(todo.length,i+10);setPriceNote(`Getting prices… ${done} of ${todo.length}`);
    }
    setPriceNote(`Prices shown for ${done} products. Printify's cost only (before shipping and your profit).`);setPriceBusy(false);
  }
  const [shop,setShop]=useState<Array<{blueprintId:number;title:string}>>([]);
  useEffect(()=>{
    fetch("/api/expansion-catalog",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{
      const items=Array.isArray(j?.items)?j.items as Array<{blueprintId:unknown;title:unknown}>:[];
      setShop(items.filter(x=>Number.isSafeInteger(x.blueprintId)&&typeof x.title==="string")
        .map(x=>({blueprintId:x.blueprintId as number,title:x.title as string})));
    }).catch(()=>{/* lists below still used */});
  },[]);
  async function findNew(){
    setNewBusy(true);setMissing([]);setNewNote("Reading Printify's catalog…");
    try{
      const {items}=await ownerPost("/api/admin/printify-catalog",{}) as {items?:CatalogItem[]};
      const all=items??[];
      const mine=[...NOV_PUBLIC_288_STYLES,...NOV_LEGACY_STYLES,...shop];
      const ids=new Set(mine.map(s=>s.blueprintId));
      const names=new Set(mine.map(s=>norm(s.title)));
      const out=all.filter(b=>!ids.has(b.blueprintId)&&!names.has(norm(b.title))&&
        !isHiddenProduct(b.blueprintId)&&!isHiddenTitle(b.title)).sort((a,b)=>a.title.localeCompare(b.title));
      setMissing(out);
      setNewNote("Printify offers "+all.length+" products. "+out.length+" are not on your site"+
        " (calendars, books and other print-inside items you hid are left out). Nothing was added or changed.");
    }catch(e){setNewNote(e instanceof Error?e.message:"Check stopped.");}
    setNewBusy(false);
  }
  const shown=useMemo(()=>{const q=filter.trim().toLowerCase();
    return q?missing.filter(m=>(m.title+" "+m.brand+" "+m.model).toLowerCase().includes(q)):missing;},[missing,filter]);

  return <main style={{maxWidth:860,margin:"30px auto",padding:"0 18px",fontFamily:"Arial, sans-serif",color:"#493B43"}}>
    <a href="/admin">← NOVÉA Management</a>
    <h1 style={{color:"#652C46"}}>Store checks</h1>
    <p style={{background:"#EEF6EF",border:"1px solid #4F8A5E",borderRadius:10,padding:12}}>
      These buttons only <b>look</b>. They never change prices, products, Printify, orders or charges. Run them anytime.</p>

    <section style={box}>
      <h2 style={{marginTop:0}}>Free coloring page sign-ups</h2>
      <p style={{margin:"0 0 10px"}}><a href="/admin/clean-previews" style={{color:"#652C46",fontWeight:700}}>Make clean preview pictures for the free printables →</a></p>
      <p>People who asked for the free pages at <a href="/free-coloring-pages">/free-coloring-pages</a>. &quot;Newsletter&quot; means they agreed to more emails.</p>
      <button type="button" style={btn} onClick={()=>void loadSubs()}>Show sign-ups</button>
      {subNote&&<p style={{fontWeight:700}}>{subNote}</p>}
      {subs&&<>
        <p style={{fontWeight:700}}>{subs.length} sign-up(s) · {subs.filter(s=>s.newsletter&&!s.unsubscribedAt).length} want the newsletter
          {subs.length>0&&<> · <button type="button" onClick={downloadCsv} style={{border:"1px solid #652C46",background:"white",color:"#652C46",borderRadius:8,padding:"4px 10px",fontWeight:700,cursor:"pointer"}}>Download list (CSV)</button></>}</p>
        <ol style={{maxHeight:260,overflow:"auto"}}>{subs.slice(0,200).map(s=><li key={s.email}>{s.email} <small style={{color:"#8a7a80"}}>{s.joinedAt.slice(0,10)}{s.newsletter&&!s.unsubscribedAt?" · newsletter":""}{s.unsubscribedAt?" · unsubscribed":""}</small></li>)}</ol>
      </>}
    </section>

    <section style={box}>
      <h2 style={{marginTop:0}}>Find prices under $5 profit</h2>
      <p>Checks every option against Printify&apos;s <b>current</b> cost, U.S. shipping and the card fee. Takes a few minutes; keep this page open.</p>
      <button type="button" style={{...btn,opacity:lowBusy?.6:1}} disabled={lowBusy} onClick={()=>void findLow()}>
        {lowBusy?"Checking…":"Find low profits"}</button>
      {lowNote&&<p style={{fontWeight:700}}>{lowNote}</p>}
      {low.map(p=><div key={p.title} style={{marginTop:14}}>
        <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}>
          <b>{p.title}</b>
          <a href={"/admin/fix-product?price="+encodeURIComponent(p.title)} style={{color:"#652C46",fontWeight:700}}>Change price →</a>
        </div>
        <div style={{overflowX:"auto"}}><table style={{borderCollapse:"collapse",width:"100%"}}>
          <thead><tr style={{background:"#f7f3f5"}}><th style={cell}>Option</th><th style={cell}>Printify</th><th style={cell}>Shipping</th><th style={cell}>Your price</th><th style={cell}>Profit</th></tr></thead>
          <tbody>{p.options.map(o=><tr key={o.variantId}>
            <td style={cell}>{o.option}</td><td style={cell}>{money(o.costCents)}{o.costIsLive?"":" *"}</td>
            <td style={cell}>{money(o.shippingCents)}</td><td style={cell}>{money(o.priceCents)}</td>
            <td style={{...cell,color:o.profitCents<0?"#b3261e":"#b26a00",fontWeight:700}}>{money(o.profitCents)}</td></tr>)}</tbody>
        </table></div>
      </div>)}
      {low.some(p=>p.options.some(o=>!o.costIsLive))&&<p style={{fontSize:13}}>* Printify&apos;s current cost couldn&apos;t be read; the saved cost is shown.</p>}
      {failed.length>0&&<p style={{fontSize:13}}>Couldn&apos;t check: {failed.join(", ")}. Run again later.</p>}
      <p style={{fontSize:13,color:"#6b5a62"}}>Covers products on the newer price system (most of the shop). Older products keep their prices, and an order is never sent to Printify at a loss.</p>
    </section>

    <section style={box}>
      <h2 style={{marginTop:0}}>Find products printing on a back or sleeve</h2>
      <p>Lists products whose orders print on the back or a sleeve instead of the front. Takes a few minutes; keep this page open.</p>
      <button type="button" style={{...btn,opacity:spotBusy?.6:1}} disabled={spotBusy} onClick={()=>void findSpots()}>
        {spotBusy?"Checking…":"Find back/sleeve prints"}</button>
      {spotNote&&<p style={{fontWeight:700}}>{spotNote}</p>}
      {spotRows.length>0&&<ol>{spotRows.map(r=><li key={r.title}>{r.title} <small style={{color:"#8a7a80"}}>prints on: {r.positions.map(x=>x.replaceAll("_"," ")).join(", ")}</small></li>)}</ol>}
    </section>

    <section style={box}>
      <h2 style={{marginTop:0}}>Find Printify products not on my site</h2>
      <p>Compares Printify&apos;s whole catalog with your shop. Press <b>Show Printify prices</b> to see each product&apos;s lowest Printify cost and whether a U.S. printer makes it. Narrow the list first to make it faster. Shipping and your $5 profit aren&apos;t included; ask Claude when you want one added.</p>
      <button type="button" style={{...btn,opacity:newBusy?.6:1}} disabled={newBusy} onClick={()=>void findNew()}>
        {newBusy?"Checking…":"Find new products"}</button>
      {newNote&&<p style={{fontWeight:700}}>{newNote}</p>}
      {missing.length>0&&<>
        <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Narrow the list, e.g. mug, hoodie, Gildan"
          style={{width:"100%",fontSize:16,padding:10,border:"2px solid #b9a2af",borderRadius:10,boxSizing:"border-box"}}/>
        <p style={{fontSize:13}}>Showing {shown.length} of {missing.length}</p>
        <button type="button" style={{...btn,opacity:priceBusy?.6:1}} disabled={priceBusy} onClick={()=>void loadPrices(shown)}>
          {priceBusy?"Getting prices…":`Show Printify prices (${shown.length})`}</button>
        {priceNote&&<p style={{fontSize:13,fontWeight:700}}>{priceNote}</p>}
        <ol style={{paddingLeft:22}}>{shown.map(m=>{const p=priceMap[m.blueprintId];return <li key={m.blueprintId} style={{padding:"4px 0"}}>
          {m.title} <small style={{color:"#8a7a80"}}>{[m.brand,m.model].filter(Boolean).join(" · ")} · #{m.blueprintId}</small>
          {p&&<small style={{display:"block",color:"#2F5E3B",fontWeight:700}}>
            {p.fromCents===null?"No price from Printify":"Printify cost from $"+(p.fromCents/100).toFixed(2)}
            {p.usFromCents!==null?" · U.S. printer from $"+(p.usFromCents/100).toFixed(2):p.fromCents!==null?" · no U.S. printer found":""}
          </small>}</li>;})}</ol>
      </>}
    </section>
  </main>;
}
