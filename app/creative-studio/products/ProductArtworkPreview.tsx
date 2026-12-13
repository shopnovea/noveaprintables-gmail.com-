"use client";
import {useState} from "react";
type Placement={x:number;y:number;w:number;h:number;angle?:number;clip?:string};
function placement(name:string):Placement|null{
 const n=name.toLowerCase();
 if(n.includes("bandana"))return {x:39,y:72,w:34,h:28,angle:18,clip:"polygon(0 0,100% 0,80% 75%,25% 100%)"};
 return null;
}
export default function ProductArtworkPreview({name,option,artwork,photo,width,height}:{name:string;option:string;artwork:string|null;photo:string|null;width:number;height:number}){
 const [failed,setFailed]=useState<string|null>(null);
 const p=placement(name);
 return <div className="novea-universal-review">
 {photo&&failed!==photo?<div style={{display:"flex",justifyContent:"center",background:"#f7f5f1",borderRadius:8,padding:9}}>
 <div style={{position:"relative",display:"inline-block",maxWidth:"100%",lineHeight:0}}>
 <img src={photo} alt={name+" supplier product"} onError={()=>setFailed(photo)} style={{display:"block",maxWidth:"100%",maxHeight:340,width:"auto",height:"auto"}}/>
 {p&&artwork&&<div style={{position:"absolute",left:p.x+"%",top:p.y+"%",width:p.w+"%",height:p.h+"%",transform:"translate(-50%,-50%) rotate("+(p.angle??0)+"deg)",clipPath:p.clip,overflow:"hidden",mixBlendMode:"multiply",pointerEvents:"none"}}><img src={artwork} alt="Approximate design placement" style={{width:"100%",height:"100%",objectFit:"contain"}}/></div>}
 </div></div>:<p>Supplier photograph unavailable.</p>}
 {!p&&artwork&&<div style={{textAlign:"center",marginTop:8}}><img src={artwork} alt="Printable artwork" style={{maxWidth:"100%",maxHeight:180,aspectRatio:width/height,objectFit:"contain"}}/></div>}
 <p style={{fontSize:12,textAlign:"center",color:"#604f55"}}>Selected: {option}. {p?"Approximate on-product preview. Confirm final placement in the design workspace.":"Supplier reference and printable artwork. On-product placement is not yet available for this style."}</p>
 </div>;
}
