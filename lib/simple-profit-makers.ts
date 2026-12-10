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
  }
] as const;
