import { colorSwatchColor, selectedColor } from "./productSelectionColor";

/* Label changes with a shopper's actual SKU. Supplier photos are examples
 * and may not show the exact selected fabric color, size, or puzzle count. */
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
 const heading=isPuzzle?option:isMouse?"9″ × 8″ rectangle":isShirt?"Size "+size:isTote?"Selected color":"";
 return <div aria-live="polite" style={{
   position:"absolute",right:9,top:9,zIndex:2,
   border:"1px solid #e4d7d0",borderRadius:9,background:"#fffdf7f0",
   padding:"8px 10px",minWidth:100,maxWidth:"calc(100% - 18px)",
   boxShadow:"0 1px 6px #0002",fontSize:12,color:"#492d35",fontWeight:650,
   lineHeight:1.35,pointerEvents:"none",
 }}>
   {heading && <div>{heading}</div>}
   {color&&<div style={{display:"flex",alignItems:"center",gap:7,marginTop:heading?5:0}}>
     <span aria-hidden="true" style={{background:colorSwatchColor(color),
       display:"inline-block",height:19,width:19,minWidth:19,border:"1px solid #aaa",
       borderRadius:"50%"}}/>
     <span>{color}</span>
   </div>}
 </div>;
}
