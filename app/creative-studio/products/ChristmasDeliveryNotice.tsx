"use client";

import { useEffect, useState } from "react";

/**
 * For personalized merchandise in December 2026. Holiday supplier deadlines
 * are best-effort estimates, not contractual delivery guarantees.
 * This notice disappears automatically after December 24, 2026.
 */
export default function ChristmasDeliveryNotice({compact=false}:{compact?:boolean}) {
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    const today=new Date();
    setVisible(today.getFullYear()===2026 && today.getMonth()===11 && today.getDate()<=24);
  },[]);
  if(!visible)return null;
  return (
    <aside aria-label="Christmas delivery status" role="note" style={{
      maxWidth:compact?undefined:1080,
      margin:compact?"8px 0":"16px auto",
      padding:compact?"10px 12px":"14px 18px",
      background:"#FFF9ED",
      color:"#5A3F35",
      border:"1px solid #DFC9A9",
      borderRadius:12,
      fontSize:compact?12:14,
      lineHeight:1.5,
      boxSizing:"border-box",
      width:"100%"
    }}>
      <strong style={{display:"block",color:"#643747",fontSize:compact?13:15}}>
        🎄 Christmas delivery: Not guaranteed
      </strong>
      {compact
        ? <span>Arrival by December 24 cannot be confirmed for made-to-order products.</span>
        : <p style={{margin:"5px 0 0"}}>
            Each personalized item is made after you order. We cannot confirm arrival by
            December 24, 2026. Production time, shipping destination and carrier delays
            affect delivery. Faster shipping may be offered at checkout, but does not
            shorten production time. Please plan for possible arrival after Christmas.
          </p>}
    </aside>
  );
}
