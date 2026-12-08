"use client";

import { useEffect, useState } from "react";
import { colorSwatchColor, selectedColor } from "./productSelectionColor";

/**
 * The selected-color image is Printify's own front garment view, read-only
 * from the shop's existing private template. It is NOT a NOVÉA-drawn shirt
 * or a generated product mockup. Only the fabric group of Printify's blank
 * garment source is colored; the selected option comes from the approved SKU.
 *
 * When the supplier has no corresponding view, show an original supplier
 * photograph explicitly labeled as an example, never pretend the photographed
 * garment matches the selected fabric color.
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
  const [view,setView]=useState<{id:number;src:string}|null>(null);
  const [brokenViewId,setBrokenViewId]=useState<number|null>(null);

  useEffect(()=>{
    let active=true;
    setView(null);
    setBrokenViewId(null);
    if(exactColorPhoto || !Number.isSafeInteger(id) || id<=0) return()=>{active=false};
    const controller=new AbortController();
    fetch("/api/shirt-variant-preview?variantId="+id,{
      cache:"default",signal:controller.signal,
    })
      .then(r=>r.ok?r.json():null)
      .then(data=>{
        if(!active)return;
        const expected="/api/shirt-variant-preview?variantId="+id+"&format=svg";
        if(data?.exact===true&&data.src===expected){
          // area=0 hides the internal design/print-area guide, leaving only
          // the genuine Printify garment view for the selected fabric color.
          setView({id,src:expected+"&area=0"});
        }
      })
      .catch(()=>{/* The original supplier photograph remains available. */});
    return()=>{active=false;controller.abort()};
  },[id,exactColorPhoto,name]);

  const supplierView=!exactColorPhoto&&view?.id===id&&brokenViewId!==id
    ?view.src:null;
  const photograph=!!fallbackPhoto&&!supplierView;
  return <div style={{
    position:"absolute",inset:0,display:"flex",flexDirection:"column",
    alignItems:"stretch",justifyContent:"center",
    background:"#f7f5f1",boxSizing:"border-box",
    overflow:"hidden",minWidth:0,minHeight:0,
  }}>
    <div style={{position:"relative",minHeight:0,flex:"1 1 auto",margin:"8px 8px 2px",
      display:"flex",justifyContent:"center",alignItems:"center",overflow:"hidden"}}>
      {supplierView
        ?<img key={supplierView} src={supplierView}
           alt={"Genuine Printify blank garment view for "+name+
             ", selected fabric color "+color+", size "+size}
           loading="lazy" onError={()=>setBrokenViewId(id)}
           style={{display:"block",width:"100%",height:"100%",maxWidth:"100%",
             maxHeight:"100%",objectFit:"contain",objectPosition:"center",
             minHeight:0,minWidth:0,flex:"0 1 auto"}}/>
        :fallbackPhoto
          ?<img key={name+":"+String(id)+":"+fallbackPhoto} src={fallbackPhoto}
             alt={"Printify supplier photograph of "+name+
               (exactColorPhoto?". Selected fabric color "+color+
                 ".":". Example fabric color; selected color is "+color+".")}
             loading="lazy"
             style={{display:"block",width:"100%",height:"100%",maxWidth:"100%",
               maxHeight:"100%",objectFit:"contain",objectPosition:"center",
               minHeight:0,minWidth:0,flex:"0 1 auto"}}/>
          :<p role="status" style={{textAlign:"center",fontSize:13,color:"#66515a",
              padding:12}}>Supplier view unavailable for this option.</p>}
    </div>
    <div aria-live="polite" style={{flex:"0 0 auto",display:"flex",
      justifyContent:"space-between",gap:8,alignItems:"center",
      fontSize:11,padding:"6px 10px 9px",color:"#492d35",fontWeight:650,
      flexWrap:"wrap"}}>
      <span style={{display:"inline-flex",alignItems:"center",gap:6}}>
        <span aria-hidden="true" style={{
          display:"inline-block",width:18,height:18,flex:"0 0 18px",
          background:colorSwatchColor(color),border:"1px solid #8c8384",borderRadius:4,
        }}/>
        Selected: {color} · {size}
      </span>
      <span style={{fontWeight:400}}>
        {supplierView
          ?"Printify garment view · selected fabric shade may vary"
          :exactColorPhoto&&photograph
            ?"Real Printify photo · selected fabric color"
            :"Real Printify photo · example color"}
      </span>
    </div>
  </div>;
}
