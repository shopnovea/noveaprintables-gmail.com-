"use client";

import {useEffect,useState} from "react";
import {colorSwatchColor,selectedColor} from "./productSelectionColor";

type ColorPreview={key:string;src:string};

/**
 * Start with Printify's actual first catalog photograph. When the chosen
 * color doesn't have an exact Printify photograph, colorize only the light
 * garment pixels of that photograph (not the background), retaining the
 * fabric folds and original photographic silhouette. This is a visual color
 * example, never a supplier-verified exact-color photo or a print proof.
 * Pixel reading uses NOVÉA's fixed, read-only same-origin photo proxy.
 * If the supplier photo cannot be separated safely, show it unchanged
 * and make the selected-color swatch and limitation explicit.
 */
function tintWhiteShirt(
  image:HTMLImageElement,colorHex:string,
):string|null{
  const rgb=colorHex.match(/^#([0-9a-f]{6})$/i)?.[1];
  if(!rgb)return null;
  const target=[
    parseInt(rgb.slice(0,2),16),
    parseInt(rgb.slice(2,4),16),
    parseInt(rgb.slice(4,6),16),
  ];
  const width=Math.max(1,Math.min(550,image.naturalWidth));
  const height=Math.max(1,Math.round(image.naturalHeight*width/image.naturalWidth));
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)return null;
  ctx.drawImage(image,0,0,width,height);
  const frame=ctx.getImageData(0,0,width,height);
  const pixels=frame.data;
  const pixelCount=width*height;
  const background=[0,0,0];
  let n=0;
  // Average the untouched outside corners of the Printify product photo.
  for(const [cx,cy] of [[.05,.05],[.95,.05],[.05,.95],[.95,.95]]){
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
      const x=Math.min(width-1,Math.max(0,Math.round(width*cx)+dx));
      const y=Math.min(height-1,Math.max(0,Math.round(height*cy)+dy));
      const k=(y*width+x)*4;
      for(let c=0;c<3;c++)background[c]+=pixels[k+c];
      n++;
    }
  }
  for(let c=0;c<3;c++)background[c]/=n;
  const bgLum=(background[0]+background[1]+background[2])/3;
  // Only neutral, noticeably lighter fabric than its surrounding photo
  // qualifies; this specifically prevents recoloring the photograph's wall,
  // floor, or a person's skin.
  const isGarment=(i:number)=>{
    const k=i*4;
    const r=pixels[k],g=pixels[k+1],b=pixels[k+2];
    const min=Math.min(r,g,b),max=Math.max(r,g,b);
    const lum=(r+g+b)/3;
    const difference=Math.hypot(r-background[0],g-background[1],b-background[2]);
    return lum>bgLum+28 && min>170 && max-min<14 && difference>55;
  };
  // Select the connected shirt area rather than every white region.
  // A supplier image without the expected clean white blank garment is left
  // alone — no invented render or incorrectly colored background.
  const starts=[
    [0.5,0.58],[0.5,0.50],[0.5,0.65],[0.45,0.56],[0.55,0.56],
  ];
  let seed=-1;
  for(const [x,y] of starts){
    const ix=Math.round(x*(width-1)),iy=Math.round(y*(height-1));
    const candidate=iy*width+ix;
    if(isGarment(candidate)){seed=candidate;break;}
  }
  if(seed<0)return null;
  const mask=new Uint8Array(pixelCount);
  const stack=new Int32Array(pixelCount);
  let head=0,tail=0;
  stack[tail++]=seed;mask[seed]=1;
  let count=0;
  while(head<tail){
    const current=stack[head++];
    count++;
    const x=current%width,y=Math.floor(current/width);
    const neighbors=[
      x>0?current-1:-1,x+1<width?current+1:-1,
      y>0?current-width:-1,y+1<height?current+width:-1,
    ];
    for(const next of neighbors){
      if(next<0||mask[next]!==0||!isGarment(next))continue;
      mask[next]=1;stack[tail++]=next;
    }
  }
  // Broad connected areas indicate a white studio backdrop rather than
  // isolated garment fabric; don't tint such images.
  if(count<pixelCount*.025||count>pixelCount*.50)return null;
  for(let i=0;i<pixelCount;i++){
    if(!mask[i])continue;
    const k=i*4;
    const r=pixels[k],g=pixels[k+1],b=pixels[k+2];
    const lum=(r+g+b)/3;
    // Soft image edges and original fabric shadows remain in place.
    const alpha=Math.max(0,Math.min(1,(lum-bgLum-6)/16));
    const shade=Math.max(.65,Math.min(1.07,lum/247));
    for(let c=0;c<3;c++){
      const desired=target[c]*shade;
      pixels[k+c]=Math.round(pixels[k+c]*(1-alpha)+desired*alpha);
    }
  }
  ctx.putImageData(frame,0,0);
  return canvas.toDataURL("image/png");
}

