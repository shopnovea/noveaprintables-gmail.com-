import "server-only";
import {
 NOVEA_288_BULK_TARGET,
 NOVEA_288_MIN_NET_CONTRIBUTION_CENTS,
 NOVEA_KNOWN_STYLE_NAMES,
 NOVEA_KNOWN_BLUEPRINT_IDS,
 normalizeNoveaCatalogName
} from "./novea-288-existing-snapshot";

/** Hard gate for ONE atomic NOVÉA retail release. No partially approved
 * products, placeholder photos, supplier catalog prices, inferred US origin,
 * unverified shipping or manual Printify fulfillment are silently accepted.
 * All 288 NEW styles must pass together or none are published.
 */
export type Novea288ApprovedProduct={
  title:string;blueprintId:number;providerId:number;variantId:number;
  supplierCountry:"US";
  exactPrintArea:{position:string;width:number;height:number};
  exactManufacturingCostCents:number;
  verifiedBasicUSShippingCents:number;
  retailPriceCents:number;
  seasonalReserveCents:number;
  supplierPhotoUrls:string[];
  activeSellerProductId:string;
  editorUrl:string;
  approvedByOwner:boolean;
  supplierVerifiedAt:string;
  readyToCheckout:boolean;
  readyForManualFulfillment:boolean;
};

export type Novea288GateResult={
  ready:boolean;target:number;approved:number;remaining:number;
  violations:string[];
};
const integer=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const oldTitles=new Set(NOVEA_KNOWN_STYLE_NAMES.map(normalizeNoveaCatalogName));
const oldIds=new Set(NOVEA_KNOWN_BLUEPRINT_IDS);
function isCurrentISO(value:string,now:number):boolean{
 const t=Date.parse(value);
 return Number.isFinite(t)&&t<=now&&now-t<=24*3600*1000;
}
export function evaluate288Release(
  rows:readonly Novea288ApprovedProduct[],
  now:number=Date.now()
):Novea288GateResult{
 const errors:string[]=[];
 if(rows.length!==NOVEA_288_BULK_TARGET)
  errors.push("Exactly 288 new, fully approved product styles required.");
 const nameSet=new Set<string>(),blueprintSet=new Set<number>();
 for(const row of rows){
  const title=normalizeNoveaCatalogName(row.title);
  if(!title||oldTitles.has(title)||nameSet.has(title))
   errors.push("Missing, previously known, or duplicate title: "+row.title);
  nameSet.add(title);
  if(!integer(row.blueprintId)||row.blueprintId<1||
     oldIds.has(row.blueprintId)||blueprintSet.has(row.blueprintId))
   errors.push("Duplicate, previously known, or invalid blueprint: "+row.title);
  blueprintSet.add(row.blueprintId);
  if(!integer(row.providerId)||row.providerId<1||
     !integer(row.variantId)||row.variantId<1||
     row.supplierCountry!=="US")
   errors.push("Unverified exact U.S. supplier/variant: "+row.title);
  if(!row.exactPrintArea||!/^[a-z_]+$/.test(row.exactPrintArea.position)||
     !integer(row.exactPrintArea.width)||row.exactPrintArea.width<100||
     !integer(row.exactPrintArea.height)||row.exactPrintArea.height<100)
   errors.push("No verified printable area: "+row.title);
  const c=row.exactManufacturingCostCents,s=row.verifiedBasicUSShippingCents,
    p=row.retailPriceCents,r=row.seasonalReserveCents;
  if(!integer(c)||c<1||!integer(s)||!integer(p)||p<99||
     p%100!==99||!integer(r)){
   errors.push("Missing exact supplier costs or approved .99 retail: "+row.title);
  }else{
   const cardFee=Math.ceil(p*.029)+30;
   if(p-c-s-r-cardFee<NOVEA_288_MIN_NET_CONTRIBUTION_CENTS)
    errors.push("Below $8 projected contribution: "+row.title);
  }
  if(!Array.isArray(row.supplierPhotoUrls)||!row.supplierPhotoUrls.length||
     !row.supplierPhotoUrls.every(u=>/^https:\/\/images\.printify\.com\//.test(u)))
   errors.push("Missing genuine Printify product photography: "+row.title);
  if(!row.activeSellerProductId||!row.approvedByOwner||
     !row.readyToCheckout||!row.readyForManualFulfillment)
   errors.push("Retail/fulfillment approval missing: "+row.title);
  if(row.editorUrl!=="/creative-studio/products/editor?variant="+row.variantId)
   errors.push("Exact-variant customization link missing: "+row.title);
  if(!isCurrentISO(row.supplierVerifiedAt,now))
   errors.push("Supplier verification missing or stale: "+row.title);
 }
 return {ready:errors.length===0&&rows.length===NOVEA_288_BULK_TARGET,
   target:NOVEA_288_BULK_TARGET,
   approved:errors.length===0?rows.length:0,
   remaining:errors.length===0?0:Math.max(0,NOVEA_288_BULK_TARGET-rows.length),
   violations:errors};
}
