"use client";

import { useId } from "react";
import { colorSwatchColor, selectedColor } from "./productSelectionColor";

/**
 * Full-garment color mockup: tint is CLIPPED TO THE T-SHIRT.
 *
 * Supplier catalog marketing photos often show fabric close-ups or a shirt
 * with an unrelated print; they aren't variant-linked mockups. This separate
 * front-of-shirt preview illustrates the selected garment color without
 * recoloring the photo's background. The supplier photos remain accessible
 * in each product's expandable photo gallery.
 */
export default function TShirtColorPreview({name,option}:{
  name:string;
  option:string;
}){
  const id=useId().replace(/:/g,"");
  const clip="garment-clip-"+id;
  const lighting="garment-light-"+id;
  const shadow="garment-shadow-"+id;
  const clothNoise="garment-texture-"+id;
  const color=selectedColor(name,option)||"White";
  const fabric=colorSwatchColor(color);
  const vNeck=/V-Neck/.test(name);
  const fitted=/Women/.test(name);
  const [size]=option.split(" / ");

  const neckline=vNeck
    ? "L 177 53 L 220 98 L 263 53"
    : "L 177 53 C 179 93 261 93 263 53";
  const frontShape=[
    "M 133 67",neckline,
    "L 306 67",
    "C 327 73 342 83 356 95",
    "L 395 149 L 345 182 L 321 144",
    fitted
      ? "L 314 202 Q 306 243 319 323 Q 220 341 121 323 Q 135 242 126 202"
      : "L 320 329 Q 220 343 120 329 L 119 144",
    "L 94 182 L 45 149 L 83 95",
    "C 97 82 111 73 133 67 Z",
  ].join(" ");

  return <div style={{
    position:"absolute",inset:0,
    display:"flex",alignItems:"center",justifyContent:"center",
    flexDirection:"column",boxSizing:"border-box",
    padding:"10px 10px 18px",
    background:"#f7f4f1",
  }}>
    <svg viewBox="0 0 440 365" width="100%" height="100%"
      role="img" aria-label={name+" color mockup, size "+size+", "+color}
      style={{maxHeight:"100%",maxWidth:"100%",display:"block",overflow:"visible"}}>
      <defs>
        <clipPath id={clip}><path d={frontShape}/></clipPath>
        <linearGradient id={lighting} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff" stopOpacity=".32"/>
          <stop offset="24%" stopColor="#fff" stopOpacity=".03"/>
          <stop offset="52%" stopColor="#000" stopOpacity=".06"/>
          <stop offset="76%" stopColor="#fff" stopOpacity=".15"/>
          <stop offset="100%" stopColor="#000" stopOpacity=".12"/>
        </linearGradient>
        <filter id={shadow} x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="5" stdDeviation="7"
            floodColor="#2b2128" floodOpacity=".22"/>
        </filter>
        <filter id={clothNoise} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".28" numOctaves="2" seed="7" result="noise"/>
          <feColorMatrix in="noise" type="saturate" values="0"/>
          <feComponentTransfer><feFuncA type="linear" slope=".06"/></feComponentTransfer>
        </filter>
      </defs>
      <path d={frontShape} fill={fabric} filter={`url(#${shadow})`}/>
      <g clipPath={`url(#${clip})`}>
        <rect width="440" height="365" fill={`url(#${lighting})`}/>
        <rect width="440" height="365" filter={`url(#${clothNoise})`} opacity=".5"/>
        <path d="M134 68 Q117 105 126 202 L125 320
                 M305 68 Q321 104 315 205 L315 322"
              fill="none" stroke="#000" strokeOpacity=".065" strokeWidth="11"/>
        <path d="M148 80 Q164 116 151 186 M291 80 Q278 116 289 186"
              fill="none" stroke="#fff" strokeOpacity=".19" strokeWidth="8"/>
        <path d="M127 313 Q220 326 312 313"
              fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="6"/>
        <path d="M90 173 L58 151 M348 174 L382 152"
              fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="4"/>
        <path d="M174 110 Q205 103 244 110"
              fill="none" stroke="#000" strokeOpacity=".025" strokeWidth="5"/>
      </g>
      <path d={frontShape} fill="none" stroke="#3d3437"
        strokeOpacity=".22" strokeWidth="1.5"/>
      <path d={vNeck
        ? "M177 54 Q186 80 220 99 Q252 79 263 54"
        : "M177 53 C179 93 261 93 263 53"}
        fill="none" stroke="#201c1e" strokeOpacity=".23" strokeWidth="5"
        strokeLinecap="round"/>
      <path d={vNeck
        ? "M180 57 L220 94 L260 57"
        : "M181 56 C187 85 253 85 259 56"}
        fill="none" stroke="#fff" strokeOpacity=".34" strokeWidth="2"
        strokeLinecap="round"/>
      <path d="M134 69 Q140 85 155 92 M306 69 Q299 85 284 92"
        fill="none" stroke="#fff" strokeOpacity=".26" strokeWidth="2"/>
      <path d="M94 176 L53 146 M345 176 L391 145"
        fill="none" stroke="#3d3437" strokeOpacity=".16" strokeWidth="1.8"/>
    </svg>
    <span style={{
      color:"#66515a",fontSize:11,fontWeight:600,
      textAlign:"center",lineHeight:1.3,flexShrink:0,
      letterSpacing:".015em",
    }}>
      {color} · Size {size} · Color illustration
    </span>
  </div>;
}
