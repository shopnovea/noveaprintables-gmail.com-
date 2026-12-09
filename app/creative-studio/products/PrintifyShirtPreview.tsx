"use client";

import { useState } from "react";
import { colorSwatchColor, selectedColor } from "./productSelectionColor";

/**
 * Show a genuine Printify product photograph in the shop, product details
 * and editor's supplier-photo sections — never the flat SVG template.
 * Printify gallery photos are examples unless an exact color match is proven.
 * A size/color change must not silently recolor a photo or claim that the
 * photographed garment is the selected fabric color.
 */
export default function PrintifyShirtPreview({
  name, option, variantId, fallbackPhoto, exactColorPhoto=false,
}: {
  name:string;option:string;variantId:number|string|null;fallbackPhoto:string|null;
  exactColorPhoto?:boolean;
}) {
  const [failedPhoto,setFailedPhoto]=useState<string|null>(null);
  const color=selectedColor(name,option)||"Not specified";
  const size=option.split(" / ")[0]?.trim()||"";
  const photo=fallbackPhoto||null;
  const imageAvailable=!!photo&&failedPhoto!==photo;
  // Keep the supplier's photograph complete on narrow mobile layouts.
  return <div style={{
    position:"absolute",inset:0,display:"flex",flexDirection:"column",
    alignItems:"stretch",justifyContent:"center",background:"#f7f5f1",
    boxSizing:"border-box",overflow:"hidden",minWidth:0,minHeight:0,
  }}>
    <div style={{
      position:"relative",minHeight:0,flex:"1 1 auto",margin:"8px 8px 2px",
      display:"flex",alignItems:"center",justifyContent:"center",
      overflow:"hidden",padding:5,
    }}>
      {imageAvailable
        ?<img key={name+":"+String(variantId)+":"+photo}
          src={photo!}
          alt={exactColorPhoto
            ? "Actual Printify supplier photo of "+name+" in "+color
            : "Printify supplier example photo of "+name+"; selected fabric color is "+color}
          loading="lazy" onError={()=>setFailedPhoto(photo)}
          style={{display:"block",width:"100%",height:"100%",
            maxWidth:"100%",maxHeight:"100%",objectFit:"contain",
            objectPosition:"center",minWidth:0,minHeight:0}}/>
        :<p role="status" style={{
          textAlign:"center",fontSize:14,lineHeight:1.6,color:"#604f55",
          padding:14,margin:0,
        }}>Printify product photo temporarily unavailable.</p>}
    </div>
    <div style={{flex:"0 0 auto",fontSize:12,padding:"6px 10px 9px",
      color:"#492d35",display:"grid",gap:4}}>
      <span style={{display:"inline-flex",gap:6,alignItems:"center",fontWeight:700}}>
        <span aria-hidden="true" style={{width:18,height:18,flex:"0 0 18px",
          background:colorSwatchColor(color),border:"1px solid #8c8384",
          borderRadius:4}}/>
        Selected: {color} · {size}
      </span>
      <span style={{fontSize:11}}>
        {exactColorPhoto?"Supplier photo matches your selected color."
          :"Real Printify product photo; pictured fabric color may differ."}
      </span>
    </div>
  </div>;
}
