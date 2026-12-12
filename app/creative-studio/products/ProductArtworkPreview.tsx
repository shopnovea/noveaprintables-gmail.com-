"use client";
import {useState} from "react";

/** One review area for products without a supplier-authored interactive
 * on-product preview. The image on the left is an actual supplier reference;
 * the image on the right is the exact user's artwork, proportioned to the
 * registered print area. Never paste artwork onto an uncalibrated photograph.
 */
export default function ProductArtworkPreview({
  name,option,artwork,photo,width,height,
}:{
  name:string;option:string;artwork:string|null;photo:string|null;
  width:number;height:number;
}){
  const [failed,setFailed]=useState<string|null>(null);
  const printRatio=width>0&&height>0?width/height:1;
  const photoReady=!!photo&&failed!==photo;
  return <div className="novea-universal-review">
    <div className="novea-universal-review-grid" style={{
      display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",
      gap:10,width:"100%",alignItems:"stretch"
    }}>
      <div style={{minWidth:0}}>
        <p style={{textAlign:"center",fontSize:12,fontWeight:700,
          margin:"0 0 6px",color:"#652c46"}}>Real supplier product</p>
        <div style={{height:230,background:"#f7f5f1",borderRadius:8,
          display:"flex",alignItems:"center",justifyContent:"center",padding:9,
          boxSizing:"border-box",overflow:"hidden"}}>
          {photoReady?<img src={photo!} alt={name+" supplier product example"}
            loading="lazy" onError={()=>setFailed(photo!)}
            style={{width:"100%",height:"100%",objectFit:"contain",
              objectPosition:"center",display:"block"}}/>
            :<span role="status" style={{fontSize:12,textAlign:"center"}}>
              Supplier photograph unavailable.
            </span>}
        </div>
      </div>
      <div style={{minWidth:0}}>
        <p style={{textAlign:"center",fontSize:12,fontWeight:700,
          margin:"0 0 6px",color:"#652c46"}}>Your printable artwork</p>
        <div style={{height:230,background:"#f7f5f1",borderRadius:8,
          display:"grid",placeItems:"center",padding:9,boxSizing:"border-box",
          overflow:"hidden"}}>
          {artwork?<div style={{width:"100%",height:"100%",display:"grid",
            placeItems:"center",minWidth:0,minHeight:0}}>
            <img src={artwork} alt={"Your artwork for "+name}
              draggable={false}
              style={{display:"block",height:"auto",width:"auto",
                maxHeight:"100%",maxWidth:"100%",aspectRatio:printRatio,
                objectFit:"contain",boxShadow:"0 1px 5px #00000016",
                backgroundColor:"#fff"}}/>
          </div>:<span style={{fontSize:12,textAlign:"center",padding:12}}>
            Upload artwork or add text to see your design here.
          </span>}
        </div>
      </div>
    </div>
    <p style={{fontSize:12,lineHeight:1.5,textAlign:"center",
      color:"#604f55",margin:"10px 0 0"}}>
      Selected: {option}. Your artwork is shown alongside the supplier product,
      at the recorded print-area proportions. This is not a calibrated
      on-product mockup. Confirm placement using the design workspace.
    </p>
  </div>;
}
