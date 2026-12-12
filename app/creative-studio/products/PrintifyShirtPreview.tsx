"use client";
import {useEffect,useState} from "react";
import {colorSwatchColor,selectedColor,selectedSize} from "./productSelectionColor";
import {supplierVariantPhoto} from "./shirtSupplierPhotoClient";

type MatchedPhoto={variantId:number;url:string};

/** Show genuine Printify product photography — not an SVG shirt drawing and
 * not a recolored studio background. When Printify provides a front-view
 * photographic mockup explicitly associated with the selected SKU, use it;
 * otherwise keep the first supplier photograph and show the chosen fabric
 * swatch without pretending it matches the photo.
 */
export default function PrintifyShirtPreview({
  name,option,variantId,fallbackPhoto,exactColorPhoto=false,preferCatalogPhoto=false,babyKids=false,artwork=null,
}:{
  name:string;option:string;variantId:number|string|null;fallbackPhoto:string|null;
  exactColorPhoto?:boolean;preferCatalogPhoto?:boolean;babyKids?:boolean;
  artwork?:string|null;
}){
  const color=selectedColor(name,option)||"Not specified";
  const size=selectedSize(name,option);
  const sample=colorSwatchColor(color);
  const id=Number(variantId);
  const [matched,setMatched]=useState<MatchedPhoto|null>(null);
  const [photoFailed,setPhotoFailed]=useState<string|null>(null);
  const [showPrintArea,setShowPrintArea]=useState(false);
  const [showPhotoInstead,setShowPhotoInstead]=useState(false);
  const [nativeGuide,setNativeGuide]=useState<string|null>(null);
  const [artworkGuide,setArtworkGuide]=useState<string|null>(null);
  const [printAreaUnavailable,setPrintAreaUnavailable]=useState(false);
  const canLookUp=Number.isSafeInteger(id)&&id>0;
  // The guide is the printer's own blank garment view, not a drawn-on
  // approximation or a proof with the customer's design already printed.
  const printAreaUrl=babyKids
    ? "/api/baby-kids/variant-photo?variantId="+id+"&format=guide"
    : "/api/shirt-variant-preview?variantId="+id+"&format=svg";
  useEffect(()=>{
    setShowPrintArea(false);
    setShowPhotoInstead(false);
    setNativeGuide(null);
    setArtworkGuide(null);
    setPrintAreaUnavailable(false);
    // Do not retain a failed image or a previous supplier match when the
    // shopper switches between sizes, colors, or garment styles.
    setMatched(null);
    setPhotoFailed(null);
  },[id,name,option]);
  useEffect(()=>{
    if(exactColorPhoto||preferCatalogPhoto||!canLookUp)return;
    let active=true;
    void supplierVariantPhoto(id,babyKids).then(data=>{
      if(!active||data?.exact!==true||data.variantId!==id||
         typeof data.src!=="string")return;
      setMatched({variantId:id,url:data.src});
    });
    return()=>{active=false};
  },[id,canLookUp,exactColorPhoto,preferCatalogPhoto,babyKids]);

  // Load the supplier's original SVG once per option. Never infer the placement
  // from a catalog photo or invent a shirt outline or printing dimensions.
  useEffect(()=>{
    if(!artwork||!canLookUp)return;
    const controller=new AbortController();
    let active=true;
    setNativeGuide(null);
    void fetch(printAreaUrl,{cache:"force-cache",signal:controller.signal})
      .then(async response=>{
        if(!response.ok)throw new Error("No verified supplier print guide");
        const svg=await response.text();
        if(!svg.startsWith("<svg")||svg.length>200000||
          !svg.includes('id="placeholder_front"'))
          throw new Error("Supplier print area unavailable");
        if(active)setNativeGuide(svg);
      }).catch(()=>{
        if(active){setNativeGuide(null);setPrintAreaUnavailable(true);}
      });
    return()=>{active=false;controller.abort();};
  },[artwork?true:false,id,babyKids,canLookUp,printAreaUrl]);

  // Insert the actual current print preview inside Printify's own SVG
  // placeholder_front, not into an arbitrary percentage of the photograph.
  useEffect(()=>{
    setArtworkGuide(null);
    if(!nativeGuide||!artwork||printAreaUnavailable)return;
    let url:string|null=null;
    try{
      const documentSvg=new DOMParser().parseFromString(nativeGuide,"image/svg+xml");
      if(documentSvg.querySelector("parsererror"))throw new Error("Invalid supplier guide");
      const placeholder=documentSvg.querySelector('[id="placeholder_front"]');
      if(!placeholder)throw new Error("No verified print placement");
      const w=Number(placeholder.getAttribute("width"));
      const h=Number(placeholder.getAttribute("height"));
      if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)
        throw new Error("Print placement dimensions invalid");
      const image=documentSvg.createElementNS("http://www.w3.org/2000/svg","image");
      image.setAttribute("x","0");image.setAttribute("y","0");
      image.setAttribute("width",String(w));image.setAttribute("height",String(h));
      image.setAttribute("preserveAspectRatio","none");
      image.setAttribute("href",artwork);
      // Draw the art below the authentic supplier dashed print-area outline.
      placeholder.insertBefore(image,placeholder.firstChild);
      const serialized=new XMLSerializer().serializeToString(documentSvg.documentElement);
      url=URL.createObjectURL(new Blob([serialized],{type:"image/svg+xml"}));
      setArtworkGuide(url);
    }catch{
      setPrintAreaUnavailable(true);
    }
    return()=>{if(url)URL.revokeObjectURL(url);};
  },[nativeGuide,artwork,printAreaUnavailable]);
  const designVisible=!!artworkGuide&&!showPhotoInstead&&!printAreaUnavailable;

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
      {designVisible
        ?<img src={artworkGuide||undefined} alt={"Your artwork on the selected "+name+" supplier print-area guide"}
          onError={()=>setPrintAreaUnavailable(true)}
          style={{display:"block",width:"100%",height:"100%",maxWidth:"100%",
            maxHeight:"100%",objectFit:"contain",objectPosition:"center"}}/>
        :showPrintArea&&!printAreaUnavailable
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
        aria-pressed={designVisible||showPrintArea&&!printAreaUnavailable}
        onClick={()=>{
          if(artworkGuide&&!printAreaUnavailable)
            setShowPhotoInstead(current=>!current);
          else {setShowPrintArea(current=>!current);setPrintAreaUnavailable(false);}
        }}
        style={{justifySelf:"start",background:"#fff",color:"#652C46",
          border:"1px solid #b9a2af",borderRadius:7,padding:"7px 9px",
          cursor:"pointer",fontSize:12,fontWeight:700}}>
        {artworkGuide&&!printAreaUnavailable
          ?(showPhotoInstead?"Show design on shirt":"Show supplier product photo")
          :showPrintArea&&!printAreaUnavailable
            ?"Show supplier product photo":"Show where the design prints"}
      </button>}
      <span style={{fontSize:11,lineHeight:1.4}}>
        {designVisible
          ?"Your design is shown inside Printify's exact front print area on the supplier garment guide. This is a placement preview, not a manufacturing proof."
          :showPrintArea&&!printAreaUnavailable
          ?"Official supplier garment guide for this option. The printable area is marked by Printify."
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
