"use client";

import { useState } from "react";
import { colorSwatchColor, selectedColor } from "./productSelectionColor";

/**
 * Show the approved variant's actual Printify garment template immediately,
 * instead of displaying a white lifestyle photo while an async lookup runs.
 * The original, supplier-provided SVG front view is returned read-only by
 * /api/shirt-variant-preview for exactly this SKU; the API selects its fabric
 * color from the supplier SKU. We never recolor a model photograph.
 *
 * If an exact variant has no verified supplier garment view, display a
 * neutral unavailable message rather than a different fabric color.
 */
export default function PrintifyShirtPreview({
  name, option, variantId, fallbackPhoto, exactColorPhoto=false,
}: {
  name:string;option:string;variantId:number|string|null;fallbackPhoto:string|null;
  exactColorPhoto?:boolean;
}) {
  const color=selectedColor(name,option)||"Not specified";
  const size=option.split(" / ")[0]?.trim()||"";
  const id=Number(variantId);
  const validId=Number.isSafeInteger(id)&&id>0;
  const source=validId
    ?"/api/shirt-variant-preview?variantId="+id+"&format=svg&area=0"
    :null;
  const [loadedView,setLoadedView]=useState<string|null>(null);
  const [failedView,setFailedView]=useState<string|null>(null);
  const showExactPhoto=exactColorPhoto&&!!fallbackPhoto;
  const ready=!showExactPhoto&&!!source&&loadedView===source&&failedView!==source;
  const failed=!!source&&failedView===source;

  return <div style={{
    position:"absolute",inset:0,display:"flex",flexDirection:"column",
    alignItems:"stretch",justifyContent:"center",background:"#f7f5f1",
    boxSizing:"border-box",overflow:"hidden",minWidth:0,minHeight:0,
  }}>
    <div style={{
      position:"relative",minHeight:0,flex:"1 1 auto",margin:"8px 8px 2px",
      display:"flex",justifyContent:"center",alignItems:"center",overflow:"hidden",
    }}>
      {showExactPhoto
        ?<img key={name+":"+String(id)+":"+fallbackPhoto}
            src={fallbackPhoto!}
            alt={"Actual Printify photo of "+name+" in "+color+", size "+size}
            loading="lazy"
            style={{width:"100%",height:"100%",maxWidth:"100%",maxHeight:"100%",
              display:"block",objectFit:"contain",objectPosition:"center",minHeight:0,minWidth:0}}/>
        :<>
          {source&&failedView!==source&&<img key={source} src={source}
            alt={"Printify supplier garment view for "+name+" in "+color+", size "+size}
            loading="eager" onLoad={()=>setLoadedView(source)}
            onError={()=>setFailedView(source)}
            style={{position:"absolute",inset:0,display:"block",
              visibility:ready?"visible":"hidden",width:"100%",height:"100%",
              maxWidth:"100%",maxHeight:"100%",objectFit:"contain",
              objectPosition:"center",minHeight:0,minWidth:0}}/>}
          {!ready&&<p role="status" style={{
            maxWidth:290,textAlign:"center",fontSize:14,lineHeight:1.6,
            color:"#604f55",padding:16,margin:0,
          }}>
            <strong>Selected {color} shirt</strong>
            <span style={{display:"block",margin:"8px auto",width:44,height:24,
              background:colorSwatchColor(color),border:"1px solid #90868a",
              borderRadius:5}} aria-hidden="true"/>
            {failed||!source
              ?"An exact supplier image is unavailable for this option."
              :"Loading the genuine Printify view for this color…"}
          </p>}
        </>}
    </div>
    <div aria-live="polite" style={{flex:"0 0 auto",display:"flex",
      justifyContent:"space-between",gap:8,alignItems:"center",
      fontSize:11,padding:"6px 10px 9px",color:"#492d35",
      fontWeight:650,flexWrap:"wrap"}}>
      <span style={{display:"inline-flex",alignItems:"center",gap:6}}>
        <span aria-hidden="true" style={{display:"inline-block",width:18,
          height:18,flex:"0 0 18px",background:colorSwatchColor(color),
          border:"1px solid #8c8384",borderRadius:4}}/>
        Selected: {color} · {size}
      </span>
      <span style={{fontWeight:400}}>
        {showExactPhoto?"Real Printify photo · selected color"
          :ready?"Printify's selected-color garment view"
          :"Supplier color-specific view"}
      </span>
    </div>
  </div>;
}
