import "server-only";
/** Plain-text email to the store owner (same Resend setup as order alerts).
 * Never throws: an email problem must not stop a background job. */
export async function sendOwnerAlert(subject:string,text:string,key:string):Promise<boolean>{
  const apiKey=process.env.RESEND_API_KEY?.trim();
  const to=process.env.NOVEA_ORDER_ALERT_TO?.trim()||process.env.KEEPSAKE_OWNER_EMAIL?.trim();
  if(!apiKey||!to)return false;
  const from=process.env.NOVEA_ORDER_ALERT_FROM?.trim()||"NOVÉA ODELIS <orders@mail.noveaodelis.com>";
  try{
    const r=await fetch("https://api.resend.com/emails",{method:"POST",
      headers:{Authorization:"Bearer "+apiKey,"Content-Type":"application/json",
        "Idempotency-Key":("novea-alert-"+key).slice(0,250)},
      body:JSON.stringify({from,to:[to],subject:subject.slice(0,150),text}),
      cache:"no-store",signal:AbortSignal.timeout(10000)});
    return r.ok;
  }catch{return false;}
}
