"use client";

import { selectedColor } from "./productSelectionColor";

/** Real Printify supplier photos ONLY. No fabricated silhouette, vector
 * shirt, recoloring, clipping or DO-NOT-PRINT internal template mockups.
 * The chosen size and fabric color are displayed separately when the
 * supplier does not provide an independently verified exact-color photo.
 */
export default function PrintifyShirtPreview({
  name, option, variantId, fallbackPhoto, exactColorPhoto=false,
}: {
  name:string;option:string;variantId:number|string|null;fallbackPhoto:string|null;
  exactColorPhoto?:boolean;
}){
  const color=selectedColor(name,option)||"Not specified";
  const size=option.split(" / ")[0]?.trim()||"";
  return <div style={{
    position:"absolute",inset:0,display:"flex",flexDirection:"column",
    alignItems:"stretch",justifyContent:"center",
    background:"#f7f5f1",boxSizing:"border-box",
    overflow:"hidden",minWidth:0,minHeight:0,
  }}>
    <div style={{position:"relative",minHeight:0,flex:"1 1 auto",margin:"8px 8px 2px",
      display:"flex",justifyContent:"center",alignItems:"center",overflow:"hidden"}}>
      {fallbackPhoto
        ? <img key={name+":"+String(variantId)+":"+fallbackPhoto} src={fallbackPhoto}
          alt={"Genuine Printify supplier photograph of "+name+
            ". Selected size "+size+" and color "+color+
            (exactColorPhoto?"; photographed fabric matches selected color.":"; photographed fabric may be another available color.")}
          loading="lazy"
          style={{display:"block",width:"100%",height:"100%",
            objectFit:"contain",objectPosition:"center",maxWidth:"100%",
            maxHeight:"100%",minHeight:0,minWidth:0,flex:"0 1 auto"}}/>
        : <p role="status" style={{textAlign:"center",fontSize:13,color:"#66515a",
           padding:12}}>Supplier photograph unavailable for this option.</p>}
    </div>
    <div aria-live="polite" style={{flex:"0 0 auto",display:"flex",
      justifyContent:"space-between",gap:8,alignItems:"center",
      fontSize:11,padding:"5px 10px 8px",color:"#492d35",fontWeight:650,
      flexWrap:"wrap"}}>
      <span>Selected: {color} · {size}</span>
      <span style={{fontWeight:400}}>{exactColorPhoto
        ?"Real Printify photo · selected fabric color"
        :"Real Printify supplier photo · example color"}</span>
    </div>
  </div>;
}
