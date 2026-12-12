import {GET as recoverPrices,POST as recoverPricesPost} from "../route";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=300;
export async function GET(request:Request){return recoverPrices(request);}
export async function POST(request:Request){return recoverPricesPost(request);}
