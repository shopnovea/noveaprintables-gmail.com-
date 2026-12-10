/** NOVÉA owner-selected simple Printify products (December 10, 2026).
 * Exact catalog provider, SKU, one print area and US shipping were checked
 * by /api/profit-maker-supplier-audit. The supplier manufacturing COST is NOT
 * verified. These are product previews / free-to-design options ONLY.
 * Never use this module as a Stripe or Printify production allowlist.
 */
export const SIMPLE_PROFIT_MAKERS=[
  {
    title:"Hardcover Journal",
    printifyCatalogTitle:"Hardcover Journal Matte (Lined)",
    category:"Journals & Notebooks",
    blueprintId:485,providerId:28,variantId:65223,
    option:"One size · Matte cover · Lined pages",
    printPosition:"front",printWidth:4065,printHeight:2850,
    shippingMethod:"economy",basicUSShippingCents:549,
    description:"A personalized matte hardcover journal with lined pages. Add a photograph, artwork or name to the cover."
  },
  {
    title:"Spiral Notebook",
    printifyCatalogTitle:"Spiral Notebook - Ruled Line",
    category:"Journals & Notebooks",
    blueprintId:74,providerId:1,variantId:34240,
    option:"One size · Ruled pages",
    printPosition:"front",printWidth:1810,printHeight:2534,
    shippingMethod:"economy",basicUSShippingCents:549,
    description:"A practical ruled spiral notebook with a personalized front cover for photographs, drawings or text."
  },
  {
    title:"Gloss Poster",
    printifyCatalogTitle:"Gloss Posters",
    category:"Wall Art & Posters",
    blueprintId:1267,providerId:215,variantId:95727,
    option:"16.5 × 11.7 in · Horizontal · Glossy",
    printPosition:"front",printWidth:4200,printHeight:2970,
    shippingMethod:"standard",basicUSShippingCents:549,
    description:"A glossy personalized poster for artwork, photos and digital designs. Starting with one horizontal size."
  },
  {
    title:"Frosted Pint Glass",
    printifyCatalogTitle:"Frosted Pint Glass, 16oz",
    category:"Drinkware",
    blueprintId:1166,providerId:28,variantId:88503,
    option:"16 oz · Frosted",
    printPosition:"front",printWidth:900,printHeight:900,
    shippingMethod:"economy",basicUSShippingCents:939,
    description:"Personalize a frosted 16 oz pint glass with a photograph, pattern or special design."
  },
  {
    title:"Garden & House Banner",
    printifyCatalogTitle:"Garden & House Banner",
    category:"Home Decor",
    blueprintId:976,providerId:92,variantId:78841,
    option:"Garden · 12 × 18 in",
    printPosition:"front",printWidth:3900,printHeight:5700,
    shippingMethod:"standard",basicUSShippingCents:639,
    description:"Personalized outdoor banners for your garden or house. Choose the smaller garden size or the larger house size.",
    moreOptions:[
      {variantId:78842,option:"House · 24.5 × 32 in",printWidth:7800,printHeight:10012}
    ]
  },
  {
    title:"Scented Soy Candle",
    printifyCatalogTitle:"Scented Soy Candle, 9oz",
    category:"Home Decor",
    blueprintId:1048,providerId:219,variantId:80301,
    option:"9 oz · Clean Cotton",
    printPosition:"front",printWidth:900,printHeight:600,
    shippingMethod:"standard",basicUSShippingCents:829,
    description:"A 9 oz scented soy candle with an editable label. Additional candle styles and scents require your selection and supplier checks."
  }
] as const;

/** Artwork editor variants. Source-only; no retail price or checkout approval. */
export const SIMPLE_PROFIT_MAKER_EDITOR_OPTIONS=SIMPLE_PROFIT_MAKERS.flatMap(item=>[
  {id:String(item.variantId),name:item.title,option:item.option,
   width:item.printWidth,height:item.printHeight,position:item.printPosition,
   referenceImage:""},
  ...("moreOptions" in item?item.moreOptions.map(v=>({
    id:String(v.variantId),name:item.title,option:v.option,
    width:v.printWidth,height:v.printHeight,position:item.printPosition,
    referenceImage:""
  })):[])
]);
