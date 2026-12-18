/** Products the owner chose to hide from the shop (2026-12-15): calendars and
 * photo books need a different picture on every page, and the others have no
 * supplier that ships them to the U.S. Hidden = not shown, not in feeds, not
 * orderable. Nothing is deleted; remove an ID here to show it again. */
export const HIDDEN_PRODUCT_IDS:ReadonlySet<number>=new Set([
  2737, // Hardcover Photo Book
  2733, // Softcover Photo Book
  1253, // Calendar (2027)
  952,  // Desk Calendar (Blank)
  1353, // Desktop Calendar (2027 grid)
  1170, // Desktop Calendar (Blank)
  1352, // Simplex Desk Calendar (2027 grid)
  1239, // Simplex Desk Calendar (Blank)
  965,  // Standard Wall Calendar (2027)
  11385,// 2-Piece Candle Set
  1522, // AirPod Max Cases (AOP)
  1666, // AirPods Max Shell Case
  1011, // Baby Short Sleeve Bodysuit
  1140, // Framed Posters, Black
  1130, // Framed Posters, Matte
  494,  // Giclée Art Print
  1303, // Acrylic Sign with Wooden Stand
  1033, // Photopaper Posters
  31,   // Infant Long Sleeve Bodysuit — supplier no longer offers it (owner, 12/15)
  1183, // Wall Calendars (2027) — needs a picture per month (owner, 12/15)
  4118, // Competitor United Crew — two-tone colors; no real photo per color (owner, 12/15)
  3213, // 1/4-Zip Sweater — prints on back until its template gets the left chest (owner, 12/18)
]);
export const isHiddenProduct=(blueprintId:number|null|undefined)=>
  typeof blueprintId==="number"&&HIDDEN_PRODUCT_IDS.has(blueprintId);

/** Calendars, photo books, coloring books and board books need a different
 * picture on every page; our editor designs one print area, so a customer
 * would get blank pages. Every one of them (including newer supplier
 * records) stays hidden until a page-by-page editor exists (owner, 12/16).
 * Journals "with Inside Prints" too: their printed inside pages would come
 * out plain (owner, 12/18). Plain journals and notebooks stay: only the cover
 * is designed. */
export const isHiddenTitle=(title:string|null|undefined)=>
  typeof title==="string"&&/\b(?:calendars?|photo ?books?|coloring ?books?|board ?books?|inside prints?)\b/i.test(title);
