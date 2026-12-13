"use client";

import {useEffect,useState} from "react";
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
      inFlight=true;
      try{
        const parsed=JSON.parse(rawDiscovery);
        const rows=JSON.parse(rawPrices) as Record<string,{
          samples?:Array<{
            manufacturingCostCents:number;basicUSShippingCents:number;
            proposedRetailCents:number;modeledContributionCents:number
          }>
        }>;
        if(!Array.isArray(parsed?.items)||parsed.items.length!==288||
           !parsed.audits||!rows||typeof rows!=="object"||Array.isArray(rows))return;
        // Reapply the owner's fixed $5 contribution target before sync,
        // even when an older browser snapshot was saved at $8. Preserve
        // Printify IDs, U.S. shipping methods, and print geometry.
        const normalized=Object.fromEntries(Object.entries(rows).map(([key,q])=>{
          const samples=(q?.samples??[]).map(sample=>{
            const cost=sample.manufacturingCostCents;
            const ship=sample.basicUSShippingCents;
            if(!Number.isSafeInteger(cost)||cost<=0||
               !Number.isSafeInteger(ship)||ship<0)return sample;
            for(let n=1;n<=500;n++){
              const price=n*100-1,fee=Math.ceil(price*.029)+30;
              const contribution=price-cost-ship-fee-100;
              if(contribution>=500)return{
                ...sample,proposedRetailCents:price,
                modeledContributionCents:contribution
              };
            }
            return sample;
          });
          return[key,{...q,samples}];
        }));
        const updatedPrices=JSON.stringify(normalized);
        if(updatedPrices!==rawPrices)
          window.localStorage.setItem(PRICES,updatedPrices);
        const id=checksum(rawDiscovery+"|"+updatedPrices);
        if(window.localStorage.getItem(SYNCED)===id){
          // An older save acknowledgement may precede a successful
          // server-side store registration. Confirm the shared catalog
          // really exists rather than leaving the shop permanently stale.
          const check=await fetch("/api/expansion-catalog?ownerSync="+Date.now(),{
            cache:"no-store"
          }).then(r=>r.ok?r.json():null).catch(()=>null);
          if(check?.source==="exact-supplier"&&
             check.exactSupplierSnapshotAvailable===true&&
             Array.isArray(check.items)&&check.items.length===288)return;
          window.localStorage.removeItem(SYNCED);
        }
        const {data:{session},error}=await supabase.auth.getSession();
        if(error||!session?.access_token)return;
        const result=await fetch("/api/admin/expansion-price-sync",{
          method:"POST",cache:"no-store",
          headers:{Authorization:"Bearer "+session.access_token,
            "Content-Type":"application/json"},
          body:JSON.stringify({
            items:parsed.items,audits:parsed.audits,priceReviews:normalized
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

/** Show management navigation only after server-side owner verification. */
export function OwnerManagementLink(){
  const [allowed,setAllowed]=useState(false);
  useEffect(()=>{
    let active=true,version=0;
    async function verify(){
      const current=++version;
      try{
        const {data:{session}}=await supabase.auth.getSession();
        const ok=!!session?.access_token&&await fetch("/api/admin/daily-price-report",{
          headers:{Authorization:"Bearer "+session.access_token},cache:"no-store"
        }).then(r=>r.ok);
        if(active&&current===version)setAllowed(ok);
      }catch{if(active&&current===version)setAllowed(false);}
    }
    void verify();
    const {data:{subscription}}=supabase.auth.onAuthStateChange(event=>{
      if(event==="SIGNED_OUT"){version++;setAllowed(false);}
      else window.setTimeout(()=>{if(active)void verify();},0);
    });
    return()=>{active=false;subscription.unsubscribe();};
  },[]);
  return allowed?<a href="/admin" style={{color:"#652C46",textDecoration:"underline",fontWeight:700}}>Management</a>:null;
}
