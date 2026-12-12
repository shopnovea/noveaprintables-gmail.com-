/** Archived NOVÉA 2026-12-12 owner Management supplier cost audit.
 * 63 preliminary PRICE_PROPOSAL_READY quotes were recorded, of which 52
 * product titles still match the exact public 288-style catalog today.
 * Only one-exact-SKU quotes can be displayed as a SINGLE amount on a tile.
 *
 * These are owner review quotes, NOT checkout-approved retail prices.
 * Do not send these into the registered SKU allowlist or Stripe checkout.
 * Original quotes were modeled with ≥ $8 contribution, 2.9%+30c card fees,
 * and a $1 seasonal reserve. A $3 reduction preserves at least $5 in the
 * same model (processing fees also become slightly lower).
 * Historical quotes remain unchanged for audit; preliminary display prices
 * use the lower $5 contribution goal. Checkout is still disabled.
 * No new supplier lookups or orders are performed by this read-only data.
 */
export type ArchivedPublicQuote={
 blueprintId:number;title:string;retailCents:number;quotedSkuCount:number
};
export const NOVEA_ARCHIVED_PRICE_QUOTES:ReadonlyArray<ArchivedPublicQuote>=
[
  {
    "blueprintId": 254,
    "title": "Bath Mat",
    "retailCents": 4899,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 229,
    "title": "Spun Polyester Square Pillowcase",
    "retailCents": 2699,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 238,
    "title": "Sherpa Fleece Blanket",
    "retailCents": 5599,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 1626,
    "title": "Woven Blanket",
    "retailCents": 5099,
    "quotedSkuCount": 2
  },
  {
    "blueprintId": 414,
    "title": "Drawstring Bag",
    "retailCents": 4899,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 2737,
    "title": "Hardcover Photo Book",
    "retailCents": 2799,
    "quotedSkuCount": 2
  },
  {
    "blueprintId": 241,
    "title": "Indoor Wall Tapestry",
    "retailCents": 3299,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 1672,
    "title": "Clip-on Pet Bandana",
    "retailCents": 2499,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 1677,
    "title": "Clip-on Pet Collar",
    "retailCents": 2899,
    "quotedSkuCount": 2
  },
  {
    "blueprintId": 2791,
    "title": "Retractable Pet Leash",
    "retailCents": 3599,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 1169,
    "title": "Microfiber Tea Towel",
    "retailCents": 2599,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 677,
    "title": "Tea Towel",
    "retailCents": 3399,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 429,
    "title": "Laptop Sleeve",
    "retailCents": 3399,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 1505,
    "title": "AirPod Cases",
    "retailCents": 2999,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 619,
    "title": "AirPods and AirPods Pro Case Cover",
    "retailCents": 2499,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 235,
    "title": "Shower Curtains",
    "retailCents": 6199,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 780,
    "title": "Acrylic Serving Tray",
    "retailCents": 11399,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 7387,
    "title": "11L Tri-Color Tote",
    "retailCents": 2999,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 4118,
    "title": "Competitor United Crew",
    "retailCents": 3399,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 765,
    "title": "Bookmark",
    "retailCents": 2299,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 1098,
    "title": "Acrylic Wall Art Panels",
    "retailCents": 4399,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 5563,
    "title": "Plush Poncho",
    "retailCents": 8999,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 2040,
    "title": "Ares Water Bottle, 22oz (Engraving)",
    "retailCents": 3899,
    "quotedSkuCount": 2
  },
  {
    "blueprintId": 576,
    "title": "Baby Beanie (AOP)",
    "retailCents": 3299,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 1283,
    "title": "Men’s Sports Shorts (AOP)",
    "retailCents": 4599,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 10670,
    "title": "4-Piece Blush & Bloom Gift Set (Candle, Blanket, Crochet Bouquet, Bow Clip)",
    "retailCents": 5799,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 7400,
    "title": "12L Economical Tote",
    "retailCents": 2799,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 3403,
    "title": "Competitor United Polo",
    "retailCents": 3999,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 1253,
    "title": "Calendar (2027)",
    "retailCents": 2999,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 5651,
    "title": "Colored Frame Posters",
    "retailCents": 4999,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 596,
    "title": "Puzzle (96, 252, 500, 1000-Piece)",
    "retailCents": 6399,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 583,
    "title": "11oz Accent Mug",
    "retailCents": 2699,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 699,
    "title": "Baby Changing Pad Cover",
    "retailCents": 5199,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 4102,
    "title": "1/2-Zip Wind Shirt",
    "retailCents": 5799,
    "quotedSkuCount": 2
  },
  {
    "blueprintId": 2048,
    "title": "Unisex Sponge Fleece Sweatshort",
    "retailCents": 5299,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 1305,
    "title": "Acrylic Wall Clock",
    "retailCents": 5299,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 919,
    "title": "Apron, 5-Color Straps (AOP)",
    "retailCents": 4199,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 5116,
    "title": "18-Can Backpack Cooler",
    "retailCents": 6199,
    "quotedSkuCount": 2
  },
  {
    "blueprintId": 4346,
    "title": "Collective Tech Outer Shell Jacket",
    "retailCents": 13499,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 804,
    "title": "Fine Art Posters",
    "retailCents": 2699,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 1363,
    "title": "Acrylic Ornaments",
    "retailCents": 2799,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 2763,
    "title": "Baby Fitted Crib Sheet",
    "retailCents": 5399,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 3213,
    "title": "1/4-Zip Sweater",
    "retailCents": 7499,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 5616,
    "title": "5-Panel Relaxed Gramps",
    "retailCents": 3599,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 1718,
    "title": "All-Over Print Flag",
    "retailCents": 3999,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 1995,
    "title": "Bamboo Serving Tray (Engraving)",
    "retailCents": 7299,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 7386,
    "title": "20L Small Deluxe Tote",
    "retailCents": 3899,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 4348,
    "title": "Collective Tech Soft Shell Jacket",
    "retailCents": 8399,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 1353,
    "title": "Desktop Calendar (2027 grid)",
    "retailCents": 2399,
    "quotedSkuCount": 1
  },
  {
    "blueprintId": 635,
    "title": "Accent Coffee Mug (11, 15oz)",
    "retailCents": 2399,
    "quotedSkuCount": 3
  },
  {
    "blueprintId": 1529,
    "title": "Custom Shape Magnets",
    "retailCents": 2099,
    "quotedSkuCount": 6
  },
  {
    "blueprintId": 851,
    "title": "Die-Cut Magnets",
    "retailCents": 1999,
    "quotedSkuCount": 5
  }
];
export const NOV_FIVE_DOLLAR_PRICE_QUOTES:ReadonlyArray<ArchivedPublicQuote>=
 NOVEA_ARCHIVED_PRICE_QUOTES.map(q=>({...q,retailCents:q.retailCents-300}));
export const NOV_SINGLE_SKU_PRICE_QUOTES:Readonly<Record<number,number>>=
 Object.fromEntries(NOV_FIVE_DOLLAR_PRICE_QUOTES
   .filter(q=>q.quotedSkuCount===1)
   .map(q=>[q.blueprintId,q.retailCents]));
