/** NOVÉA owner-selected simple Printify products (December 10, 2026).
 * Catalog provider, exact SKU, print area and basic U.S. shipping audited.
 * Hardcover Journal, Spiral Notebook and Gloss Poster additionally have
 * exact private shop costs and owner-approved retail in paper-goods-sale.ts.
 * All other simple styles remain preview/design-only pending cost approval.
 * This source metadata is never a Stripe or Printify production allowlist;
 * checkout rechecks the dedicated server-side approved SKU and supplier.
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
    category:"Candles",
    blueprintId:1048,providerId:219,variantId:80301,
    option:"9 oz · Clean Cotton",
    printPosition:"front",printWidth:900,printHeight:600,
    shippingMethod:"standard",basicUSShippingCents:829,
    description:"A 9 oz scented soy candle with an editable front label, assembled in the USA from globally sourced components."
  },
  {
    title:"Amber Jar Candle",
    printifyCatalogTitle:"Scented Soy Candle (Multi-Size, Amber Jar)",
    category:"Candles",
    blueprintId:1468,providerId:219,variantId:105841,
    option:"4 oz · Amber · Peppered Passionfruit",
    printPosition:"front",printWidth:612,printHeight:531,
    shippingMethod:"standard",basicUSShippingCents:619,
    description:"Amber glass soy candle with a personalized print on the front label."
  },
  {
    title:"Black Lid Soy Candle",
    printifyCatalogTitle:"Scented Soy Candles with Black Lid, (4 and 9oz)",
    category:"Candles",
    blueprintId:1943,providerId:91,variantId:120593,
    option:"4 oz · Amber Jar · Black Lid · Vanilla Bean",
    printPosition:"front",printWidth:675,printHeight:450,
    shippingMethod:"standard",basicUSShippingCents:679,
    description:"A small amber jar candle with black lid and personalized label."
  },
  {
    title:"Coconut Apricot Candle",
    printifyCatalogTitle:"Scented Candles, Coconut Apricot Wax (4oz, 9oz)",
    category:"Candles",
    blueprintId:1488,providerId:70,variantId:107587,
    option:"4 oz · Clear Jar · Beachwood",
    printPosition:"front",printWidth:624,printHeight:546,
    shippingMethod:"standard",basicUSShippingCents:619,
    description:"Coconut-apricot wax candle with a customizable front label."
  },
  {
    title:"White Lid Soy Candle",
    printifyCatalogTitle:"Scented Soy Candles with White Lid, 9oz",
    category:"Candles",
    blueprintId:755,providerId:91,variantId:74407,
    option:"9 oz · White Lid · Comfort Spice",
    printPosition:"front",printWidth:900,printHeight:600,
    shippingMethod:"standard",basicUSShippingCents:829,
    description:"A glass soy candle with white lid and personalized front label."
  },
  {
    title:"Frosted Glass Candle",
    printifyCatalogTitle:"Frosted Glass Candle, 11oz",
    category:"Candles",
    blueprintId:1657,providerId:70,variantId:114648,
    option:"11 oz · Frosted · Vanilla",
    printPosition:"front",printWidth:1050,printHeight:748,
    shippingMethod:"standard",basicUSShippingCents:939,
    description:"A frosted glass candle with a customizable printed label."
  },
  {
    title:"Large Soy Candle",
    printifyCatalogTitle:"Scented Soy Candles, 13.75oz",
    category:"Candles",
    blueprintId:805,providerId:91,variantId:76262,
    option:"13.75 oz · Comfort Spice",
    printPosition:"front",printWidth:900,printHeight:1125,
    shippingMethod:"standard",basicUSShippingCents:1039,
    description:"A larger personalized soy candle with a tall printed front label."
  },
  {
    title:"Tin Candle",
    printifyCatalogTitle:"Tin Candles",
    category:"Candles",
    blueprintId:1379,providerId:70,variantId:103124,
    option:"4 oz · Black Tin · Evergreen",
    printPosition:"front",printWidth:1425,printHeight:375,
    shippingMethod:"standard",basicUSShippingCents:549,
    description:"A compact tin candle with a customizable horizontal front print."
  },
  {
    title:"Glass Jar Candle",
    printifyCatalogTitle:"Glass Candle, 11oz",
    category:"Candles",
    blueprintId:1695,providerId:219,variantId:119914,
    option:"11 oz · Clear Glass · Cinnamon Vanilla",
    printPosition:"front",printWidth:825,printHeight:675,
    shippingMethod:"standard",basicUSShippingCents:989,
    description:"An 11 oz clear glass candle with a customizable printed front label."
  },
  {
    title:"Soy Wax Jar Candle",
    printifyCatalogTitle:"Soy Wax Candle in Jar, 9oz",
    category:"Candles",
    blueprintId:2665,providerId:80,variantId:147774,
    option:"9 oz · Clear Jar · White Sage Lavender",
    printPosition:"front",printWidth:913,printHeight:613,
    shippingMethod:"standard",basicUSShippingCents:829,
    description:"A personalized soy wax candle in a clear jar with a printed front label."
  },
  {
    title:"Full-Glass Scented Candle",
    printifyCatalogTitle:"Scented Candle - Full Glass, 11oz",
    category:"Candles",
    blueprintId:727,providerId:75,variantId:73689,
    option:"11 oz · Ocean Mist and Moss",
    printPosition:"front",printWidth:2972,printHeight:675,
    shippingMethod:"economy",basicUSShippingCents:869,
    description:"An 11 oz scented glass candle with a wide customizable printed front design."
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
