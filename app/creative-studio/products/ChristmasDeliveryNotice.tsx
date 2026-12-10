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
        🎄 Planning a Christmas gift?
      </strong>
      {compact
        ? <span>Made especially for you! Order as early as possible for the best chance of arrival by December 24. Christmas delivery cannot be guaranteed.</span>
        : <p style={{margin:"5px 0 0"}}>
            Your NOVÉA gift is made especially for you! For the best chance of receiving it
            by <strong>December 24</strong>, we recommend ordering as early as possible.
            Production and shipping times vary by product and destination, so Christmas
            delivery cannot be guaranteed.
          </p>}
    </aside>
  );
}
