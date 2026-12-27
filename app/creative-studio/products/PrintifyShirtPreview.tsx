"use client";
import {useEffect,useState} from "react";
import {colorSwatchColor,selectedColor,selectedSize} from "./productSelectionColor";
import {supplierVariantPhoto} from "./shirtSupplierPhotoClient";

type MatchedPhoto={variantId:number;url:string};
type Placement={viewWidth:number;viewHeight:number;x:number;y:number;width:number;height:number};

/** Use only the exact selected SKU's Printify-authored front print rectangle.
 * Never guess artwork coordinates from unrelated supplier photos.
 * This customer preview changes no print files, supplier costs or prices.
 */
function readPrintifyPlacement(markup:string):Placement|null{
  try{
    const svg=new DOMParser().parseFromString(markup,"image/svg+xml");
    if(svg.querySelector("parsererror"))return null;
    const root=svg.documentElement;
    const viewBox=(root.getAttribute("viewBox")||"").trim().split(/[\s,]+/).map(Number);
    if(viewBox.length!==4||!viewBox.every(Number.isFinite)||viewBox[2]<=0||viewBox[3]<=0)
      return null;
    const place=svg.querySelector('[id="placeholder_front"]');
    if(!place)return null;
    const width=Number(place.getAttribute("width")),height=Number(place.getAttribute("height"));
    if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)
      return null;
    let x=0,y=0,child=place.parentElement;
    // The Printify blank guide nests its actual printable rectangle under
    // a translated <g>. Reject unsupported transforms, never approximate.
    while(child&&child!==root){
      const transform=child.getAttribute("transform");
      if(transform){
        const m=transform.trim().match(/^translate\(\s*(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)\s*\)$/);
        if(!m)return null;
        x+=Number(m[1]);y+=Number(m[2]);
      }
      child=child.parentElement;
    }
    x-=viewBox[0];y-=viewBox[1];
    if(x<0||y<0||x+width>viewBox[2]+2||y+height>viewBox[3]+2)return null;
    return {viewWidth:viewBox[2],viewHeight:viewBox[3],x,y,width,height};
  }catch{return null;}
}
export default function PrintifyShirtPreview({
  name,option,variantId,fallbackPhoto,exactColorPhoto=false,
  preferCatalogPhoto=false,babyKids=false,artwork=null,onGuideMissing,
}:{
  name:string;option:string;variantId:number|string|null;fallbackPhoto:string|null;
  exactColorPhoto?:boolean;preferCatalogPhoto?:boolean;babyKids?:boolean;artwork?:string|null;
  /** Owner 12/27: tell the editor when this shirt has no placement guide, so it can show Printify's real photo instead. */
  onGuideMissing?:(missing:boolean)=>void;
}){
  // Printify option labels read "Size / Color"; show the real color for any
  // garment, and never "Not specified" when the label simply has no color.
  const labelParts=option.split(" / ").map(part=>part.trim()).filter(Boolean);
  const color=selectedColor(name,option)||labelParts.slice(1).join(" / ");
  const size=selectedSize(name,option);
  const sample=colorSwatchColor(color);
  const id=Number(variantId);
  const [matched,setMatched]=useState<MatchedPhoto|null>(null);
  const [photoFailed,setPhotoFailed]=useState<string|null>(null);
  const [showPhotoInstead,setShowPhotoInstead]=useState(false);
  const [placement,setPlacement]=useState<Placement|null>(null);
  const [loadingGuide,setLoadingGuide]=useState(false);
  const [guideUnavailable,setGuideUnavailable]=useState(false);
  useEffect(()=>{onGuideMissing?.(guideUnavailable);},[guideUnavailable,onGuideMissing]);
  const canLookUp=Number.isSafeInteger(id)&&id>0;
  const printAreaUrl=babyKids
    ?"/api/baby-kids/variant-photo?variantId="+id+"&format=guide"
    :"/api/shirt-variant-preview?variantId="+id+"&format=svg";

  useEffect(()=>{
    setShowPhotoInstead(false);setMatched(null);setPhotoFailed(null);
    setPlacement(null);setGuideUnavailable(false);
  },[id,name,option]);

  useEffect(()=>{
    if(exactColorPhoto||preferCatalogPhoto||!canLookUp)return;
    let active=true;
    void supplierVariantPhoto(id,babyKids).then(data=>{
      if(!active||data?.exact!==true||data.variantId!==id||
         typeof data.src!=="string")return;
      setMatched({variantId:id,url:data.src});
    });
    return()=>{active=false;};
  },[id,canLookUp,exactColorPhoto,preferCatalogPhoto,babyKids]);

  useEffect(()=>{
    if(!artwork||!canLookUp){
      setPlacement(null);setGuideUnavailable(false);setLoadingGuide(false);
      return;
    }
    let active=true;
    const controller=new AbortController();
    setLoadingGuide(true);setGuideUnavailable(false);setPlacement(null);
    void fetch(printAreaUrl,{cache:"force-cache",signal:controller.signal})
      .then(async response=>{
        if(!response.ok)throw new Error("No verified front print area");
        const text=await response.text();
        if(!text.trimStart().startsWith("<svg")||text.length>200000)
          throw new Error("Unsupported supplier guide");
        const next=readPrintifyPlacement(text);
        if(!next)throw new Error("Cannot verify print area coordinates");
        if(active)setPlacement(next);
      }).catch(()=>{
        if(active){setPlacement(null);setGuideUnavailable(true);}
      }).finally(()=>{if(active)setLoadingGuide(false);});
    return()=>{active=false;controller.abort();};
  },[!!artwork,canLookUp,printAreaUrl]);

  const matchedPhoto=!preferCatalogPhoto&&!exactColorPhoto&&matched?.variantId===id?matched.url:null;
  const source=matchedPhoto||fallbackPhoto;
  const exact=!preferCatalogPhoto&&(exactColorPhoto||!!matchedPhoto);
  const showDesign=!!artwork&&!!placement&&!showPhotoInstead;
  return <div style={{
    position:"absolute",inset:0,display:"flex",flexDirection:"column",
    background:"#f7f5f1",overflow:"hidden",minWidth:0,minHeight:0,
  }}>
    <div style={{flex:"1 1 auto",minHeight:0,padding:8,position:"relative",
      display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden"}}>
      {showDesign&&placement
        ?<div style={{
          position:"relative",height:"100%",width:"100%",maxWidth:"100%",maxHeight:"100%",
          display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden",
        }}>
          <div style={{position:"relative",aspectRatio:placement.viewWidth/placement.viewHeight,
            height:"100%",width:"auto",maxHeight:"100%",maxWidth:"100%",minWidth:0,
            flex:"0 1 auto"}}>
            <img src={printAreaUrl} alt={"Printify garment guide for "+name+" — "+option}
              style={{display:"block",height:"100%",width:"100%",objectFit:"fill"}}/>
            <div style={{position:"absolute",
              left:(placement.x/placement.viewWidth*100)+"%",
              top:(placement.y/placement.viewHeight*100)+"%",
              width:(placement.width/placement.viewWidth*100)+"%",
              height:(placement.height/placement.viewHeight*100)+"%",
              overflow:"hidden",pointerEvents:"none"}}>
              <img src={artwork} alt="Your artwork within the supplier's front print area"
                draggable={false} style={{display:"block",width:"100%",height:"100%",objectFit:"fill"}}/>
            </div>
          </div>
        </div>
        :source&&photoFailed!==source
          ?<img src={source} alt={exact
            ?"Printify supplier photograph matched to "+name+" in "+color
            :"Printify product example for "+name+"; selected color: "+color}
            onError={()=>setPhotoFailed(source)}
            style={{width:"100%",height:"100%",maxWidth:"100%",maxHeight:"100%",
              objectFit:"contain",objectPosition:"center"}}/>
          :<p role="status" style={{fontSize:13,textAlign:"center",padding:12}}>
              Supplier photograph unavailable for this option.
            </p>}
    </div>
    {/* Shop cards: the Size/Color dropdowns already say this, so the info
        bar only appears in the design editor (when artwork is shown). */}
    {artwork&&<div style={{flex:"0 0 auto",background:"#fffdfb",borderTop:"1px solid #e6dcde",
      color:"#492d35",padding:"8px 10px",fontSize:12,display:"grid",gap:6}}>
      <span style={{display:"inline-flex",alignItems:"center",gap:8,fontWeight:700}}>
        <span aria-hidden="true" style={{width:24,height:24,background:sample,
          border:"1px solid #8c8384",borderRadius:4}}/>
        {color?color+" · "+size:size}
      </span>
      {placement&&artwork&&<button type="button"
        aria-pressed={showDesign}
        onClick={()=>setShowPhotoInstead(value=>!value)}
        style={{justifySelf:"start",background:"#fff",color:"#652c46",
          border:"1px solid #b9a2af",borderRadius:7,padding:"7px 9px",
          cursor:"pointer",fontSize:12,fontWeight:700}}>
        {showPhotoInstead?"Show design placement":"Show supplier photo"}
      </button>}
      {showDesign
        ?<span>Live design positioned inside the exact supplier print area.
          Final printing may vary slightly.</span>
        :artwork&&loadingGuide
          ?<span role="status">Loading verified design placement…</span>
          :artwork&&guideUnavailable
            ?<span role="status">Design placement is not available for this option.
              Your artwork remains editable; this photo is not a print proof.</span>
            :<span>{exact
              ?"Supplier photo matched to the selected color."
              :"Supplier example photo; selected fabric color may differ."}</span>}
    </div>}
  </div>;
}
