"use client";
import {useEffect,useState} from "react";
type Placement={x:number;y:number;w:number;h:number;angle?:number;clip?:string};
function placement(name:string):Placement|null{
 const n=name.toLowerCase();
 if(n.includes("bandana"))return {x:39,y:72,w:34,h:28,angle:18,clip:"polygon(0 0,100% 0,80% 75%,25% 100%)"};
 return null;
}
function shrink(src:string,max:number):Promise<string>{
 return new Promise((resolve,reject)=>{
   const img=new Image();
   img.onload=()=>{
     const s=Math.min(1,max/Math.max(img.width,img.height));
     const c=document.createElement("canvas");
     c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));
     c.getContext("2d")?.drawImage(img,0,0,c.width,c.height);
     resolve(c.toDataURL("image/png"));
   };
   img.onerror=()=>reject(Error("Could not prepare your artwork."));
   img.src=src;
 });
}
const OWN_PHOTO=/^https:\/\/[a-z0-9.-]+\/storage\/v1\/object\/public\/novea-option-photos\//;
export default function ProductArtworkPreview({name,option,artwork,photo,width,height,blueprintId,variantId}:{
 name:string;option:string;artwork:string|null;photo:string|null;width:number;height:number;
 blueprintId?:number|null;variantId?:number}){
 const [failed,setFailed]=useState<string|null>(null);
 // Plain photo of the exact option (no other people's designs), when made.
 const [plain,setPlain]=useState<string|null>(null);
 // Real Printify render of THIS design on THIS option.
 const [real,setReal]=useState<{url:string;for:string}|null>(null);
 const [making,setMaking]=useState(false);
 const [error,setError]=useState("");
 const canRender=!!blueprintId&&!!variantId&&Number.isSafeInteger(variantId);
 useEffect(()=>{
   setPlain(null);
   if(!blueprintId||!variantId)return;
   let active=true;
   void fetch("/api/option-photos?blueprintId="+blueprintId).then(r=>r.ok?r.json():null).then(d=>{
     const u=d?.photos?.[String(variantId)];
     if(active&&typeof u==="string"&&OWN_PHOTO.test(u))setPlain(u);
   }).catch(()=>{});
   return()=>{active=false;};
 },[blueprintId,variantId]);
 const key=String(variantId)+":"+(artwork?artwork.length+artwork.slice(-40):"");
 const realUrl=real&&real.for===key?real.url:null;
 async function render(){
   if(!artwork||!canRender)return;
   setMaking(true);setError("");
   try{
     // Keep uploads well under the server's request limit.
     const image=artwork.length<3_000_000?artwork:await shrink(artwork,1600);
     const r=await fetch("/api/product-preview",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({blueprintId,variantId,image})});
     const d=await r.json().catch(()=>({}));
     if(!r.ok||typeof d.url!=="string")throw Error(d.error||"Preview unavailable right now.");
     setReal({url:d.url,for:key});
   }catch(e){setError(e instanceof Error?e.message:"Preview unavailable right now.");}
   finally{setMaking(false);}
 }
 const p=placement(name);
 const base=plain??photo;
 const shown=realUrl??base;
 return <div className="novea-universal-review">
 {shown&&failed!==shown?<div style={{display:"flex",justifyContent:"center",background:"#f7f5f1",borderRadius:8,padding:9}}>
 <div style={{position:"relative",display:"inline-block",maxWidth:"100%",lineHeight:0}}>
 <img src={shown} alt={realUrl?"Your design on the "+name:name+" product photo"} onError={()=>setFailed(shown)} style={{display:"block",maxWidth:"100%",maxHeight:340,width:"auto",height:"auto"}}/>
 {!realUrl&&p&&artwork&&<div style={{position:"absolute",left:p.x+"%",top:p.y+"%",width:p.w+"%",height:p.h+"%",transform:"translate(-50%,-50%) rotate("+(p.angle??0)+"deg)",clipPath:p.clip,overflow:"hidden",mixBlendMode:"multiply",pointerEvents:"none"}}><img src={artwork} alt="Approximate design placement" style={{width:"100%",height:"100%",objectFit:"contain"}}/></div>}
 </div></div>:<p>Product photo unavailable.</p>}
 {!realUrl&&!p&&artwork&&<div style={{textAlign:"center",marginTop:8}}><img src={artwork} alt="Your print-ready artwork" style={{maxWidth:"100%",maxHeight:140,aspectRatio:width/height,objectFit:"contain"}}/></div>}
 {canRender&&artwork&&!realUrl&&<div style={{textAlign:"center",marginTop:10}}>
   <button type="button" onClick={()=>void render()} disabled={making}
     style={{background:"#652c46",color:"#fff",border:0,borderRadius:22,padding:"12px 20px",fontWeight:700,cursor:"pointer",minHeight:44,opacity:making?.7:1}}>
     {making?"Making your preview… about 20 seconds":"See my design on the product"}</button>
   {error&&<p role="alert" style={{fontSize:13,color:"#8a1f3d"}}>{error}</p>}
 </div>}
 <p style={{fontSize:12,textAlign:"center",color:"#604f55"}}>Selected: {option}. {realUrl
   ?"Your design on this exact option, rendered by our print partner."
   :p?"Approximate on-product preview. Confirm final placement in the design workspace."
   :canRender?"Tap the button to see your design printed on this option.":"Product photo and your print-ready artwork."}</p>
 </div>;
}