export default function PrintifyShirtPreview({
  name,option,variantId,fallbackPhoto,exactColorPhoto=false,
}:{
  name:string;option:string;variantId:number|string|null;fallbackPhoto:string|null;
  exactColorPhoto?:boolean;
}){
  const color=selectedColor(name,option)||"Not specified";
  const size=option.split(" / ")[0]?.trim()||"";
  const sample=colorSwatchColor(color);
  const key=name+"|"+color;
  const needsTint=!!fallbackPhoto&&!exactColorPhoto&&color!=="White";
  const [preview,setPreview]=useState<ColorPreview|null>(null);
  const [failed,setFailed]=useState<string|null>(null);
  const [photoFailed,setPhotoFailed]=useState<string|null>(null);
  const currentPreview=needsTint&&preview?.key===key?preview.src:null;
  const tintUnavailable=failed===key;
  const visiblePhoto=currentPreview||fallbackPhoto;
  useEffect(()=>{
    if(!needsTint)return;
    let active=true;
    const image=new Image();
    image.decoding="async";
    image.onload=()=>{
      if(!active)return;
      try{
        const rendered=tintWhiteShirt(image,sample);
        if(!active)return;
        if(rendered){setPreview({key,src:rendered});setFailed(null);}
        else setFailed(key);
      }catch{if(active)setFailed(key);}
    };
    image.onerror=()=>{if(active)setFailed(key);};
    image.src="/api/shirt-photo-base?name="+encodeURIComponent(name);
    return()=>{active=false;image.onload=null;image.onerror=null;};
  },[name,key,needsTint,sample]);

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
      {visiblePhoto&&photoFailed!==visiblePhoto
        ?<img key={name+":"+String(variantId)+":"+(currentPreview?"tinted:"+color:"original")}
          src={visiblePhoto}
          alt={currentPreview
            ?name+" in a simulated "+color+" shirt color based on a genuine Printify photo"
            :name+" — actual Printify supplier product photograph"}
          loading="lazy" onError={()=>setPhotoFailed(visiblePhoto)}
          style={{display:"block",width:"100%",height:"100%",maxWidth:"100%",
            maxHeight:"100%",objectFit:"contain",objectPosition:"center",
            minHeight:0,minWidth:0}}/>
        :<p role="status" style={{padding:16,textAlign:"center",fontSize:13}}>
          Printify product photo temporarily unavailable
        </p>}
    </div>
    <div style={{flex:"0 0 auto",fontSize:12,padding:"6px 10px 9px",
      color:"#492d35",display:"grid",gap:4}}>
      <span style={{display:"inline-flex",gap:6,alignItems:"center",fontWeight:700}}>
        <span aria-hidden="true" style={{width:18,height:18,flex:"0 0 18px",
          background:sample,border:"1px solid #8c8384",borderRadius:4}}/>
        Selected: {color} · {size}
      </span>
      <span style={{fontSize:11,lineHeight:1.4}}>
        {exactColorPhoto?"Actual Printify photo in your selected color."
        :currentPreview?"Color preview on a real Printify photo; actual shade may vary."
        :needsTint&&!tintUnavailable?"Preparing the selected shirt color…"
        :needsTint?"Real Printify photo; selected-color image unavailable."
        :"Real Printify supplier product photograph."}
      </span>
    </div>
  </div>;
}
