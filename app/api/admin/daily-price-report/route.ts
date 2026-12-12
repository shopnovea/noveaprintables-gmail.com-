import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(v:object,status=200)=>NextResponse.json(v,{
  status,headers:{"Cache-Control":"private, no-store"}
});
/** Owner-only daily supplier review. The scheduler writes this report,
 * but cannot alter public fixed retail or delete customer listings.
 */
export async function GET(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!url||!anon||!service||!email||!token)
    return reply({error:"NOVÉA owner sign-in required."},403);
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await auth.auth.getUser(token);
  if(authError||!user?.email_confirmed_at||
      user.email?.trim().toLowerCase()!==email)
    return reply({error:"NOVÉA owner sign-in required."},403);
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await admin.storage.from("novea-private-pricing")
    .download("internal/owner-pricing/daily-fixed-price-report.json");
  if(error||!data)return reply({hasReport:false,scheduled:true,
    message:"Daily supplier check has not completed its first run."});
  try{
    const report=JSON.parse(await data.text());
    if(report?.kind!=="NOVEA_DAILY_FIXED_PRICE_CHECK"||
       typeof report.startedAt!=="string")
      throw Error("Invalid report");
    return reply({hasReport:true,report});
  }catch{return reply({hasReport:false,scheduled:true,
    message:"Daily check report could not be read."},503);}
}
