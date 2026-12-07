import { colorSwatchColor, selectedColor } from "./productSelectionColor";

/**
 * Show chosen fabric color ON the real supplier photograph rather than in a
 * decorative dot. Printify does not provide SKU-linked photos for every
 * size/color. A subtle browser color-blend gives a digital color approximation
 * while keeping the fabric detail, folds and silhouette photographic.
 *
 * Two-tone tote bags keep their unmodified supplier photography: coloring
 * the entire bag would incorrectly recolor the natural canvas body.
 */
export default function ProductSelectionOverlay({name,option}:{
  name:string;option:string;
}){
  const color=selectedColor(name,option);
  const isShirt=/Crew Neck|V-Neck/.test(name);
  const isTote=/Tote/.test(name);
  const isPuzzle=/Puzzle/.test(name);
  const isMouse=/Personalized Mouse Pad/.test(name);
  if(!color&&!isPuzzle&&!isMouse)return null;

  const [size]=option.split(" / ");
  const twoTone=isTote&&Boolean(color&&color.includes("/"));
  const tintable=Boolean(color&&(isShirt||isTote)&&!twoTone);
  const heading=isPuzzle?option:isMouse?"9″ × 8″ rectangle":isShirt?"Size "+size:"";

  return <>
    {tintable&&<div aria-hidden="true" style={{
      position:"absolute",inset:0,zIndex:1,
      background:colorSwatchColor(color!),
      mixBlendMode:"color",opacity:0.95,
      pointerEvents:"none",borderRadius:9,
    }}/>}
    <div aria-live="polite" style={{
      position:"absolute",right:9,top:9,zIndex:2,
      border:"1px solid #e4d7d0",borderRadius:9,background:"#fffdf7f0",
      padding:"7px 10px",maxWidth:"calc(100% - 18px)",
      boxShadow:"0 1px 6px #0002",fontSize:12,color:"#492d35",fontWeight:650,
      lineHeight:1.35,pointerEvents:"none",
    }}>
      {heading&&<div>{heading}</div>}
      {color&&<div style={{marginTop:heading?4:0}}>Color: {color}</div>}
      {tintable&&<div style={{fontSize:10,fontWeight:400,marginTop:2}}>Approximate color preview</div>}
      {twoTone&&<div style={{fontSize:10,fontWeight:400,marginTop:2}}>Supplier photo example</div>}
    </div>
  </>;
}
