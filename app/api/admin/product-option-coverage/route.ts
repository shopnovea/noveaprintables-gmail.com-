import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {printifyRequest} from "../../../../lib/printify";
import {groups,allOwnerApproved} from "../../../../lib/merch-supplier-variant-groups";
import type {SupplierVariantResponse} from "../../../../lib/merch-supplier-variant-groups";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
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
       status:missingApproved.length?"APPROVED_SKU_NOT_CURRENTLY_AVAILABLE":
         unapproved.length?"ADDITIONAL_SUPPLIER_CHOICES_FOUND":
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
