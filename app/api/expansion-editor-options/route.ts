import "server-only";
import {NextResponse} from "next/server";
import {expansionEditorOptions} from "../../../lib/novea-expansion-sale";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=35;
const headers={"Cache-Control":"public, s-maxage=60, stale-while-revalidate=120"};
export async function GET(request:Request){
  const params=new URL(request.url).searchParams;
  const id=Number(params.get("blueprintId"));
  if(!Number.isSafeInteger(id)||id<=0)return NextResponse.json({
    available:false,options:[]},{status:400,headers});
  try{
    const options=await expansionEditorOptions(id);
    return NextResponse.json({available:options.length>0,options},{headers});
  }catch{
    return NextResponse.json({available:false,options:[]},{headers});
  }
}
