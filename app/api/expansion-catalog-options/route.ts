import "server-only";
import {NextResponse} from "next/server";
import {expansionCatalogOptions} from "../../../lib/novea-expansion-sale";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const id=Number(new URL(request.url).searchParams.get("blueprintId"));
 if(!Number.isSafeInteger(id)||id<=0)return NextResponse.json({options:[]},{status:400});
 try{return NextResponse.json({options:await expansionCatalogOptions(id)},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=120"}});}
 catch{return NextResponse.json({options:[]},{status:503});}
}
