"use client";
import {useState} from "react";
/** Read-only: walks every product in the shop the same way a shopper's
 * browser does and lists what's wrong, so problems are fixed in one batch. */
type Item={blueprintId:number;title:string};
type Row={id:number;title:string;options:number;tested:number;ok:number;reasons:Record<string,number>;
  photos:string;problem:boolean};
const get=async(url:string)=>{try{const r=await fetch(url,{cache:"no-store"});return r.ok?await r.json():null;}catch{return null;}};
export default function ShopCheck(){
  const [rows,setRows]=useState<Row[]>([]);
  const [note,setNote]=useState("");
  const [busy,setBusy]=useState(false);
  async function run(){
    setBusy(true);setRows([]);
    const cat=await get("/api/expansion-catalog");
    const items:Item[]=Array.isArray(cat?.items)?cat.items:[];
    const out:Row[]=[];
    for(const [n,it] of items.entries()){
      setNote("Checking "+(n+1)+" of "+items.length+": "+it.title);
      const [o,d]=await Promise.all([get("/api/expansion-catalog-options?blueprintId="+it.blueprintId),
        get("/api/public-product-details?v=3&blueprintId="+it.blueprintId)]);
      const opts:Array<{variantId:number}>=Array.isArray(o?.options)?o.options:[];
      const sample=opts.filter((_,i)=>i%Math.max(1,Math.ceil(opts.length/5))===0).slice(0,5);
      const reasons:Record<string,number>={};let ok=0;
      for(const v of sample){
        const a=await get("/api/merch-availability?variantId="+v.variantId);
        if(a?.available===true)ok++;else{const k=String(a?.reason??"no answer");reasons[k]=(reasons[k]??0)+1;}
      }
      const pc=d?.photoCheck;
      const photos=!d?"details unavailable":pc?(pc.failed?pc.failed+" photo(s) couldn't be checked · ":"")+
        pc.drawings+" drawing(s) of "+pc.checked:"old cached list";
      const row={id:it.blueprintId,title:it.title,options:opts.length,tested:sample.length,ok,reasons,photos,
        problem:!opts.length||ok<sample.length||!d||(pc?.failed??0)>0};
      out.push(row);setRows([...out]);
    }
    setNote("Done: "+out.length+" products, "+out.filter(r=>r.problem).length+" with problems.");
    setBusy(false);
  }
  const bad=rows.filter(r=>r.problem);
  const summary:Record<string,number>={};
  for(const r of bad)for(const k of Object.keys(r.reasons))summary[k]=(summary[k]??0)+1;
  if(bad.some(r=>!r.options))summary["no options for sale"]=bad.filter(r=>!r.options).length;
  return <main style={{maxWidth:980,margin:"30px auto",padding:"0 18px",fontFamily:"system-ui,sans-serif",color:"#3b2a31"}}>
    <p style={{margin:"0 0 12px"}}><a href="/admin" style={{color:"#652C46",fontWeight:700,textDecoration:"none"}}>← Back to Management</a></p>
    <h1 style={{color:"#652C46"}}>Shop check</h1>
    <p>Goes through every product like a shopper would: checks up to 5 options per product
      can be ordered, and whether its photos could be checked. Read-only: changes nothing.
      Takes 15–30 minutes; keep this tab open.</p>
    <button type="button" disabled={busy} onClick={()=>void run()} style={{background:"#4F8A5E",color:"white",
      border:"none",borderRadius:10,padding:"14px 22px",fontWeight:800,fontSize:17,cursor:"pointer",opacity:busy?.6:1}}>
      {busy?"Checking…":"Run shop check"}</button>
    {note&&<p style={{fontWeight:700}}>{note}</p>}
    {Object.keys(summary).length>0&&<div style={{background:"#f7f3f5",padding:12,borderRadius:10}}>
      <b>Problem types (products affected):</b> {Object.entries(summary).map(([k,v])=>k+": "+v).join(" · ")}</div>}
    {bad.length>0&&<table style={{width:"100%",borderCollapse:"collapse",fontSize:13,marginTop:12}}>
      <thead><tr style={{textAlign:"left"}}><th>Product</th><th>Orderable</th><th>Why not</th><th>Photos</th></tr></thead>
      <tbody>{bad.map(r=><tr key={r.id} style={{borderTop:"1px solid #e3d6dc"}}>
        <td>{r.title}</td><td>{r.ok}/{r.tested} (of {r.options})</td>
        <td>{Object.entries(r.reasons).map(([k,v])=>k+" ×"+v).join(", ")}</td><td>{r.photos}</td></tr>)}</tbody>
    </table>}
  </main>;
}
