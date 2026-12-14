"use client";
import {useMemo,useState} from "react";
import {supabase} from "../../../lib/supabase";
import {NOV_PUBLIC_288_STYLES} from "../../../lib/nov-public-288-styles";

/** Owner tool: fix ONE product's sizes/colors and photos right now, and say
 * in plain words what happened. No orders, charges or price changes to
 * already-approved options. */
type Report={listedAdded?:number;templateVariants:number;enabledBefore:number;printAreaBefore:number;
  added:number;priced:number;held:string[];ok:boolean;error?:string};

async function ownerPost(path:string){
  const {data}=await supabase.auth.getSession();
  const token=data.session?.access_token;
  if(!token)throw Error("Sign in to NOVÉA Management first.");
  const r=await fetch(path,{method:"POST",cache:"no-store",
    headers:{Authorization:"Bearer "+token}});
  let body:Record<string,unknown>={};
  try{body=await r.json();}catch{/* reported below */}
  if(!r.ok)throw Error(String(body.detail??body.error??("HTTP "+r.status)));
  return body;
}
const HELD:Record<string,string>={
  SUPPLIER_VARIANT_LIMIT:"Printify allows 100 options per product; the rest can't be added.",
};

export default function FixProduct(){
  const [query,setQuery]=useState("");
  const [busy,setBusy]=useState<number|null>(null);
  const [lines,setLines]=useState<string[]>([]);
  const matches=useMemo(()=>{
    const q=query.trim().toLowerCase();
    if(q.length<2)return [];
    return NOV_PUBLIC_288_STYLES.filter(s=>s.title.toLowerCase().includes(q)).slice(0,12);
  },[query]);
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
        }
        out.push("On sale now: "+String(r.optionsOnSale??0)+" options (each at $5+ profit).");
      }
      setLines([...out]);
      out.push("Making photos of each option…");setLines([...out]);
      try{
        const p=await ownerPost("/api/cron/option-photos?blueprintId="+id);
        const res=Array.isArray(p.results)?p.results as Array<Record<string,unknown>>:[];
        out.push(p.busy?"Photos are already being made for another product; they'll follow automatically.":
          res.length&&typeof res[0].photos==="number"?"Photos ready for "+res[0].photos+" options.":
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
    <h1 style={{color:"#652C46"}}>Fix a product</h1>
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
  </main>;
}
