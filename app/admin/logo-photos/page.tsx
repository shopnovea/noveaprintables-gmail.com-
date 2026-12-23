"use client";
import {useRef,useState} from "react";
import {supabase} from "../../../lib/supabase";

/** Owner: find photos with Printify's green logo, review them, hide the ones she picks.
 * Scanning only looks. Hiding only hides pictures (undo in Management → Hidden photos). */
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
type Hit={url:string;title:string;share:number};
const plum="#652C46";
export default function LogoPhotos(){
  const [hits,setHits]=useState<Hit[]>([]);
  const [off,setOff]=useState<Set<string>>(new Set());
  const [done,setDone]=useState<Set<string>>(new Set());
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  const [any,setAny]=useState(false);
  const [all,setAll]=useState(false);
  const stop=useRef(false);
  // Saves go one at a time, so quick taps can't overwrite each other.
  const line=useRef<Promise<unknown>>(Promise.resolve());
  const [saving,setSaving]=useState<Set<string>>(new Set());
  function queue<T>(job:()=>Promise<T>):Promise<T>{
    const next=line.current.then(job,job);line.current=next.catch(()=>undefined);return next;
  }
  async function scan(){
    setBusy(true);stop.current=false;setHits([]);setOff(new Set());setDone(new Set());const allMode=all;
    try{
      const listed=await ownerPost("/api/admin/logo-scan",{action:"list"}) as {products:{blueprintId:number;title:string;image?:string}[];shopCards?:number;fallback?:boolean};
      const {products}=listed;
      const note=listed.fallback?" · Tip: open the shop once while signed in, so this matches it exactly"
        :listed.shopCards?` · from the ${listed.shopCards} shop cards (some cards share one product)`:"";
      let i=0,photos=0;const all:Hit[]=[];
      const work=async()=>{
        while(!stop.current&&i<products.length){
          const p=products[i++];
          try{
            const r=await ownerPost("/api/admin/logo-scan",{blueprintId:p.blueprintId,title:p.title,image:p.image,any,all:allMode}) as {title:string;checked:number;found:{url:string;share:number}[]};
            photos+=r.checked;
            for(const f of r.found)all.push({url:f.url,title:r.title,share:f.share});
            if(allMode)setOff(o=>{const n=new Set(o);for(const f of r.found)n.add(f.url);return n;});
            setHits([...all]);
          }catch{/* skip this product */}
          setStatus(`Checked ${Math.min(i,products.length)} of ${products.length} products (${photos} photos) · found ${all.length}${note}`);
        }
      };
      await Promise.all([work(),work()]);
      setStatus(s=>(stop.current?"Paused. ":"Finished. ")+s);
    }catch(e){setStatus(e instanceof Error?e.message:"Scan failed.");}
    finally{setBusy(false);}
  }
  async function hideChecked(){
    const pick=hits.filter(h=>!off.has(h.url)&&!done.has(h.url));
    if(!pick.length)return;
    if(!window.confirm(`Hide ${pick.length} photo(s) from the shop?\n\nOnly the pictures are hidden. Products, prices and options don't change, and you can bring any photo back from Management → Hidden photos.`))return;
    setBusy(true);let n=0;const ok=new Set(done);let total=0;
    for(let i=0;i<pick.length;i+=30){
      const part=pick.slice(i,i+30);
      try{
        const r=await queue(()=>ownerPost("/api/hidden-photos",{action:"hideMany",photos:part.map(h=>({url:h.url,title:h.title}))})) as {count?:number};
        for(const h of part)ok.add(h.url);n+=part.length;total=r.count??total;setDone(new Set(ok));
      }catch{/* keep going */}
      setStatus(`Hiding… ${n} of ${pick.length}`);
    }
    setStatus(`Hidden ${n} photo(s). Hidden photos list now has ${total}. Refresh the shop to see them gone.`);setBusy(false);
  }
  const left=hits.filter(h=>!off.has(h.url)&&!done.has(h.url)).length;
  return <main style={{maxWidth:1100,margin:"0 auto",padding:"30px 16px",fontFamily:"Arial, sans-serif",color:"#2B1D23"}}>
    <a href="/admin">← Management</a>
    <h1 style={{color:plum,fontFamily:"Georgia, serif"}}>Find Printify logo photos</h1>
    <p>Looks through every product photo for small spots of Printify&apos;s green. <b>Scanning only looks.</b> Then:
      tap <b>Hide now</b> on a photo, or uncheck what isn&apos;t a logo and press <b>Hide checked photos</b>.</p>
    <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center",margin:"14px 0"}}>
      <button type="button" disabled={busy} onClick={()=>void scan()} style={{background:"#2F6B3E",color:"#fff",border:0,borderRadius:10,padding:"12px 18px",fontWeight:700,fontSize:16,cursor:"pointer"}}>{all?"🖼️ Load all photos":"🔍 Scan all photos"}</button>
      <label style={{fontSize:15}}><input type="checkbox" checked={any} disabled={busy||all} onChange={e=>setAny(e.target.checked)}/> Show <b>every</b> photo with green</label>
      <label style={{fontSize:15}}><input type="checkbox" checked={all} disabled={busy} onChange={e=>setAll(e.target.checked)}/> <b>Show all photos</b> (any color logo; nothing is pre-picked)</label>
      {busy&&<button type="button" onClick={()=>{stop.current=true;}} style={{border:"1px solid #b9a2af",background:"#fff",borderRadius:10,padding:"12px 16px"}}>Pause</button>}
      <button type="button" disabled={busy||left===0} onClick={()=>void hideChecked()} style={{background:plum,color:"#fff",border:0,borderRadius:10,padding:"12px 18px",fontWeight:700,fontSize:16,cursor:"pointer",opacity:busy||left===0?.5:1}}>Hide checked photos ({left})</button>
    </div>
    {status&&<p role="status" style={{fontWeight:700}}>{status}</p>}
    <p style={{fontSize:13,color:"#6b5a62"}}>Takes a few minutes for the whole shop. Keep this page open.</p>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(170px,1fr))",gap:12}}>
      {hits.map(h=>{const on=!off.has(h.url),hidden=done.has(h.url);
        return <label key={h.url} style={{border:"2px solid "+(hidden?"#4F8A5E":on?plum:"#ddd"),borderRadius:10,padding:8,background:hidden?"#EEF6EF":"#fff",cursor:"pointer"}}>
          <img src={h.url} alt="Photo could not load" loading="lazy"
            onError={e=>{const t=e.currentTarget;t.style.display="none";const n=t.nextElementSibling as HTMLElement|null;if(n)n.style.display="flex";}}
            style={{width:"100%",aspectRatio:"1/1",objectFit:"contain",background:"#d9d4cf",borderRadius:6}}/>
          <div style={{display:"none",width:"100%",aspectRatio:"1/1",alignItems:"center",justifyContent:"center",textAlign:"center",background:"#f5f2ee",borderRadius:6,fontSize:12,color:"#8a1f3d",padding:8}}>This photo won&apos;t load (shoppers won&apos;t see it either)</div>
          <div style={{fontSize:12,margin:"6px 0 4px",minHeight:30}}>{h.title}</div>
          {hidden?<b style={{color:"#2F5E3B",fontSize:13}}>✓ Hidden</b>:<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:6}}>
          <span style={{fontSize:13}}><input type="checkbox" checked={on} onChange={()=>setOff(s=>{const n=new Set(s);if(n.has(h.url))n.delete(h.url);else n.add(h.url);return n;})}/> Pick</span>
          <button type="button" disabled={saving.has(h.url)} onClick={async e=>{e.preventDefault();e.stopPropagation();
            setSaving(s=>new Set(s).add(h.url));
            try{const r=await queue(()=>ownerPost("/api/hidden-photos",{action:"hide",url:h.url,title:h.title})) as {photos?:Record<string,unknown>};
              setDone(d=>new Set(d).add(h.url));
              if(r.photos)setStatus(`Saved. Hidden photos list now has ${Object.keys(r.photos).length}.`);}
            catch(err){window.alert(err instanceof Error?err.message:"Could not hide.");}
            finally{setSaving(s=>{const n=new Set(s);n.delete(h.url);return n;});}}}
            style={{background:plum,color:"#fff",border:0,borderRadius:8,padding:"5px 10px",fontWeight:700,fontSize:12,cursor:"pointer"}}>{saving.has(h.url)?"Saving…":"Hide now"}</button></div>}
        </label>;})}
    </div>
  </main>;
}
