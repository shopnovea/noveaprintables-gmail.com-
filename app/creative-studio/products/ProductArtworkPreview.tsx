"use client";
import type React from "react";
import {useEffect,useRef,useState} from "react";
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
/** Engraving tone for each metal (owner 12/28). */
function metalLook(option:string){
 const o=option.toLowerCase();
 return /rose/.test(o)?{plate:"linear-gradient(135deg,#f1c4b3,#d99a86 55%,#f3cfc0)",ink:"#8a4e3e"}
   :/gold/.test(o)?{plate:"linear-gradient(135deg,#f6dc8c,#d4a537 55%,#f8e3a0)",ink:"#7a5a14"}
   :/black|pvd/.test(o)?{plate:"linear-gradient(135deg,#3a3a3a,#161616 55%,#444)",ink:"#d9d9d9"}
   :/rainbow|multi/.test(o)?{plate:"linear-gradient(135deg,#7fd3e8,#b58be0 35%,#f09ac0 65%,#f2d27a)",ink:"#3b3b3b"}
   :{plate:"linear-gradient(135deg,#f2f2f2,#b9bcc0 55%,#e8e8e8)",ink:"#4a4d52"};
}
/** Where the engraving sits on the product photo (left of the paw cut-out on the bar necklace). */
function engraveSpot(name:string){
 return /\bbar\b/i.test(name)&&/necklace/i.test(name)?{x:44,y:71.3,w:43,h:6.4}:null;
}
const OWN_PHOTO=/^https:\/\/[a-z0-9.-]+\/storage\/v1\/object\/public\/novea-option-photos\//;
export default function ProductArtworkPreview({name,option,artwork,backArtwork,startView,photo,width,height,blueprintId,variantId,position,onPreview}:{
 name:string;option:string;artwork:string|null;photo:string|null;width:number;height:number;
 /** Owner 12/29: Front & back items: the back design (view 2). */
 backArtwork?:string|null;startView?:number;
 blueprintId?:number|null;variantId?:number;position?:string;
 /** Owner 12/25: the finished picture of THIS design on the product (for the cart). */
 onPreview?:(url:string|null)=>void}){
 const [failed,setFailed]=useState<string|null>(null);
 // Plain photo of the exact option (no other people's designs), when made.
 const [plain,setPlain]=useState<string|null>(null);
 // Real Printify render of THIS design on THIS option.
 const [real,setReal]=useState<{url:string;urls?:string[];for:string}|null>(null);
 const [view,setView]=useState(0);
 const busyTries=useRef(0);
 // Owner 12/29: while designing the back, show the back view (view 2).
 const startRef=useRef(startView??0);startRef.current=startView??0;
 useEffect(()=>{setView(startView??0);},[startView]);
 const notReady=useRef(0);
 const [photoShape,setPhotoShape]=useState<"wide"|"tall"|"square"|null>(null);
 const [making,setMaking]=useState(false);
 // After the first tap, keep the print-partner picture in step with edits.
 // Show the design on the product by itself (no tap needed), then keep
 // it in step with edits a few seconds after the shopper pauses.
 const [auto,setAuto]=useState(true);
 const [failedFor,setFailedFor]=useState<string|null>(null);
 const [error,setError]=useState("");
 // Owner 12/24: Printify draws jewelry previews blank (a plain pendant), so
 // for jewelry show the product photo plus the design in the piece's shape.
 const jewelry=/\b(?:necklaces?|bracelets?|earrings?|pendants?|cufflinks?|charms?|lockets?|bangles?|anklets?)\b/i.test(name)&&!/\bkey ?(?:chain|ring)/i.test(name);
 const shape=/\bheart\b/i.test(name)?"path('M70 129 C28 98 0 70 0 39 C0 17 17 0 38 0 C53 0 64 8 70 21 C76 8 87 0 102 0 C123 0 140 17 140 39 C140 70 112 98 70 129 Z')"
   :/\b(?:circle|round|oval|birthstone)\b/i.test(name)?"ellipse(50% 50% at 50% 50%)":undefined;
 // Owner 12/28: Printify does make jewelry previews (her screenshot), so ask for them too;
 // the engraved drawing shows until the real photo arrives, or if Printify can't make one.
 // Printify's jewelry photos only come in stainless steel, so gold/rose/black/rainbow use the drawing.
 const canRender=(!jewelry||!/gold|rose|black|pvd|rainbow|multi/i.test(option))&&!!variantId&&Number.isSafeInteger(variantId)&&variantId>0;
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
 // A picture made for another color/size or print spot is never shown
 // (owner, 12/21: an old Cardinal render replaced the Atomic Blue one).
 const optionKey=String(variantId)+"@"+(position??"");
 const key=optionKey+":"+(artwork?artwork.length+artwork.slice(-40):"")+(backArtwork?"|"+backArtwork.length+backArtwork.slice(-40):"");
 const realUrl=real&&(real.for===key||(auto&&real.for.startsWith(optionKey+":")))?real.url:null;
 const stale=!!real&&real.for!==key;
 async function render(){
   if(!artwork||!canRender)return;
   const forKey=key;
   setAuto(true);setMaking(true);setError("");
   try{
     // Keep uploads well under the server's request limit.
     const image=artwork.length<3_000_000?artwork:await shrink(artwork,1600);
     const backImage=!backArtwork?undefined:backArtwork.length<3_000_000?backArtwork:await shrink(backArtwork,1600);
     const r=await fetch("/api/product-preview",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({blueprintId,variantId,image,position,backImage})});
     const d=await r.json().catch(()=>({}));
     // Owner 12/25: when another preview is still being made, wait and try again
     // on its own instead of stopping with a message.
     if(r.status===429&&d.busy===true&&busyTries.current<10){
       busyTries.current++;
       return; // the wait-then-remake step below tries again in a few seconds
     }
     // Owner 12/27: Printify sometimes needs a few more seconds for its photo.
     // Try again on its own (twice) before showing a message.
     if(!r.ok&&/hasn't made the preview photo yet|did not download/i.test(String(d.error??""))&&notReady.current<4){
       notReady.current++;
       return;
     }
     if(!r.ok||typeof d.url!=="string")throw Error(d.error||"Preview unavailable right now.");
     notReady.current=0;
     busyTries.current=0;
     setReal({url:d.url,urls:Array.isArray(d.urls)?d.urls.filter((u:unknown)=>typeof u==="string"):undefined,for:forKey});setView(startRef.current);
   }catch{
     // Owner 12/30: shoppers never see supplier names or technical messages.
     setFailedFor(forKey);setError("The product picture isn't ready yet. Tap \u201cSee my design on the product\u201d to try again. You can still add it to your cart.");
   }
   finally{setMaking(false);}
 }
 // Artwork removed: never keep showing the old design on the product.
 useEffect(()=>{if(!artwork){setReal(null);setFailedFor(null);}},[artwork]);
 // Wait until edits stop for a few seconds, then remake the picture once.
 useEffect(()=>{
   if(!auto||making||!artwork||!canRender||real?.for===key||failedFor===key)return;
   const t=window.setTimeout(()=>{void render();},2500);
   return()=>window.clearTimeout(t);
   // eslint-disable-next-line react-hooks/exhaustive-deps
 },[auto,making,key]);
 // Tell the page about the finished preview of the current design (null while out of date).
 const currentPreview=real&&real.for===key?real.url:null;
 useEffect(()=>{onPreview?.(currentPreview);},[currentPreview,onPreview]);
 const p=placement(name);
 const base=plain??photo;
 const views=realUrl&&real?.urls&&real.urls.length>1&&real.url===realUrl?real.urls:null;
 const shown=(views?views[view%views.length]:realUrl)??base;
 // Owner 12/30: a vertical design must not sit on a sideways example photo (and the other way).
 // Until the real picture is ready, show the design itself in its own shape instead.
 const designTall=height>width*1.1, designWide=width>height*1.1;
 const shapeClash=!realUrl&&!p&&!jewelry&&!!artwork&&!!photoShape&&((designTall&&photoShape==="wide")||(designWide&&photoShape==="tall"));
 return <div className="novea-universal-review">
 {shapeClash&&<div style={{display:"flex",justifyContent:"center",background:"#f7f5f1",borderRadius:8,padding:14}}>
   <img src={artwork!} alt={"Your design on the "+name} style={{display:"block",maxWidth:"100%",maxHeight:320,aspectRatio:width/height,objectFit:"contain",
     background:"#fff",boxShadow:"0 4px 14px #0002",borderRadius:2}}/></div>}
 {shown&&failed!==shown?<div style={{display:shapeClash?"none":"flex",justifyContent:"center",background:"#f7f5f1",borderRadius:8,padding:9}}>
 <div style={{position:"relative",display:"inline-block",maxWidth:"100%",lineHeight:0}}>
 <img src={shown} alt={realUrl?"Your design on the "+name:name+" product photo"} onError={()=>setFailed(shown)}
   onLoad={e=>{if(shown===base){const im=e.currentTarget;setPhotoShape(im.naturalWidth>im.naturalHeight*1.1?"wide":im.naturalHeight>im.naturalWidth*1.1?"tall":"square");}}} style={{display:"block",maxWidth:"100%",maxHeight:340,width:"auto",height:"auto",opacity:1}}/>
 {artwork&&canRender&&(making||stale||!realUrl)&&failedFor!==key&&<span role="status" style={{position:"absolute",left:"50%",top:6,transform:"translateX(-50%)",background:"#652c46e6",color:"#fff",padding:"5px 12px",borderRadius:20,fontSize:12,fontWeight:700,lineHeight:1.3,whiteSpace:"nowrap",boxShadow:"0 2px 8px #0003"}}>{making?"Updating preview…":"Preview updates in a moment…"}</span>}
 {!realUrl&&jewelry&&artwork&&engraveSpot(name)&&(()=>{const e=engraveSpot(name)!;const m=metalLook(option);
   return <div aria-hidden="true" style={{position:"absolute",left:e.x+"%",top:e.y+"%",width:e.w+"%",height:e.h+"%",transform:"translate(-50%,-50%)",pointerEvents:"none",
     background:m.ink,WebkitMaskImage:`url(${artwork})`,maskImage:`url(${artwork})`,WebkitMaskSize:"contain",maskSize:"contain",
     WebkitMaskRepeat:"no-repeat",maskRepeat:"no-repeat",WebkitMaskPosition:"center",maskPosition:"center"}}/>;})()}
 {!realUrl&&p&&artwork&&<div style={{position:"absolute",left:p.x+"%",top:p.y+"%",width:p.w+"%",height:p.h+"%",transform:"translate(-50%,-50%) rotate("+(p.angle??0)+"deg)",clipPath:p.clip,overflow:"hidden",mixBlendMode:"multiply",pointerEvents:"none"}}><img src={artwork} alt="Approximate design placement" style={{width:"100%",height:"100%",objectFit:"contain"}}/></div>}
 </div></div>:<p>Product photo unavailable.</p>}
 {views&&<div role="group" aria-label="Turn the product" style={{display:"flex",justifyContent:"center",alignItems:"center",gap:10,marginTop:8}}>
   <button type="button" aria-label="Previous view" onClick={()=>setView(v=>(v-1+views.length)%views.length)} style={{width:38,height:38,borderRadius:"50%",border:"2px solid #652c46",background:"#fff",color:"#652c46",fontSize:18,fontWeight:700,cursor:"pointer"}}>‹</button>
   <span style={{fontSize:13,fontWeight:700,color:"#652c46"}}>{backArtwork&&views.length>=2&&view%views.length<2?(view%views.length===0?"Front":"Back")+" · ":"Turn it · "}view {view%views.length+1} of {views.length}</span>
   <button type="button" aria-label="Next view" onClick={()=>setView(v=>(v+1)%views.length)} style={{width:38,height:38,borderRadius:"50%",border:"2px solid #652c46",background:"#fff",color:"#652c46",fontSize:18,fontWeight:700,cursor:"pointer"}}>›</button>
 </div>}
 {!realUrl&&!p&&artwork&&!jewelry&&!shapeClash&&<div style={{textAlign:"center",marginTop:8}}><img src={artwork} alt="Your print-ready artwork" style={{maxWidth:"100%",maxHeight:140,aspectRatio:width/height,objectFit:"contain"}}/></div>}
 {/* Owner 12/28 "I can't see Buddy on the product": jewelry shows the design engraved on a
     piece in the chosen metal, since the print partner makes no jewelry photos. */}
 {!realUrl&&!p&&artwork&&jewelry&&!engraveSpot(name)&&(()=>{
   const o=option.toLowerCase();
   const metal=/rose/.test(o)?{plate:"linear-gradient(135deg,#f1c4b3,#d99a86 55%,#f3cfc0)",ink:"#8a4e3e"}
     :/gold/.test(o)?{plate:"linear-gradient(135deg,#f6dc8c,#d4a537 55%,#f8e3a0)",ink:"#7a5a14"}
     :/black|pvd/.test(o)?{plate:"linear-gradient(135deg,#3a3a3a,#161616 55%,#444)",ink:"#d9d9d9"}
     :/rainbow|multi/.test(o)?{plate:"linear-gradient(135deg,#7fd3e8,#b58be0 35%,#f09ac0 65%,#f2d27a)",ink:"#3b3b3b"}
     :{plate:"linear-gradient(135deg,#f2f2f2,#b9bcc0 55%,#e8e8e8)",ink:"#4a4d52"};
   const round=!!shape, w=round?150:Math.min(300,Math.max(160,width/height*48)), h=round?(shape?.startsWith("path")?139:150):Math.max(40,w*height/width);
   const mask:React.CSSProperties={WebkitMaskImage:`url(${artwork})`,maskImage:`url(${artwork})`,WebkitMaskSize:"contain",maskSize:"contain",
     WebkitMaskRepeat:"no-repeat",maskRepeat:"no-repeat",WebkitMaskPosition:"center",maskPosition:"center"};
   return <div style={{textAlign:"center",marginTop:8}}>
     <div style={{display:"inline-block",padding:"18px 26px 22px",background:"#fff",borderRadius:12}}>
       {!round&&<svg width={w+40} height={26} style={{display:"block",margin:"0 auto -2px"}} aria-hidden="true">
         <path d={`M2 0 Q 14 24 22 24 M${w+38} 0 Q ${w+26} 24 ${w+18} 24`} stroke="#b9a37a" strokeWidth={2} fill="none" strokeDasharray="3 2"/></svg>}
       <div role="img" aria-label={"Your design engraved on the "+name} style={{position:"relative",width:w,height:h,margin:"0 auto",background:metal.plate,
         borderRadius:round?0:6,clipPath:shape,boxShadow:"0 2px 6px #0003, inset 0 1px 0 #fff6"}}>
         <div style={{position:"absolute",inset:"8%",background:metal.ink,...mask}}/>
       </div>
     </div>
     <p style={{fontSize:12,color:"#604f55",margin:"4px 0 0"}}>How your engraving will look on this color (a drawing; our print partner only has photos for stainless steel).</p></div>;
 })()}
 {canRender&&artwork&&!realUrl&&<div style={{textAlign:"center",marginTop:10}}>
   <button type="button" onClick={()=>void render()} disabled={making}
     style={{background:"#652c46",color:"#fff",border:0,borderRadius:22,padding:"12px 20px",fontWeight:700,cursor:"pointer",minHeight:44,opacity:making?.7:1}}>
     {making?"Making your preview… about 20 seconds":"See my design on the product"}</button>
   {error&&<p role="alert" style={{fontSize:13,color:"#8a1f3d"}}>{error}</p>}
 </div>}
 {realUrl&&error&&<p role="alert" style={{fontSize:13,color:"#8a1f3d",textAlign:"center"}}>{error}</p>}
 <p style={{fontSize:12,textAlign:"center",color:"#604f55"}}>Selected: {option}. {realUrl&&(stale||making)
   ?"Updating your preview with your latest changes… about 20 seconds."
   :realUrl
   ?"Your design on this exact option, rendered by our print partner."
   :p?"Approximate on-product preview. Confirm final placement in the design workspace."
   :canRender?making?"Putting your design on this product… about 10 seconds.":"Your design will appear on this product a few seconds after you stop editing.":"Product photo and your print-ready artwork."}</p>
 {!realUrl&&!plain&&/\//.test(option)&&<p style={{fontSize:12,textAlign:"center",color:"#8a1f3d",margin:"4px 0 0"}}>
   This example photo may show a different color. Yours will be made in {option.split("/").map(x=>x.trim()).find(x=>!/^(?:[2-6]?X{0,4}[SML]|XXS|[0-9]+T?|[0-9]+-[0-9]+M|NB|One size)$/i.test(x))??option}.</p>}
 </div>;
}
