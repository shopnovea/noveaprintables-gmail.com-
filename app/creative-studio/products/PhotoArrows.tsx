"use client";
/** Left/right arrows over a product photo (replaces the row of small
 * thumbnails). Place inside a position:relative photo box. */
export default function PhotoArrows({count,index,onPick,label="photo"}:{
  count:number;index:number;onPick:(i:number)=>void;label?:string;
}){
  if(count<2)return null;
  const go=(e:React.MouseEvent,d:number)=>{e.preventDefault();e.stopPropagation();
    onPick(((index<0?0:index)+d+count)%count);};
  return <>
    <button type="button" className="novea-photo-arrow novea-photo-arrow-left"
      aria-label={"Previous "+label} onClick={e=>go(e,-1)}>‹</button>
    <button type="button" className="novea-photo-arrow novea-photo-arrow-right"
      aria-label={"Next "+label} onClick={e=>go(e,1)}>›</button>
    <span className="novea-photo-count" aria-live="polite">{(index<0?0:index)+1} / {count}</span>
  </>;
}
