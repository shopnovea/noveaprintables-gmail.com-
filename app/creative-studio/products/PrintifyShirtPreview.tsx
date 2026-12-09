"use client";
import {useEffect,useState} from "react";
import {colorSwatchColor,selectedColor,selectedSize} from "./productSelectionColor";

type MatchedPhoto={variantId:number;url:string};

/** Show genuine Printify product photography — not an SVG shirt drawing and
 * not a recolored studio background. When Printify provides a front-view
 * photographic mockup explicitly associated with the selected SKU, use it;
 * otherwise keep the first supplier photograph and show the chosen fabric
 * swatch without pretending it matches the photo.
 */
export default function PrintifyShirtPreview({
  name,option,variantId,fallbackPhoto,exactColorPhoto=false,preferCatalogPhoto=false,babyKids=false,
}:{
  name:string;option:string;variantId:number|string|null;fallbackPhoto:string|null;
  exactColorPhoto?:boolean;preferCatalogPhoto?:boolean;babyKids?:boolean;
}){
  const color=selectedColor(name,option)||"Not specified";
  const size=selectedSize(name,option);
  const sample=colorSwatchColor(color);
  const id=Number(variantId);
  const [matched,setMatched]=useState<MatchedPhoto|null>(null);
  const [photoFailed,setPhotoFailed]=useState<string|null>(null);
  const [showPrintArea,setShowPrintArea]=useState(false);
  const [printAreaUnavailable,setPrintAreaUnavailable]=useState(false);
  const canLookUp=Number.isSafeInteger(id)&&id>0;
  // The guide is the printer's own blank garment view, not a drawn-on
  // approximation or a proof with the customer's design already printed.
  const printAreaUrl=babyKids
    ? "/api/baby-kids/variant-photo?variantId="+id+"&format=guide"
    : "/api/shirt-variant-preview?variantId="+id+"&format=svg";
  useEffect(()=>{
    setShowPrintArea(false);
    setPrintAreaUnavailable(false);
  },[id]);
  useEffect(()=>{
    if(exactColorPhoto||preferCatalogPhoto||!canLookUp)return;
    let active=true;
    fetch(babyKids?
      "/api/baby-kids/variant-photo?variantId="+id:
      "/api/shirt-variant-preview?variantId="+id+"&format=photo",{
      cache:"default",
    }).then(r=>r.ok?r.json():null).then(data=>{
      if(!active)return;
      if(data?.exact!==true||data.variantId!==id||
        typeof data.src!=="string")return;
      try{
        const url=new URL(data.src);
        if(url.protocol==="https:"&&url.hostname==="images.printify.com"){
          setMatched({variantId:id,url:data.src});
        }
      }catch{/* Supplier returned no verified photo. */}
    }).catch(()=>{/* Show original actual supplier photo and a clear color swatch. */});
    return()=>{active=false};
  },[id,canLookUp,exactColorPhoto,preferCatalogPhoto,babyKids]);
  const selectedMatchedPhoto=!preferCatalogPhoto&&!exactColorPhoto&&matched?.variantId===id?matched.url:null;
  const source=selectedMatchedPhoto||fallbackPhoto;
  const isExact=!preferCatalogPhoto&&(exactColorPhoto||!!selectedMatchedPhoto);
  return <div style={{
    position:"absolute",inset:0,display:"flex",flexDirection:"column",
    alignItems:"stretch",justifyContent:"center",background:"#f7f5f1",
    boxSizing:"border-box",overflow:"hidden",minWidth:0,minHeight:0,
  }}>
    <div style={{
      position:"relative",minHeight:0,flex:"1 1 auto",margin:"8px 8px 2px",
      display:"flex",alignItems:"center",justifyContent:"center",
      padding:5,overflow:"hidden",
    }}>
      {showPrintArea&&!printAreaUnavailable
        ?<img src={printAreaUrl} loading="lazy"
          alt={"Official Printify garment print area for "+name+" — "+option}
          onError={()=>setPrintAreaUnavailable(true)}
          style={{display:"block",width:"100%",height:"100%",maxWidth:"100%",
            maxHeight:"100%",objectFit:"contain",objectPosition:"center",
            minWidth:0,minHeight:0}}/>
        :source&&photoFailed!==source
        ?<img src={source} loading="lazy"
          alt={isExact
            ? "Real Printify supplier photo for "+name+" in "+color
            : "Real Printify product photo of "+name+"; selected color is "+color}
          onError={()=>setPhotoFailed(source)}
          style={{display:"block",width:"100%",height:"100%",maxWidth:"100%",
            maxHeight:"100%",objectFit:"contain",objectPosition:"center",
            minWidth:0,minHeight:0}}/>
        :<p role="status" style={{padding:16,textAlign:"center",fontSize:13}}>
          Printify product photo temporarily unavailable
        </p>}
    </div>
    <div style={{flex:"0 0 auto",fontSize:12,padding:"8px 10px 10px",
      color:"#492d35",display:"grid",gap:6,background:"#fffdfb",
      borderTop:"1px solid #e6dcde"}}>
      <span style={{display:"inline-flex",gap:8,alignItems:"center",fontWeight:750}}>
        <span aria-hidden="true" style={{width:28,height:28,flex:"0 0 28px",
          background:sample,border:"1px solid #8c8384",borderRadius:5}}/>
        Selected: {color} · {size}
      </span>
      {canLookUp&&<button type="button"
        aria-pressed={showPrintArea&&!printAreaUnavailable}
        onClick={()=>{setShowPrintArea(current=>!current);setPrintAreaUnavailable(false);}}
        style={{justifySelf:"start",background:"#fff",color:"#652C46",
          border:"1px solid #b9a2af",borderRadius:7,padding:"7px 9px",
          cursor:"pointer",fontSize:12,fontWeight:700}}>
        {showPrintArea&&!printAreaUnavailable
          ?"Show supplier product photo":"Show where the design prints"}
      </button>}
      <span style={{fontSize:11,lineHeight:1.4}}>
        {showPrintArea&&!printAreaUnavailable
          ?"Official supplier garment guide for this option. The printable area is marked by Printify; your actual artwork is reviewed separately."
          :showPrintArea&&printAreaUnavailable
            ?"An exact print-area guide is unavailable for this variation. The supplier's product photo is shown instead."
            :isExact
          ?(babyKids?"Printify supplier view matched to the selected size and color."
            :"Printify photo matched to this color.")
          :"Actual supplier example. The selected color is shown in the swatch; photograph may differ."}
      </span>
    </div>
  </div>;
}
