/** NOVÉA 288 release — fifteen NEW Printify catalog discoveries dated 2026-12-12.
 * Pure private sourcing metadata, NOT sellable or owner-price-approved.
 * These are distinct supplier blueprint IDs, not sizes/colors. Each requires
 * exact U.S. supplier provider, SKU print compatibility, real Printify shop
 * manufacturing cost, U.S. shipping, shipping-inclusive retail profit >= $8,
 * product/editor and fulfillment checks before ANY public launch.
 * Do not mistake public "from" pricing for private exact costs.
 * This separate research set supplements (doesn't replace) the first 19.
 */
export const NOVEA_288_FURTHER_RESEARCH:ReadonlyArray<{
 title:string;category:string;blueprintId:number;sourceUrl:string;
}> = [
 {"title":"Pet Bed","category":"Pet Accessories","blueprintId":419,"sourceUrl":"https://printify.com/app/products/419/generic-brand/pet-bed"},
 {"title":"Pet Tag","category":"Pet Accessories","blueprintId":566,"sourceUrl":"https://printify.com/app/products/566/generic-brand/pet-tag"},
 {"title":"Dog Foam Trucker Hat","category":"Pet Accessories","blueprintId":5378,"sourceUrl":"https://printify.com/app/products/5378/puplid/dog-foam-trucker-hat"},
 {"title":"Pet Food Mat (12x18)","category":"Pet Accessories","blueprintId":855,"sourceUrl":"https://printify.com/app/products/855/generic-brand/tiktok"},
 {"title":"Pet Tank Top","category":"Pet Accessories","blueprintId":571,"sourceUrl":"https://printify.com/app/products/571/doggie-skins/tiktok"},
 {"title":"Pet Raglan T-shirt","category":"Pet Accessories","blueprintId":10737,"sourceUrl":"https://printify.com/app/products/10737/portman-and-pooch/pet-raglan-t-shirt"},
 {"title":"Leather Pet Collar (Engraving)","category":"Pet Accessories","blueprintId":10700,"sourceUrl":"https://printify.com/app/products/10700/generic-brand/leather-pet-collar-engraving"},
 {"title":"Pet Bowl","category":"Pet Accessories","blueprintId":570,"sourceUrl":"https://printify.com/app/products/570/generic-brand/tiktok"},
 {"title":"Car Flag","category":"Car Accessories","blueprintId":10673,"sourceUrl":"https://printify.com/app/products/10673/generic-brand/car-flag"},
 {"title":"Bento Lunch Box","category":"Kitchen & Dining","blueprintId":695,"sourceUrl":"https://printify.com/app/products/695/generic-brand/bento-lunch-box"},
 {"title":"Acrylic Serving Tray","category":"Kitchen & Dining","blueprintId":780,"sourceUrl":"https://printify.com/app/products/780/generic-brand/acrylic-serving-tray"},
 {"title":"Beach Towel","category":"Home Decor","blueprintId":352,"sourceUrl":"https://printify.com/app/products/352/generic-brand/beach-towel"},
 {"title":"Glass Cutting Board","category":"Kitchen & Dining","blueprintId":938,"sourceUrl":"https://printify.com/app/products/938/generic-brand/glass-cutting-board"},
 {"title":"Can Cooler","category":"Accessories","blueprintId":951,"sourceUrl":"https://printify.com/app/products/951/generic-brand/tiktok"},
 {"title":"Stainless Steel Water Bottle","category":"Drinkware","blueprintId":892,"sourceUrl":"https://printify.com/app/products/892/generic-brand/stainless-steel-water-bottle"},
];
if(new Set(NOVEA_288_FURTHER_RESEARCH.map(p=>p.blueprintId)).size!==
   NOVEA_288_FURTHER_RESEARCH.length)
 throw new Error("Duplicate research blueprints");
