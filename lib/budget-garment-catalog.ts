/** Client-visible identities only. Prices are proposals until owner
 * explicitly approves and the server's fixed-supplier SKU+active seller
 * check passes. No dynamically supplied variant is authorized by this file.
 * Official blank Printify supplier views are fetched by exact SKU.
 */
export const BUDGET_GARMENT_CATALOG=[
 {title:"Kids Heavy Cotton™ Tee",category:"Baby & Kids",
  brand:"Gildan 5000B",option:"S / Black",
  blueprintId:157,variantId:38526,width:2228,height:2733,position:"front",
  retailCents:2499},
 {title:"Youth Easy Cotton Tee",category:"Baby & Kids",
  brand:"Port & Company PC43Y",option:"S / Jet Black",
  blueprintId:3125,variantId:179114,width:3000,height:3600,position:"front_dtg",
  retailCents:2399},
 {title:"Unisex CVC Three-Quarter Sleeve Tee",category:"Clothing",
  brand:"American Apparel 2003CVC",option:"S / White/ Heather Cardinal",
  blueprintId:5949,variantId:261570,width:3528,height:4536,position:"front_dtg",
  retailCents:3099},
 {title:"Unisex Tri-Blend 3\\4 Raglan Tee",category:"Clothing",
  brand:"Next Level 6051",option:"Premium Heather / Vintage Black / S",
  blueprintId:147,variantId:38037,width:3319,height:3761,position:"front",
  retailCents:3499}
] as const;

export const BUDGET_GARMENT_EDITOR_OPTIONS=BUDGET_GARMENT_CATALOG.map(r=>({
 id:String(r.variantId),name:r.title,option:r.option,
 width:r.width,height:r.height,position:r.position,
 referenceImage:""
}));
