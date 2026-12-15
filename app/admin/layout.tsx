"use client";
import {useEffect,useState} from "react";
import {supabase} from "../../lib/supabase";

/** Every Management page is shown ONLY to the signed-in NOVÉA owner. */
export default function OwnerOnly({children}:{children:React.ReactNode}){
  const [state,setState]=useState<"checking"|"owner"|"signed-out"|"not-owner">("checking");
  useEffect(()=>{
    let active=true;
    const check=async()=>{
      const {data:{session}}=await supabase.auth.getSession();
      if(!session?.access_token){if(active)setState("signed-out");return;}
      const r=await fetch("/api/admin/am-i-owner",{cache:"no-store",
        headers:{Authorization:"Bearer "+session.access_token}}).catch(()=>null);
      const ok=r?.ok?((await r.json().catch(()=>null)) as {owner?:boolean}|null)?.owner===true:false;
      if(!active)return;
      if(ok){
        // This browser is the owner's: keep it out of visitor analytics.
        try{localStorage.setItem("novea-owner-browser","1");localStorage.setItem("va-disable","true");}catch{/* fine */}
      }
      setState(ok?"owner":"not-owner");
    };
    void check();
    const {data:sub}=supabase.auth.onAuthStateChange(()=>{void check();});
    return()=>{active=false;sub.subscription.unsubscribe();};
  },[]);
  if(state==="owner")return <>{children}</>;
  const box:React.CSSProperties={maxWidth:460,margin:"80px auto",padding:28,textAlign:"center",
    fontFamily:"Arial, sans-serif",color:"#3d2a33"};
  if(state==="checking")return <div style={box}>Checking…</div>;
  return <div style={box}>
    <h1 style={{color:"#652C46",fontSize:26}}>Private page</h1>
    {state==="signed-out"
      ?<><p>Sign in with the owner account to continue.</p>
        <a href="/my-designs" style={{display:"inline-block",marginTop:10,background:"#652C46",color:"white",
          padding:"12px 22px",borderRadius:10,textDecoration:"none",fontWeight:700}}>Sign in</a>
        <p style={{fontSize:13,marginTop:14}}>After signing in, come back to this page.</p></>
      :<p>This page isn't available.</p>}
    <p style={{marginTop:24}}><a href="/" style={{color:"#652C46"}}>Back to the shop</a></p>
  </div>;
}
