"use client";
import {useEffect,useMemo,useState} from "react";
import {supabase} from "../../../lib/supabase";
import {isHiddenProduct,isHiddenTitle} from "../../../lib/hidden-products";
import {NOV_PUBLIC_288_STYLES} from "../../../lib/nov-public-288-styles";
import {NOV_LEGACY_STYLES} from "../../../lib/nov-legacy-styles";

/** Owner checks. They only LOOK, except "Add new products" (owner 12/24),
 * which makes hidden Printify price checks and, only when the owner presses
 * Add to shop, adds the ticked products. Nothing here orders or charges. */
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
  type Price={printers:number;usPrinters:number;ok:boolean};
  const [priceMap,setPriceMap]=useState<Record<number,Price>>({});
  const [priceBusy,setPriceBusy]=useState(false);
  const [priceNote,setPriceNote]=useState("");
  // ---- Add new products (owner 12/24) ----
  type Check={blueprintId:number;title:string;ok:boolean;reason?:string;image?:string;category?:string;printer?:string;options?:number;fromCents?:number;toCents?:number};
  const [ticked,setTicked]=useState<Set<number>>(new Set());
  const [pasted,setPasted]=useState("");
  const [priceCap,setPriceCap]=useState(0); // 0 = any price
  const [sortLow,setSortLow]=useState(false);
  const [checks,setChecks]=useState<Record<number,Check|"waiting">>({});
  const [approve,setApprove]=useState<Set<number>>(new Set());
  const [addBusy,setAddBusy]=useState(false);
  const [addNote,setAddNote]=useState("");
  const toggle=(set:Set<number>,id:number)=>{const n=new Set(set);if(n.has(id))n.delete(id);else n.add(id);return n;};
  async function checkPrices(){
    const fromPaste=(pasted.match(/\d{1,7}/g)??[]).map(Number).filter(x=>x>0);
    const ids=[...new Set([...ticked,...fromPaste])].filter(id=>{const c=checks[id];return !c||(c!=="waiting"&&!c.ok);});
    if(!ids.length){setAddNote("Tick products in the list or paste # numbers first.");return;}
    setAddBusy(true);setChecks(c=>{const n={...c};for(const id of ids)n[id]="waiting";return n;});
    let i=0;
    for(const id of ids){
      i++;setAddNote(`Checking ${i} of ${ids.length}… (about half a minute each)`);
      try{
        const r=await ownerPost("/api/admin/add-products",{action:"check",id}) as {result?:Check};
        const res=r.result??{blueprintId:id,title:"#"+id,ok:false,reason:"No answer."};
        setChecks(c=>({...c,[id]:res}));
        if(res.ok)setApprove(a=>new Set(a).add(id));
      }catch(e){setChecks(c=>({...c,[id]:{blueprintId:id,title:"#"+id,ok:false,reason:e instanceof Error?e.message:"Check stopped."}}));}
    }
    setAddNote("Done. Untick anything you don't want, then press Add to shop.");setAddBusy(false);
  }
  async function addToShop(){
    const ids=[...approve].filter(id=>{const c=checks[id];return c&&c!=="waiting"&&c.ok;});
    if(!ids.length){setAddNote("Tick at least one checked product.");return;}
    setAddBusy(true);setAddNote("Adding…");
    try{
      const r=await ownerPost("/api/admin/add-products",{action:"add",ids}) as {added?:string[];skipped?:string[]};
      setAddNote(`Added ${r.added?.length??0} to your shop`+((r.added?.length??0)?": "+r.added!.join(", "):"")+
        ((r.skipped?.length??0)?". Skipped: "+r.skipped!.join(", "):"")+". They show in the shop within a minute.");
      const done=new Set(ids);setApprove(new Set());setTicked(t=>new Set([...t].filter(x=>!done.has(x))));
    }catch(e){setAddNote(e instanceof Error?e.message:"Adding stopped.");}
    setAddBusy(false);
  }
  const checkRows=Object.values(checks);
  async function loadPrices(list:CatalogItem[]){
    const todo=list.filter(m=>!priceMap[m.blueprintId]).map(m=>m.blueprintId);
    if(!todo.length){setPriceNote("Already checked.");return;}
    setPriceBusy(true);let done=0;
    for(let i=0;i<todo.length;i+=10){
      try{
        const r=await ownerPost("/api/admin/printify-catalog",{action:"prices",ids:todo.slice(i,i+10)}) as {prices?:Array<Price&{blueprintId:number}>};
        const add:Record<number,Price>={};for(const p of r.prices??[])add[p.blueprintId]=p;
        setPriceMap(m=>({...m,...add}));
      }catch{/* keep going */}
      done=Math.min(todo.length,i+10);setPriceNote(`Checking printers… ${done} of ${todo.length}`);
    }
    setPriceNote(`Checked ${done} products. Want one added? Tell Claude its name and Claude will check its cost and a $5-profit price.`);setPriceBusy(false);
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

  // Owner 12/25: price buttons and sort for checked products.
  const shownChecks=checkRows.flatMap(c=>c==="waiting"?[]:[c])
    .filter(c=>!priceCap||(c.ok&&(c.fromCents??Infinity)<priceCap))
    .sort((a,b)=>sortLow?((a.ok?a.fromCents??Infinity:Infinity)-(b.ok?b.fromCents??Infinity:Infinity)):0);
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
      <h2 id="add-products" style={{marginTop:0}}>Find and add Printify products</h2>
      <p>Compares Printify&apos;s whole catalog with your shop. Narrow the list (e.g. mug), then press <b>Show U.S. printers</b> to see which products a U.S. printer makes. Printify doesn&apos;t share prices here: tell Claude a product&apos;s name and Claude will check its cost and a $5-profit price before adding it.</p>
      <button type="button" style={{...btn,opacity:newBusy?.6:1}} disabled={newBusy} onClick={()=>void findNew()}>
        {newBusy?"Checking…":"Find new products"}</button>
      {newNote&&<p style={{fontWeight:700}}>{newNote}</p>}
      {missing.length>0&&<>
        <input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Narrow the list, e.g. mug, hoodie, Gildan"
          style={{width:"100%",fontSize:16,padding:10,border:"2px solid #b9a2af",borderRadius:10,boxSizing:"border-box"}}/>
        <p style={{fontSize:13}}>Showing {shown.length} of {missing.length}</p>
        <button type="button" style={{...btn,opacity:priceBusy?.6:1}} disabled={priceBusy} onClick={()=>void loadPrices(shown)}>
          {priceBusy?"Checking…":`Show U.S. printers (${shown.length})`}</button>
        {priceNote&&<p style={{fontSize:13,fontWeight:700}}>{priceNote}</p>}
        <div style={{display:"flex",gap:8,flexWrap:"wrap",margin:"8px 0"}}>
          <button type="button" style={{...btn,background:"#fff",color:"#652C46",border:"2px solid #652C46"}}
            onClick={()=>setTicked(t=>new Set([...t,...shown.map(m=>m.blueprintId)]))}>Tick all shown ({shown.length})</button>
          <button type="button" style={{...btn,background:"#fff",color:"#652C46",border:"2px solid #652C46"}}
            onClick={()=>setTicked(t=>new Set([...t].filter(id=>!shown.some(m=>m.blueprintId===id))))}>Untick all shown</button>
          {ticked.size>0&&<span style={{alignSelf:"center",fontSize:13}}>{ticked.size} ticked</span>}
        </div>
        <ol style={{paddingLeft:22}}>{shown.map(m=>{const p=priceMap[m.blueprintId];return <li key={m.blueprintId} style={{padding:"4px 0"}}>
          <label style={{display:"inline-flex",gap:6,alignItems:"center",cursor:"pointer"}}>
            <input type="checkbox" checked={ticked.has(m.blueprintId)} onChange={()=>setTicked(t=>toggle(t,m.blueprintId))}/>
            <span>{m.title}</span></label> <small style={{color:"#8a7a80"}}>{[m.brand,m.model].filter(Boolean).join(" · ")} · #{m.blueprintId}</small>
          {p&&<small style={{display:"block",color:p.usPrinters>0?"#2F5E3B":"#8a1f3d",fontWeight:700}}>
            {!p.ok?"Couldn't check — try again":(p.usPrinters>0?"U.S. printer: yes":"No U.S. printer")+" · "+p.printers+" printer"+(p.printers===1?"":"s")}
          </small>}</li>;})}</ol>
      </>}
      <div style={{marginTop:18,padding:14,borderRadius:12,background:"#FBF7F9",border:"1px solid #E6DCE1"}}>
        <h3 style={{margin:"0 0 6px"}}>Add new products</h3>
        <p style={{margin:"0 0 8px",fontSize:14}}>Tick products in the list above, or paste # numbers here (as many as you like). <b>Check prices</b> finds a U.S. printer, makes a hidden price-check copy in Printify (shoppers never see it, nothing is charged) and suggests the lowest .99 price that keeps your $5 profit. Nothing goes in the shop until you press <b>Add to shop</b>.</p>
        <textarea value={pasted} onChange={e=>setPasted(e.target.value)} placeholder="e.g. 2341, 2655, 5444" rows={2}
          style={{width:"100%",fontSize:16,padding:10,border:"2px solid #b9a2af",borderRadius:10,boxSizing:"border-box"}}/>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:8}}>
          <button type="button" style={{...btn,opacity:addBusy?.6:1}} disabled={addBusy} onClick={()=>void checkPrices()}>
            Check prices ({new Set([...ticked,...(pasted.match(/\d{1,7}/g)??[]).map(Number)]).size})</button>
          <button type="button" style={{...btn,background:"#2F5E3B",opacity:addBusy||!approve.size?.6:1}} disabled={addBusy||!approve.size} onClick={()=>void addToShop()}>
            Add to shop ({approve.size})</button>
          {checkRows.some(c=>c!=="waiting"&&c.ok)&&<button type="button" style={{...btn,background:"#fff",color:"#2F5E3B",border:"2px solid #2F5E3B"}}
            onClick={()=>setApprove(new Set(shownChecks.flatMap(c=>c.ok?[c.blueprintId]:[])))}>Tick all ready{priceCap?" (shown)":""}</button>}
        </div>
        {addNote&&<p style={{fontWeight:700}}>{addNote}</p>}
        {checkRows.some(c=>c!=="waiting"&&c.ok)&&<div role="group" aria-label="Filter by price" style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center",margin:"10px 0"}}>
          <b style={{fontSize:14}}>Show:</b>
          {([[0,"All prices"],[5000,"Under $50"],[2000,"Under $20"]] as Array<[number,string]>).map(([v,l])=>
            <button key={v} type="button" aria-pressed={priceCap===v} onClick={()=>setPriceCap(v)}
              style={{...btn,padding:"6px 12px",background:priceCap===v?"#652C46":"#fff",color:priceCap===v?"#fff":"#652C46",border:"2px solid #652C46"}}>{l}</button>)}
          <button type="button" aria-pressed={sortLow} onClick={()=>setSortLow(x=>!x)}
            style={{...btn,padding:"6px 12px",background:sortLow?"#652C46":"#fff",color:sortLow?"#fff":"#652C46",border:"2px solid #652C46"}}>Sort: lowest price first</button>
          <small style={{color:"#6B5862"}}>{shownChecks.length} shown</small>
        </div>}
        {checkRows.length>0&&<ul style={{listStyle:"none",padding:0,margin:0,display:"flex",flexDirection:"column",gap:8}}>
          {shownChecks.map(c=><li key={c.blueprintId} style={{display:"flex",gap:10,alignItems:"center",background:"white",borderRadius:10,padding:8,border:"1px solid #eee"}}>
            {c.ok&&<input type="checkbox" aria-label={"Add "+c.title} checked={approve.has(c.blueprintId)} onChange={()=>setApprove(a=>toggle(a,c.blueprintId))}/>}
            {c.image?<img src={c.image} alt="" width={56} height={56} style={{objectFit:"contain",borderRadius:8,background:"#f4f1ee"}}/>:null}
            <div style={{fontSize:14}}><b>{c.title}</b> <small style={{color:"#8a7a80"}}>#{c.blueprintId}</small><br/>
              {c.ok?<span style={{color:"#2F5E3B"}}>U.S. printer: {c.printer} · {c.options} option{c.options===1?"":"s"} · your price {money(c.fromCents!)}{c.toCents!==c.fromCents?" – "+money(c.toCents!):""} · goes in {c.category}</span>
                :<span style={{color:"#8a1f3d"}}>{c.reason}</span>}</div>
          </li>)}
          {checkRows.some(c=>c==="waiting")&&<li style={{fontSize:13,color:"#6B5862"}}>Still checking {checkRows.filter(c=>c==="waiting").length}…</li>}
        </ul>}
      </div>
    </section>
  </main>;
}
