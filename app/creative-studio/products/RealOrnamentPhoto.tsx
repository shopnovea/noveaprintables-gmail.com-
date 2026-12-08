"use client";
import {useState} from "react";

/** Genuine product-gallery photographs from each product's own Printify
 * catalog listing. No synthetic ornaments, generated images or inferred
 * photos. Only label a pictured variant exact when the photo has been
 * visually checked for that shape/finish. All approved SKUs remain selectable.
 */
type Picture={url:string|null;pictured:string;exact:boolean};
const gallery={
  metalRound:"https://images.printify.com/api/catalog/66d09e91eb9bbcfb440fabe2?s=520",
  metalBell:"https://images.printify.com/api/catalog/67ee2e09dba012ac200f84f2?s=520",
  metalScene:"https://images.printify.com/api/catalog/66d09e90892c8db36c04a527?s=520",
  leatherOvalBlack:"https://images.printify.com/api/catalog/6a0ed009f3683f74ac025d80?s=520",
  leatherRoundTan:"https://images.printify.com/api/catalog/6a0ed011a7b9384bb20a7882?s=520",
  leatherAssortment:"https://images.printify.com/api/catalog/692db7832d9702b9a10fe0b2?s=520",
  glassEngravedCircle:"https://images.printify.com/api/catalog/6a06e006da5c4cf63e0345be?s=520",
  glassEngravedHeart:"https://images.printify.com/api/catalog/6a06e0024f6240fe8a08946a?s=520",
  glassRound:"https://images.printify.com/api/catalog/67ff781f15eb56cd010b4034?s=520",
  glassHeart:"https://images.printify.com/api/catalog/67f8b8570f645f8e320db922?s=520",
  ceramicRound:"https://images.printify.com/api/catalog/67af3084f37afede890d2fc2?s=520",
} as const;

export const hasRealOrnamentPhoto=(title:string)=>[
  "Double-Sided Metal Ornaments","Engraved Leatherette Ornament",
  "Crystal Glass Ornament","Crystal Glass Ornament — Engraved",
  "Two-Sided Ceramic Ornament"
].includes(title);

export function realOrnamentPicture(title:string,option:string):Picture|null{
  if(!hasRealOrnamentPhoto(title))return null;
  const shape=option.split(" / ")[0].split(" + ")[0].trim();
  if(title==="Double-Sided Metal Ornaments"){
    if(shape==="Bell")return {url:gallery.metalBell,pictured:"Bell",exact:true};
    if(shape==="Round")return {url:gallery.metalRound,pictured:"Round",exact:true};
    return {url:gallery.metalScene,pictured:"Round example",exact:false};
  }
  if(title==="Engraved Leatherette Ornament"){
    const color=option.split(" / ")[1]?.trim()||"";
    if(shape==="Oval")return {url:gallery.leatherOvalBlack,pictured:"Oval, black finish",exact:color==="Black"};
    if(shape==="Round")return {url:gallery.leatherRoundTan,pictured:"Round, brown finish",exact:false};
    return {url:gallery.leatherAssortment,pictured:"Multiple leatherette shapes and finishes",exact:false};
  }
  if(title==="Crystal Glass Ornament — Engraved"){
    return shape==="Heart"
      ?{url:gallery.glassEngravedHeart,pictured:"Heart",exact:true}
      :{url:gallery.glassEngravedCircle,pictured:"Circle",exact:true};
  }
  if(title==="Crystal Glass Ornament"){
    return shape==="Heart"
      ?{url:gallery.glassHeart,pictured:"Heart",exact:true}
      :{url:gallery.glassRound,pictured:"Round",exact:true};
  }
  // Only the Circle photograph is verified as belonging to blueprint 1599.
  // Do not falsely show a Circle as the Heart, Oval, or Star that a customer
  // selected. A shape-specific photo can be added once Printify supplies it.
  if(shape==="Circle")return {url:gallery.ceramicRound,pictured:"Circle",exact:true};
  return {url:null,pictured:shape,exact:false};
}

export default function RealOrnamentPhoto({title,option}:{title:string;option:string}){
  const data=realOrnamentPicture(title,option);
  const [failedUrl,setFailedUrl]=useState("");
  if(!data)return null;
  const label=data.exact?"Photo of selected "+data.pictured.toLowerCase()+" style":
    "Example photo: "+data.pictured+". Selected option: "+option.split(" / ")[0].split(" + ")[0].trim();
  const packing=title==="Double-Sided Metal Ornaments"&&option.includes("White Gift Packaging");
  return <div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",
    alignItems:"center",justifyContent:"center",minWidth:0,minHeight:0,boxSizing:"border-box",
    background:"#f7f5f2",borderRadius:10,padding:"8px 10px 6px",overflow:"hidden"}}>
      {!data.url || failedUrl===data.url
        ?<div role="status" style={{flex:"1 1 auto",display:"grid",placeItems:"center",
            fontSize:13,color:"#66535b",textAlign:"center",padding:16,
            minHeight:0,width:"100%",boxSizing:"border-box"}}>
            {data.url
              ?<>Supplier photo temporarily unavailable. Selected: {option}.</>
              :<>Selected: {option}. A verified supplier photograph for this exact
                   { " " }{data.pictured.toLowerCase()} shape is not yet available.
                   We will not show another shape as your selection.</>}
          </div>
        :<img key={data.url} src={data.url} alt={label} loading="lazy"
          onError={()=>setFailedUrl(data.url)}
          style={{display:"block",width:"100%",maxWidth:"100%",height:"100%",
            minHeight:0,flex:"1 1 auto",objectFit:"contain",objectPosition:"center"}}/>}
      <div aria-live="polite" style={{flex:"0 0 auto",marginTop:5,maxWidth:"100%",
        color:"#684d5d",textAlign:"center",lineHeight:1.28,fontSize:11.5}}>
        {!data.url
          ?"Exact supplier photo not supplied for "+data.pictured
          :data.exact?"Actual product photo · "+data.pictured
          :"Actual product photo · "+data.pictured+" (selected option may look different)"}
        {packing&&<span style={{display:"block"}}>White gift packaging included, not shown</span>}
      </div>
    </div>;
}
