"use client";

import { useEffect, useState } from "react";
import { DELIVERY } from "../../../lib/business-info";

/**
 * Delivery time shown on product pages before checkout (Google requires
 * production and shipping times to be clear before purchase).
 * Through December 24, 2026 it also showed a Christmas planning note.
 */
export default function ChristmasDeliveryNotice({compact=false}:{compact?:boolean}) {
  const [christmas,setChristmas]=useState(false);
  useEffect(()=>{
    const today=new Date();
    setChristmas(today.getFullYear()===2026 && today.getMonth()===11 && today.getDate()<=24);
  },[]);
  return (
    <aside aria-label="Delivery time" role="note" style={{
      maxWidth:compact?undefined:820,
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
        {christmas?"🎄 Planning a Christmas gift?":"📦 Made to order just for you"}
      </strong>
      <span>
        {christmas?"Order as early as possible for the best chance of arrival by December 24. ":""}
        Making: about {DELIVERY.make}. U.S. shipping: about {DELIVERY.ship}. Estimates; times vary by product.{" "}
        <a href="/shipping-policy" style={{color:"#643747"}}>Shipping details</a>
      </span>
    </aside>
  );
}
