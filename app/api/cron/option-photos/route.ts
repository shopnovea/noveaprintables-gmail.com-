import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {timingSafeEqual} from "node:crypto";
import {runOptionPhotos} from "../../../../lib/option-photo-job";

/** Scheduled/owner batch runner for option photos (see lib/option-photo-job). */
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
const reply=(v:object,status=200)=>NextResponse.json(v,{status,headers:{"Cache-Control":"private, no-store"}});
function cronAuthorized(request:Request){
  const secret=process.env.CRON_SECRET??"";
  if(secret.length<32)return false;
  const received=Buffer.from(request.headers.get("authorization")??"");
  const expected=Buffer.from("Bearer "+secret);
  return received.length===expected.length&&timingSafeEqual(received,expected);
}
async function ownerAuthorized(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!url||!anon||!owner||!token)return false;
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);
  return !error&&!!user?.email_confirmed_at&&user.email?.trim().toLowerCase()===owner;
}
const limitOf=(request:Request)=>Number(new URL(request.url).searchParams.get("limit"))||2;
export async function GET(request:Request){
  if(!cronAuthorized(request))return reply({error:"Not authorized"},401);
  return runOptionPhotos({limit:limitOf(request),useLock:true});
}
export async function POST(request:Request){
  if(!await ownerAuthorized(request))return reply({error:"Not authorized"},401);
  const only=Number(new URL(request.url).searchParams.get("blueprintId"));
  return runOptionPhotos({limit:limitOf(request),useLock:true,
    ...(Number.isSafeInteger(only)&&only>0?{blueprintId:only,
      redo:new URL(request.url).searchParams.get("redo")==="1"}:{})});
}
