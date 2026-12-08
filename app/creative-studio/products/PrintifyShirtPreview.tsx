"use client";

import { useEffect, useState } from "react";
import { selectedColor } from "./productSelectionColor";

type SupplierBlank = {src:string|null; exact?:boolean;position?:string};
type PreviewState = {id:number;src:string|null;ready:boolean};

/**
 * Printify product-creator-style shirt preview.
 *
 * We only use an official, unprinted front-view for the selected approved SKU
 * when Printify provides it. No color tint touches the background.
 *
 * The dashed line shows the expected FRONT placement region. This small
 * shopping preview is NOT the final print-proof and does not change Printify
 * manufacturing dimensions or saved customer artwork.
 */
export default function PrintifyShirtPreview({
 name,option,variantId,fallbackPhoto,
}:{
 name:string;option:string;variantId:number|string|null;fallbackPhoto:string|null;
}){
 const [preview,setPreview]=useState<PreviewState>({id:0,src:null,ready:false});
 const [imageError,setImageError]=useState(false);
 const [showPrintArea,setShowPrintArea]=useState(true);
 const [showTechnical,setShowTechnical]=useState(false);
 const id=Number(variantId)||0;
 const color=selectedColor(name,option)||"Not specified";
 const size=option.split(" / ")[0]?.trim()||"";
 const officialSrc=preview.id===id&&preview.ready&&!imageError?preview.src:null;
 const src=officialSrc||fallbackPhoto;
 const hasExactBlank=!!officialSrc;
 // The REAL supplier catalog photo is always the first image.
 // The synthetic SVG garment/print-area view is secondary, on demand.
 const shownSrc=showTechnical&&officialSrc
   ?officialSrc+"&area="+(showPrintArea?"1":"0")
   :fallbackPhoto||officialSrc;
 const usingTechnical=!!(showTechnical&&officialSrc);
 const usingSupplier=!!(fallbackPhoto&&!usingTechnical);

 useEffect(()=>{
   setImageError(false);
   setShowTechnical(false);
   if(!id){setPreview({id,src:null,ready:true});return;}
   const controller=new AbortController();
   setPreview({id,src:null,ready:false});
   void fetch("/api/shirt-variant-preview?variantId="+id,{
     signal:controller.signal,cache:"force-cache",
   }).then(async r=>r.ok?(await r.json() as SupplierBlank):{src:null})
     .then(data=>{
       if(controller.signal.aborted)return;
       const candidate=typeof data.src==="string"&&
         /^\/api\/shirt-variant-preview\?variantId=\d+&format=svg$/.test(data.src)
         ? data.src:null;
       setPreview({id,src:candidate,ready:true});
     }).catch(()=>{
       if(!controller.signal.aborted)setPreview({id,src:null,ready:true});
     });
   return ()=>controller.abort();
 },[id]);

 return <div style={{
   position:"absolute",inset:0,display:"flex",flexDirection:"column",
   background:"#f7f5f1",boxSizing:"border-box",
 }}>
   <div style={{position:"relative",minHeight:0,flex:1,margin:"8px 8px 3px"}}>
     {shownSrc ? <img src={shownSrc}
       key={(usingTechnical?"technical:":"supplier:")+shownSrc+"-"+id}
       alt={usingTechnical
         ? "Printify blank front-view for "+name+", "+color+", size "+size+"; print-area box"
         : "Actual Printify supplier apparel photograph for "+name+
           " (photographed garment color may differ from selected "+color+")"}
       loading="lazy" onError={()=>setImageError(true)}
       style={{
         position:"absolute",inset:0,width:"100%",height:"100%",
         objectFit:"contain",objectPosition:"center",
       }}/>
       : <div role="status" style={{position:"absolute",inset:0,
         display:"grid",placeItems:"center",color:"#66515a",fontSize:12,padding:12,textAlign:"center"}}>
         {preview.ready?"Supplier preview unavailable":"Loading selected shirt preview…"}
       </div>}
     <div aria-live="polite" style={{
       position:"absolute",bottom:5,right:5,zIndex:2,
       fontSize:11,color:"#492D35",fontWeight:700,
       padding:"6px 8px",lineHeight:1.35,background:"#fffdf6ed",
       borderRadius:8,border:"1px solid #e7dad0",
       maxWidth:"66%",textAlign:"right",
     }}>
       <div>{color}</div><div>Size {size}</div>
     </div>
   </div>
   <div style={{
     display:"flex",alignItems:"center",justifyContent:"center",
     gap:12,padding:"2px 6px 8px",fontSize:11,color:"#604f55",flexWrap:"wrap",
   }}>
     <span>{usingSupplier
       ? "Actual supplier apparel photo · example color"
       : "Printify front view · selected color"}</span>
     {usingTechnical&&<button type="button"
       style={{background:"white",border:"1px solid #cbbec3",borderRadius:6,
         padding:"3px 7px",color:"#652C46",cursor:"pointer"}}
       onClick={()=>setShowPrintArea(v=>!v)}>
       {showPrintArea?"Hide":"Show"} print area
     </button>}
     {hasExactBlank&&fallbackPhoto&&<button type="button"
       style={{background:"white",border:"1px solid #cbbec3",borderRadius:6,
         padding:"3px 7px",color:"#652C46",cursor:"pointer"}}
       onClick={()=>setShowTechnical(v=>!v)}>
       {usingTechnical?"Show real supplier photo":"See selected color & print area"}
     </button>}
   </div>
 </div>;
}
