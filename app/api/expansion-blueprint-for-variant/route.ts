import "server-only";
import {NextResponse} from "next/server";
import {expansionBlueprintForVariant} from "../../../lib/novea-expansion-sale";

/** Public, read-only: product number for a supplier option (reopens old saved designs). */
export const runtime="nodejs";
export async function GET(request:Request){
  const v=Number(new URL(request.url).searchParams.get("variantId"));
  if(!Number.isSafeInteger(v)||v<=0)return NextResponse.json({error:"Invalid"},{status:400});
  const blueprintId=await expansionBlueprintForVariant(v).catch(()=>null);
  return NextResponse.json({blueprintId},{headers:{"Cache-Control":"public, max-age=600"}});
}
