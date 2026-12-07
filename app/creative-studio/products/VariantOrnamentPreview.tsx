"use client";
import {useId} from "react";

/**
 * A shape-and-color-accurate ILLUSTRATION, not a supplier photo or a proof.
 * For multi-variant ornaments, a generic supplier image is misleading when
 * an entirely different shape/finish has been selected. This depiction changes
 * with the exact option and is deliberately labelled as illustrative.
 */
export function hasVariantOrnamentPreview(title:string){
  return title==="Double-Sided Metal Ornaments"||
    title==="Engraved Leatherette Ornament"||
    title==="Crystal Glass Ornament"||
    title==="Crystal Glass Ornament — Engraved"||
    title==="Two-Sided Ceramic Ornament";
}
const finishColors:Record<string,string>={
  "black":"#242328","black with silver string":"#242328",
  "blue with silver string":"#304e76",
  "dark brown":"#55392c","gray":"#777b81","light brown":"#b98b66",
  "pink":"#d78aa5","rawhide":"#aa784e","rustic":"#85573d"
};
function shapeForOption(option:string){
  const part=option.split("/")[0].split("+")[0].trim().toLowerCase();
  return part==="circle"?"round":part;
}
function shapePath(shape:string){
  switch(shape){
    case "bell": return "M180 94 C145 102 141 119 139 151 C138 184 124 208 114 225 Q180 242 246 225 C235 208 221 184 221 151 C219 118 213 102 180 94 Z";
    case "tree": return "M180 92 L217 133 L204 133 L239 184 L220 184 L250 224 L191 224 L191 240 L169 240 L169 224 L110 224 L140 184 L121 184 L156 133 L143 133 Z";
    case "star": return "M180 87 L206 148 L272 150 L224 193 L239 253 L180 217 L121 253 L136 193 L88 150 L154 148 Z";
    case "heart":return "M180 240 C151 211 106 184 106 143 C106 101 155 91 180 126 C205 91 254 101 254 143 C254 184 209 211 180 240 Z";
    case "benelux":return "M115 108 Q140 82 165 98 L196 94 Q229 86 245 115 L247 150 Q270 171 246 190 L245 221 Q221 246 193 233 L161 237 Q135 246 112 221 L115 191 Q91 172 114 150 Z";
    case "berlin":return "M113 116 Q117 95 141 95 L219 95 Q243 95 247 116 L251 130 Q226 148 251 168 L250 211 Q247 235 219 235 L141 235 Q113 235 110 211 L109 168 Q134 148 109 130 Z";
    default:return "";
  }
}
export default function VariantOrnamentPreview({title,option}:{title:string;option:string}){
  const id=useId().replace(/:/g,"");
  const isLeather=title==="Engraved Leatherette Ornament";
  const isMetal=title==="Double-Sided Metal Ornaments";
  const isGlass=title==="Crystal Glass Ornament"||title==="Crystal Glass Ornament — Engraved";
  const shape=shapeForOption(option);
  const colorName=isLeather?(option.split("/")[1]?.trim()??"Black"):"";
  const shade=isLeather?(finishColors[colorName.toLowerCase()]??"#805846"):
    isMetal?"#f8f9f8":isGlass?"#e8f4f5":"#fffdf7";
  const hasPackaging=isMetal&&/white gift packaging/i.test(option);
  const silverCord=isLeather&&/silver string/i.test(colorName);
  const cord=isGlass?"#bd744a":silverCord?"#a9a9b0":isMetal?"#b54c58":"#c5a65f";
  const name=shape==="round"?"Round":shape[0].toUpperCase()+shape.slice(1);
  const decorative=shape!=="round"&&shape!=="oval";
  const path=decorative?shapePath(shape):"";
  const stroke=isLeather?"#ead5ba":isGlass?"#b0cdd1":isMetal?"#c5c9c9":"#ddd3c7";
  const fillUrl="url(#ornfill-"+id+")";
  const interior=decorative?
    <path d={path} fill={fillUrl} stroke={stroke} strokeWidth="3" strokeLinejoin="round"/>:
    <ellipse cx="180" cy="166" rx={shape==="oval"?70:81} ry={shape==="oval"?85:77}
      fill={fillUrl} stroke={stroke} strokeWidth="3"/>;
  const stitch=isLeather?(decorative?
    <path d={path} fill="none" stroke="#dfc9b0" strokeWidth="2" strokeDasharray="3.5 5"
      opacity=".76" transform="translate(180 166) scale(.91) translate(-180 -166)"/>:
    <ellipse cx="180" cy="166" rx={shape==="oval"?62:73} ry={shape==="oval"?77:69}
      fill="none" stroke="#dfc9b0" strokeWidth="2" strokeDasharray="3.5 5" opacity=".72"/>):null;
  const label=[name,isLeather?colorName:"",hasPackaging?"White gift packaging":""]
    .filter(Boolean).join(" · ");
  return <div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",
    alignItems:"center",justifyContent:"center",padding:"6px 8px",boxSizing:"border-box",
    background:"#f8f5f1",overflow:"hidden",borderRadius:9}}>
    <svg viewBox="0 0 360 270" role="img"
      aria-label={"Illustrated "+label+" ornament selected"}
      preserveAspectRatio="xMidYMid meet"
      style={{width:"100%",maxHeight:"calc(100% - 38px)",flex:"1 1 auto",minHeight:0}}>
      <defs>
        <linearGradient id={"ornfill-"+id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={isLeather?"#ead5ae":isGlass?"#ffffff":isMetal?"#fff":"#fffefa"}
            stopOpacity={isGlass?".9":"1"}/>
          <stop offset="50%" stopColor={shade} stopOpacity={isGlass?".63":"1"}/>
          <stop offset="100%" stopColor={isLeather?"#583c29":isGlass?"#a5c2c6":isMetal?"#ecebea":"#e7e1d6"}
            stopOpacity={isGlass?".64":"1"}/>
        </linearGradient>
        <filter id={"ornshadow-"+id} x="-25%" y="-25%" width="150%" height="155%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#6f6061" floodOpacity=".24"/>
        </filter>
      </defs>
      <ellipse cx="180" cy="248" rx="92" ry="9" fill="#c6c1ba" opacity=".29"/>
      {hasPackaging&&<>
        <rect x="245" y="95" width="86" height="125" rx="7" fill="#fbfaf8"
          stroke="#c4bdb2" strokeWidth="2" filter={"url(#ornshadow-"+id+")"}/>
        <rect x="254" y="107" width="68" height="103" rx="3" fill="#f7f4f0" stroke="#e5e0d9"/>
        <path d="M287 107V210 M254 152H322" fill="none" stroke="#d3c0b3" strokeWidth="3"/>
        <path d="M287 153 C265 143 266 128 282 138 L287 147 C307 127 320 143 287 153 Z"
          fill="#d8bfb0" stroke="#ccb4a9" strokeWidth="1"/>
      </>}
      <path d="M180 91 C167 68 163 29 184 20 C209 10 226 35 201 55" fill="none"
        stroke={cord} strokeWidth="3.7" strokeLinecap="round"/>
      <g filter={"url(#ornshadow-"+id+")"}>
        {interior}
        {stitch}
        {!isLeather&&!isGlass&&
          <path d={decorative?"M154 123 Q179 106 202 118":"M148 127 Q171 109 201 115"} fill="none"
            stroke="white" opacity=".75" strokeWidth="5" strokeLinecap="round"/>}
        {isGlass&&<path d="M137 145 Q145 115 172 111" fill="none" stroke="#fff"
          opacity=".75" strokeWidth="8" strokeLinecap="round"/>}
      </g>
      <circle cx="180" cy={shape==="star"?116:shape==="tree"?110:shape==="heart"?125:107}
        r="5.5" fill="#f7f5ed" stroke={isLeather?"#b59b77":isMetal?"#c8c4c1":cord}
        strokeWidth="2"/>
      {hasPackaging&&<text x="288" y="239" fontSize="11" textAnchor="middle" fill="#6a5357">
        Gift packaging
      </text>}
    </svg>
    <div style={{fontSize:12,lineHeight:1.3,whiteSpace:"normal",textAlign:"center",
      color:"#653e52",fontWeight:700,maxWidth:"100%",overflowWrap:"anywhere"}}>{label}</div>
    <div style={{fontSize:10.5,color:"#73666b",marginTop:2,textAlign:"center"}}>
      Shape and color illustration · Finished appearance may vary
    </div>
  </div>;
}