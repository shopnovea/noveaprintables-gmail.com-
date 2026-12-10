/** Client-visible identity of the existing distinct owner-approved Sport-Tek
 * front-only Black / Small long-sleeve DRAFT. Seller availability and
 * pricing are authorized only by server-only sale and supplier checks.
 */
export const LONG_SLEEVE_REPLACEMENT_CATALOG={
 title:"Youth Long Sleeve Competitor Tee (Sport-Tek Front Print)",
 category:"Baby & Kids",
 brand:"Sport-Tek YST350LS",
 blueprintId:1141,
 providerId:217,
 variantId:87633,
 option:"Black / S",
 width:2228,
 height:2733,
 position:"front",
 sourceImage:"https://images.printify.com/api/catalog/66d57d761ac94dc4be090132?s=520",
} as const;
export const LONG_SLEEVE_REPLACEMENT_EDITOR_OPTION={
 id:String(LONG_SLEEVE_REPLACEMENT_CATALOG.variantId),
 name:LONG_SLEEVE_REPLACEMENT_CATALOG.title,
 option:LONG_SLEEVE_REPLACEMENT_CATALOG.option,
 width:LONG_SLEEVE_REPLACEMENT_CATALOG.width,
 height:LONG_SLEEVE_REPLACEMENT_CATALOG.height,
 position:LONG_SLEEVE_REPLACEMENT_CATALOG.position,
 referenceImage:LONG_SLEEVE_REPLACEMENT_CATALOG.sourceImage
};