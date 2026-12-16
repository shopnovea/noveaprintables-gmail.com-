import {MAX_PRINTIFY_PAGES} from "../../../lib/printify-page-limit";
import {NextResponse} from "next/server";
import {getPrintifyConfig} from "../../../lib/printify";
import {SELECTED_NEW_ARRIVALS} from "../../../lib/selected-new-arrivals";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const h={"Cache-Control":"private, no-store"};
type Template={title?:string;visible?:boolean;blueprint_id?:number;
  print_provider_id?:number;variants?:Array<{id?:number;cost?:number;
    is_enabled?:boolean;is_available?:boolean}>};
type Page={data?:Template[];last_page?:number};
const cases=SELECTED_NEW_ARRIVALS.filter(x=>
  x.category==="Phone Cases & Accessories"&&/case/i.test(x.title)&&x.blueprintId
);
async function readPage(page:number,token:string,shopId:string){
 const r=await fetch("https://api.printify.com/v1/shops/"+shopId+
   "/products.json?page="+page+"&limit=50",{
   headers:{Authorization:"Bearer "+token,Accept:"application/json"},
   cache:"no-store",signal:AbortSignal.timeout(13000)
 });
 if(!r.ok)throw Error("Supplier inventory inaccessible");
 const d=await r.json() as Page;
 if(!Array.isArray(d.data)||!Number.isSafeInteger(d.last_page)||d.last_page!<1)
   throw Error("Supplier inventory malformed");
 return d;
}
/** READ ONLY. Reports only whether original hidden supplier costs already
 * exist for shortlisted cases. Never exposes their actual prices, Printify
 * shop records or customer data, and never writes to Printify.
 */
export async function GET(){
 try{
  const {token,shopId}=getPrintifyConfig();
  const first=await readPage(1,token,shopId);
  // Fail closed rather than silently claim a complete inventory.
  if(first.last_page!>MAX_PRINTIFY_PAGES)throw Error("Supplier inventory exceeds audit limit");
  const rest=await Promise.all(Array.from({length:first.last_page!-1},(_,i)=>
    readPage(i+2,token,shopId)));
  const rows=[first,...rest].flatMap(p=>p.data??[]);
  const summary=cases.map(item=>{
    const templates=rows.filter(t=>t.blueprint_id===item.blueprintId&&
      t.visible===false&&t.title?.startsWith("NOVÉA INTERNAL"));
    const priced=templates.flatMap(t=>t.variants??[]).filter(v=>
      Number.isSafeInteger(v.id)&&Number.isSafeInteger(v.cost)&&
      (v.cost??0)>0&&v.is_enabled!==false&&v.is_available!==false);
    return {title:item.title,blueprintId:item.blueprintId,
      privateCostTemplateCount:templates.length,
      exactCostVariantRecords:priced.length,
      costVerificationReady:priced.length>0,
      checkoutActivated:false};
  });
  return NextResponse.json({inventoryPagesChecked:1+rest.length,styles:summary,
    caveat:"Cost records are required, but are not by themselves retail approval. Fresh US supplier, artwork, shipping, minimum contribution, account registration and checkout verification are mandatory.",
    noSupplierOrdersCreated:true},{headers:h});
 }catch{
  return NextResponse.json({verificationComplete:false,
    reason:"Private supplier cost records could not be audited.",
    noSupplierOrdersCreated:true},{status:503,headers:h});
 }
}
