import {createClient} from "@supabase/supabase-js";
export const dynamic="force-dynamic";
/** Tells the Management pages whether the signed-in person is the owner. */
export async function GET(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  let owner=false;
  if(url&&anon&&email&&token){
    const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data:{user},error}=await auth.auth.getUser(token);
    owner=!error&&!!user?.email_confirmed_at&&user.email?.trim().toLowerCase()===email;
  }
  return Response.json({owner},{headers:{"Cache-Control":"no-store"}});
}
