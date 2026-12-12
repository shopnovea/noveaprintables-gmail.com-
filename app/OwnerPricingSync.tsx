"use client";

import {useEffect} from "react";
import {supabase} from "../lib/supabase";

/** On NOVÉA's own website, quietly carry forward the supplier-cost review
 * that the owner already completed in this browser. This is deliberately
 * never run for shoppers lacking the owner-only local audit records.
 *
 * Saves quotes to NOVÉA's server; it does not publish a sale or start payment.
 */
const DISCOVERY="novea_private_288_discovery_20261212";
const PRICES="novea_private_288_exact_cost_20261212";
const SYNCED="novea_owner_pricing_sync_checksum_v1";
function checksum(s:string):string{
  let h=2166136261;
  for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
  return (h>>>0).toString(16)+":"+s.length;
}
export default function OwnerPricingSync(){
  useEffect(()=>{
    let active=true,inFlight=false;
    async function synchronize(){
      if(!active||inFlight)return;
      const rawDiscovery=window.localStorage.getItem(DISCOVERY);
      const rawPrices=window.localStorage.getItem(PRICES);
      if(!rawDiscovery||!rawPrices)return;
      const id=checksum(rawDiscovery+"|"+rawPrices);
      if(window.localStorage.getItem(SYNCED)===id)return;
      inFlight=true;
      try{
        const parsed=JSON.parse(rawDiscovery);
        const rows=JSON.parse(rawPrices);
        if(!Array.isArray(parsed?.items)||parsed.items.length!==288||
           !parsed.audits||!rows||typeof rows!=="object"||Array.isArray(rows))return;
        const {data:{session},error}=await supabase.auth.getSession();
        if(error||!session?.access_token)return;
        const result=await fetch("/api/admin/expansion-price-sync",{
          method:"POST",cache:"no-store",
          headers:{Authorization:"Bearer "+session.access_token,
            "Content-Type":"application/json"},
          body:JSON.stringify({
            items:parsed.items,audits:parsed.audits,priceReviews:rows
          })
        });
        if(!result.ok)return;
        const response=await result.json();
        if(response.saved&&response.registered!==false&&active){
          window.localStorage.setItem(SYNCED,id);
          window.dispatchEvent(new CustomEvent("novea-owner-pricing-synced"));
        }
      }catch{
        // Owner's saved audit never gets overwritten or discarded.
      }finally{inFlight=false;}
    }
    void synchronize();
    const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{
      if(event==="SIGNED_IN"||event==="TOKEN_REFRESHED"){
        // onAuthStateChange callbacks must not await Supabase auth requests.
        window.setTimeout(()=>void synchronize(),0);
      }
    });
    const focus=()=>void synchronize();
    window.addEventListener("focus",focus);
    window.addEventListener("novea-owner-prices-updated",focus);
    window.addEventListener("storage",focus);
    return()=>{
      active=false;
      subscription.unsubscribe();
      window.removeEventListener("focus",focus);
      window.removeEventListener("novea-owner-prices-updated",focus);
      window.removeEventListener("storage",focus);
    };
  },[]);
  return null;
}
