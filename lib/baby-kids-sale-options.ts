/** These ELEVEN style/SKU combinations passed NOVÉA's fixed-US supplier
 * full-product cost, shipping and one-sided print-area review (Dec 9 2026).
 * Customer price: owner's EXISTING PLANNING retail, shipping included.
 *
 * This file is an explicit FIXED variant release allowlist. Other colors/sizes
 * are still browsable from Printify but cannot accept payment until separately
 * wired and approved. Cost ceilings protect the $5 contribution minimum.
 * Real dimensions, printing method and supplier cost must pass fresh runtime
 * Printify checks before checkout. Never trust prices from this file alone.
 */
export const BABY_KIDS_SALE_OPTIONS = [
  {
    "style": 0,
    "index": 0,
    "title": "Youth Ultra Cotton Tee",
    "blueprintId": 417,
    "providerId": 29,
    "variantId": 61430,
    "option": "Black / S",
    "productionCostCeilingCents": 1031,
    "shippingCents": 449,
    "retailCents": 2299
  },
  {
    "style": 1,
    "index": 2,
    "title": "Youth Tie-Dye Tee",
    "blueprintId": 2388,
    "providerId": 217,
    "variantId": 137373,
    "option": "XS / Black",
    "productionCostCeilingCents": 2028,
    "shippingCents": 449,
    "retailCents": 3399
  },
  {
    "style": 2,
    "index": 3,
    "title": "Heavyweight Color Blast Youth T-Shirt",
    "blueprintId": 2743,
    "providerId": 29,
    "variantId": 149268,
    "option": "S / Smoke",
    "productionCostCeilingCents": 1834,
    "shippingCents": 449,
    "retailCents": 3199
  },
  {
    "style": 3,
    "index": 4,
    "title": "Youth Light Cotton Tee",
    "blueprintId": 2965,
    "providerId": 74,
    "variantId": 164633,
    "option": "XS / Black",
    "productionCostCeilingCents": 1199,
    "shippingCents": 569,
    "retailCents": 2599
  },
  {
    "style": 4,
    "index": 7,
    "title": "Youth Long Sleeve Competitor Tee",
    "blueprintId": 1141,
    "providerId": 217,
    "variantId": 87628,
    "option": "Atomic Blue / S",
    "productionCostCeilingCents": 1818,
    "shippingCents": 449,
    "retailCents": 3099
  },
  {
    "style": 5,
    "index": 8,
    "title": "Toddler Pullover Fleece Hoodie",
    "blueprintId": 603,
    "providerId": 39,
    "variantId": 71720,
    "option": "Black / 2T",
    "productionCostCeilingCents": 2381,
    "shippingCents": 449,
    "retailCents": 3699
  },
  {
    "style": 6,
    "index": 9,
    "title": "Toddler T-Shirt",
    "blueprintId": 617,
    "providerId": 39,
    "variantId": 72090,
    "option": "Graphite Heather / 5T",
    "productionCostCeilingCents": 820,
    "shippingCents": 449,
    "retailCents": 2099
  },
  {
    "style": 7,
    "index": 10,
    "title": "Infant Baby Rib Bodysuit",
    "blueprintId": 561,
    "providerId": 39,
    "variantId": 70800,
    "option": "Black / NB (0-3M)",
    "productionCostCeilingCents": 1361,
    "shippingCents": 449,
    "retailCents": 2699
  },
  {
    "style": 8,
    "index": 11,
    "title": "Toddler Long Sleeve Tee",
    "blueprintId": 586,
    "providerId": 39,
    "variantId": 71425,
    "option": "Black / 2T",
    "productionCostCeilingCents": 1837,
    "shippingCents": 449,
    "retailCents": 3199
  },
  {
    "style": 9,
    "index": 12,
    "title": "Toddler Sweatshirt",
    "blueprintId": 1644,
    "providerId": 217,
    "variantId": 113755,
    "option": "2T / Black",
    "productionCostCeilingCents": 1989,
    "shippingCents": 449,
    "retailCents": 3299
  },
  {
    "style": 10,
    "index": 14,
    "title": "Infant Jersey One Piece",
    "blueprintId": 1634,
    "providerId": 39,
    "variantId": 113027,
    "option": "Athletic Heather / 3-6M",
    "productionCostCeilingCents": 1509,
    "shippingCents": 449,
    "retailCents": 2799
  }
] as const;
export type BabyKidsSaleOption=(typeof BABY_KIDS_SALE_OPTIONS)[number];
export const BABY_KIDS_SALE_TITLES=BABY_KIDS_SALE_OPTIONS.map(x=>x.title);
export function babyKidsSaleOption(id:number):BabyKidsSaleOption|null {
 return BABY_KIDS_SALE_OPTIONS.find(x=>x.variantId===id)??null;
}
