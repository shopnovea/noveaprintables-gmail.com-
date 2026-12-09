import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {printifyRequest} from "../../../../lib/printify";
import {getApprovedMerchCatalog} from "../../../../lib/keepsake-approved-merch";
import {additionalApprovedVariants} from "../../../../lib/additional-approved-merch";
import {specialtySaleSkus} from "../../../../lib/specialty-sale";
import {expansionSaleSkus} from "../../../../lib/expansion-sale";
import {nextScreen11Skus} from "../../../../lib/next-screen-11-sale";
import {finalSixSkus} from "../../../../lib/final-six-sale";
import {phoneCaseSkus} from "../../../../lib/phone-case-sale";
import {BABY_KIDS_SALE_OPTIONS} from "../../../../lib/baby-kids-sale-options";
import {KEEPSAKE_PRODUCTS} from "../../../../lib/keepsake-config";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
type OptionRow={title:string;blueprintId:number;providerId:number;
  variantId:number;option:string};
type SupplierVariant={id:number;title?:string;is_available?:boolean};
type SupplierVariantResponse=SupplierVariant[]|{
  variants?:SupplierVariant[]
};
function allOwnerApproved():OptionRow[]{
  const source:OptionRow[]=[
    ...getApprovedMerchCatalog(),
    ...additionalApprovedVariants(),
    ...specialtySaleSkus(),
    ...expansionSaleSkus(),
    ...nextScreen11Skus(),
    ...finalSixSkus(),
    ...phoneCaseSkus(),
    ...BABY_KIDS_SALE_OPTIONS.map(row=>({
      title:row.title,blueprintId:row.blueprintId,
      providerId:row.providerId,variantId:row.variantId,option:row.option
    })),
    {
      title:"Personalized Mouse Pad",
      blueprintId:KEEPSAKE_PRODUCTS["mouse-pad"].blueprintId,
      providerId:KEEPSAKE_PRODUCTS["mouse-pad"].providerId,
      variantId:KEEPSAKE_PRODUCTS["mouse-pad"].variantId,
      option:"9 × 8 inches / Rectangle"
    }
  ].filter(row=>Number.isSafeInteger(row.blueprintId)&&
    Number.isSafeInteger(row.providerId)&&
    Number.isSafeInteger(row.variantId)&&
    row.blueprintId>0&&row.providerId>0&&row.variantId>0);
  return source.filter((v,i,arr)=>arr.findIndex(w=>
    w.title===v.title&&w.blueprintId===v.blueprintId&&
    w.providerId===v.providerId&&w.variantId===v.variantId)===i);
}
function groups(){
 const map=new Map<string,{
   title:string;blueprintId:number;providerId:number;approved:OptionRow[]
 }>();
 for(const row of allOwnerApproved()){
   const key=row.title+"|"+row.blueprintId+"|"+row.providerId;
   const previous=map.get(key);
   if(previous)previous.approved.push(row);
   else map.set(key,{title:row.title,blueprintId:row.blueprintId,
     providerId:row.providerId,approved:[row]});
 }
 return [...map.values()].sort((a,b)=>a.title.localeCompare(b.title)||
   a.providerId-b.providerId);
}
async function ownerAuthorized(request:Request){
 const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(!email||!url||!anon||!token)return false;
 const auth=createClient(url,anon,{
   auth:{persistSession:false,autoRefreshToken:false}
 });
 const {data:{user},error}=await auth.auth.getUser(token);
 return !error&&!!user?.email_confirmed_at&&
   user.email?.trim().toLowerCase()===email;
}
/** Read-only and batch-bounded source-of-truth option coverage.
 * Checks all approved blueprint/provider pairs, not just the three
 * variants previously shown by the storefront. Extra Printify choices
 * are NEVER automatically added to the sale allowlist or priced.
 * Does not inspect private customer data or trigger a Printify write.
 */
export async function GET(request:Request){
 if(!(await ownerAuthorized(request)))
   return NextResponse.json({error:"NOVÉA owner sign-in required."},
     {status:403,headers});
 const all=groups(),params=new URL(request.url).searchParams;
 const offset=Number(params.get("offset")??0),batchSize=6;
 if(!Number.isSafeInteger(offset)||offset<0||
    offset>=all.length||offset%batchSize!==0)
   return NextResponse.json({error:"Invalid read-only catalog audit offset."},
     {status:400,headers});
 const batch=all.slice(offset,offset+batchSize);
 const results=await Promise.all(batch.map(async group=>{
   const ids=new Set(group.approved.map(row=>row.variantId));
   try{
     const base="/catalog/blueprints/"+group.blueprintId+
       "/print_providers/"+group.providerId+"/variants.json";
     const raw=await printifyRequest<SupplierVariantResponse>(base);
     const rows=Array.isArray(raw)?raw:raw.variants??[];
     if(!Array.isArray(rows))throw Error("Supplier variant listing unavailable.");
     const available=rows.filter(v=>Number.isSafeInteger(v.id)&&
       v.is_available!==false);
     const sellerIds=new Set(available.map(v=>v.id));
     const unapproved=available.filter(v=>!ids.has(v.id));
     const missingApproved=[...ids].filter(id=>!sellerIds.has(id));
     return {
       title:group.title,blueprintId:group.blueprintId,
       providerId:group.providerId,
       status:unapproved.length?"ADDITIONAL_SUPPLIER_CHOICES_FOUND":
         missingApproved.length?"APPROVED_SKU_NOT_CURRENTLY_AVAILABLE":
         "MAPPED_ALL_AVAILABLE_SUPPLIER_OPTIONS",
       catalogVariantCount:available.length,
       approvedVariantCount:ids.size,
       additionalSupplierVariantCount:unapproved.length,
       approvedNotAvailableCount:missingApproved.length,
       approvedNotAvailableIds:missingApproved.slice(0,12),
       additionalSupplierExamples:unapproved.slice(0,15).map(v=>({
         variantId:v.id,option:v.title??"Unnamed Printify variant",
         status:"BROWSE_ONLY_NO_APPROVED_RETAIL"
       })),
     };
   }catch(error){
     return {
       title:group.title,blueprintId:group.blueprintId,
       providerId:group.providerId,status:"CATALOG_UNAVAILABLE",
       catalogVariantCount:null,approvedVariantCount:ids.size,
       additionalSupplierVariantCount:null,
       approvedNotAvailableCount:null,
       additionalSupplierExamples:[],
       reason:error instanceof Error?error.message.slice(0,160):
         "Printify variant lookup failed."
     };
   }
 }));
 return NextResponse.json({
   readOnly:true,noPricesApproved:true,noStoreChanges:true,
   noPayments:true,noPrintifyOrders:true,
   note:"Catalog variants and seller-approved exact SKUs are DIFFERENT. "+
     "Additional choices are browse-only until each U.S. provider, "+
     "shop manufacturing cost, artwork/print area, shipping and "+
     "retail price are individually verified.",
   totalProviderStyleGroups:all.length,
   totalOwnerApprovedExactSkuRows:allOwnerApproved().length,
   offset,batchSize,nextOffset:offset+batch.length<all.length?
     offset+batch.length:null,results
 },{headers});
}
