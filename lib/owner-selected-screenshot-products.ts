/** Owner screenshot selections from December 8, 2026.
 * All 26 distinct product types visible in the four supplied screenshot groups.
 * These are a reconciliation/checklist, NOT an approved checkout catalog.
 * The earlier 13-product puzzle/sticker/tote expansion was a SEPARATE batch:
 * do not confuse those 13 additions with the complete screenshot selection.
 * A title match does not prove identical supplier blueprint or SKU.
 * Exact Printify provider, variant, US manufacturing, cost, basic shipping,
 * print area, artwork preview and approved retail are required before sale.
 * Some shortlisted gift wrapping has non-US suppliers and stays on hold.
 */
export type OwnerSelectedScreenshotProduct={
  category:"Tote Bags"|"Stickers"|"Magnets"|"Accessories"|
    "Gift Wrap & Packaging"|"Phone Cases & Accessories";
  title:string;brand:string;blueprintId:number|null;
  existingCatalogTitle:string|null;
  status:"not-yet-listed"|"preview-match"|"already-in-catalog"|
    "existing-title-check-blueprint"|"possible-alternative-needs-check"|
    "hold-uk-shipping";
};
export const OWNER_SELECTED_SCREENSHOT_PRODUCTS:ReadonlyArray<OwnerSelectedScreenshotProduct>=
[
  {
    "category": "Tote Bags",
    "title": "Promotional Tote",
    "brand": "Q-Tees Q800",
    "blueprintId": 7397,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Tote Bags",
    "title": "Tote Bag (AOP)",
    "brand": "Generic brand",
    "blueprintId": 1389,
    "existingCatalogTitle": "All-Over-Print Tote Bag",
    "status": "preview-match"
  },
  {
    "category": "Tote Bags",
    "title": "Eco Tote Bag",
    "brand": "Econscious EC8000",
    "blueprintId": 1920,
    "existingCatalogTitle": "Organic Cotton Eco Tote",
    "status": "preview-match"
  },
  {
    "category": "Tote Bags",
    "title": "Large Eco Tote",
    "brand": "Econscious EC8001",
    "blueprintId": 1930,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Tote Bags",
    "title": "Clear Stadium Tote",
    "brand": "Port Authority BG430",
    "blueprintId": 2751,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Tote Bags",
    "title": "Cotton Tote Bag",
    "brand": "AS Colour 1001",
    "blueprintId": 553,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Tote Bags",
    "title": "Adjustable Tote Bag (AOP)",
    "brand": "Generic brand",
    "blueprintId": 1300,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Tote Bags",
    "title": "Cotton Canvas Tote Bag",
    "brand": "Liberty Bags OAD113",
    "blueprintId": null,
    "existingCatalogTitle": "Cotton Canvas Tote Bag",
    "status": "existing-title-check-blueprint"
  },
  {
    "category": "Tote Bags",
    "title": "Canvas Lunch Bag With Strap",
    "brand": "Generic brand",
    "blueprintId": 1148,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Stickers",
    "title": "Square Stickers",
    "brand": "Generic brand",
    "blueprintId": null,
    "existingCatalogTitle": "Square Vinyl Stickers",
    "status": "possible-alternative-needs-check"
  },
  {
    "category": "Stickers",
    "title": "Kiss-Cut Stickers",
    "brand": "Generic brand",
    "blueprintId": null,
    "existingCatalogTitle": "Kiss-Cut Stickers",
    "status": "already-in-catalog"
  },
  {
    "category": "Stickers",
    "title": "Round Stickers, Indoor/Outdoor",
    "brand": "Generic brand",
    "blueprintId": 806,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Stickers",
    "title": "Square Stickers, Indoor/Outdoor",
    "brand": "Generic brand",
    "blueprintId": 818,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Magnets",
    "title": "Car Magnets",
    "brand": "Generic brand",
    "blueprintId": null,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Magnets",
    "title": "Magnets",
    "brand": "Generic brand",
    "blueprintId": null,
    "existingCatalogTitle": "Magnets",
    "status": "already-in-catalog"
  },
  {
    "category": "Accessories",
    "title": "Bottle Opener",
    "brand": "Generic brand",
    "blueprintId": null,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Gift Wrap & Packaging",
    "title": "Gift Wrap Papers",
    "brand": "Generic brand",
    "blueprintId": 1100,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Gift Wrap & Packaging",
    "title": "Gift Wrapping Paper Rolls, 1pc",
    "brand": "Generic brand",
    "blueprintId": null,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Gift Wrap & Packaging",
    "title": "Wrapping Papers",
    "brand": "Generic brand",
    "blueprintId": null,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Gift Wrap & Packaging",
    "title": "Paper Gift Bag",
    "brand": "Generic brand",
    "blueprintId": null,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Gift Wrap & Packaging",
    "title": "Ribbon",
    "brand": "Generic brand",
    "blueprintId": 13770,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Gift Wrap & Packaging",
    "title": "Gift Wrapping Paper Sheets, 1pc",
    "brand": "Generic brand",
    "blueprintId": null,
    "existingCatalogTitle": null,
    "status": "hold-uk-shipping"
  },
  {
    "category": "Phone Cases & Accessories",
    "title": "PU Leather Wallet (MagSafe Compatible)",
    "brand": "Generic brand",
    "blueprintId": 1719,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Phone Cases & Accessories",
    "title": "Mobile Display Stand for Smartphones",
    "brand": "Generic brand",
    "blueprintId": 943,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  },
  {
    "category": "Phone Cases & Accessories",
    "title": "Phone Grip",
    "brand": "Generic brand",
    "blueprintId": null,
    "existingCatalogTitle": "Phone Click-On Grip",
    "status": "possible-alternative-needs-check"
  },
  {
    "category": "Phone Cases & Accessories",
    "title": "ClickIt Phone Stand",
    "brand": "Generic brand",
    "blueprintId": null,
    "existingCatalogTitle": null,
    "status": "not-yet-listed"
  }
];
