"use client";

import type {CSSProperties} from "react";

/** An accurate, visibly changing print-layout guide, NOT a product mockup.
 * Images remain genuine and in Printify gallery order; the catalog photos
 * aren't associated with a particular puzzle variant. Measurements match
 * Printify blueprint 1149 and the exact SKU print aspect ratios.
 */
const sizes:Record<string,{horizontal:[number,number];vertical:[number,number]}>={
  "110":{horizontal:[10,7.99],vertical:[7.99,10]},
  "252":{horizontal:[13.5,10.59],vertical:[10.59,13.5]},
  "520":{horizontal:[20,15.98],vertical:[15.98,20]},
  "1014":{horizontal:[28.5,19.02],vertical:[19.02,28.5]},
};
export function puzzleDetails(option:string){
  const match=/^(110|252|520|1014)(?:\s+pcs)?\s*(?:\((Horizontal|Vertical)\)|(horizontal|vertical))$/i.exec(option.trim());
  if(!match)return null;
  const count=match[1];
  const orientation=(match[2]??match[3]).toLowerCase() as "horizontal"|"vertical";
  const dimensions=sizes[count]?.[orientation];
  if(!dimensions)return null;
  return {count,orientation,width:dimensions[0],height:dimensions[1]};
}
export default function PuzzlePrintLayout({option}:{option:string}){
  const chosen=puzzleDetails(option);
  if(!chosen)return null;
  const portrait=chosen.orientation==="vertical";
  const border:CSSProperties={
    width:portrait?68:104,
    aspectRatio:String(chosen.width)+"/"+String(chosen.height),
    border:"2px solid #735166",
    borderRadius:4,
    background:"#E5EFF0",
    boxShadow:"0 2px 5px #36233416",
    display:"flex",alignItems:"center",justifyContent:"center",
    color:"#453044",fontSize:10,fontWeight:750,letterSpacing:".04em",
    flex:"0 0 auto",textAlign:"center",
    padding:3,boxSizing:"border-box",
  };
  return <div aria-label={"Selected puzzle print layout: "+chosen.count+" pieces, "+chosen.orientation}
    style={{display:"flex",alignItems:"center",gap:14,
      border:"1px solid #dfd0d6",background:"#FCF8FA",padding:"12px 14px",
      borderRadius:12,width:"100%",boxSizing:"border-box",minWidth:0}}>
    <div style={{minWidth:110,height:116,display:"flex",alignItems:"center",
      justifyContent:"center"}}>
      <div style={border} aria-hidden="true">
        {portrait?"Portrait":"Landscape"}
      </div>
    </div>
    <div style={{display:"grid",gap:4,minWidth:0,fontSize:13,lineHeight:1.4,color:"#4B3543"}}>
      <strong style={{fontSize:14}}>Your selected print layout</strong>
      <span>{chosen.count} pieces · {portrait?"Vertical / Portrait":"Horizontal / Landscape"}</span>
      <span>{chosen.width.toFixed(2).replace(/\.00$/,"")}″ W × {chosen.height.toFixed(2).replace(/\.00$/,"")}″ H</span>
      <span style={{fontSize:11,color:"#715D69"}}>Layout guide, not a supplier photograph.</span>
    </div>
  </div>;
}
