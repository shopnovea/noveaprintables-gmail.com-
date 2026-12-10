/** Client-safe public identity of the ONE owner-priced Sport-Tek
 * Youth Competitor Tee replacement (Black / Small). This is not a
 * sale authorization; only server-side fixed supplier and active seller
 * checks may enable checkout.
 */
export const YOUTH_COMPETITOR_CATALOG={
 title:"Youth Competitor Tee",
 category:"Baby & Kids",
 brand:"Sport-Tek YST350",
 blueprintId:1142,
 providerId:217,
 variantId:87747,
 option:"Black / S",
 width:2228,
 height:2733,
 position:"front",
 sourceImage:"https://images.printify.com/api/catalog/66d57cff052e7482020cd1c2?s=520",
} as const;
export const YOUTH_COMPETITOR_EDITOR_OPTION={
 id:String(YOUTH_COMPETITOR_CATALOG.variantId),
 name:YOUTH_COMPETITOR_CATALOG.title,
 option:YOUTH_COMPETITOR_CATALOG.option,
 width:YOUTH_COMPETITOR_CATALOG.width,
 height:YOUTH_COMPETITOR_CATALOG.height,
 position:YOUTH_COMPETITOR_CATALOG.position,
 referenceImage:YOUTH_COMPETITOR_CATALOG.sourceImage,
};
