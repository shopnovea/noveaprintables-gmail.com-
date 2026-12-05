import "server-only";
// Historic owner-provided Printify screenshot prices, USD cents, recorded
// during December 2026 catalog review. NOT verified against current Printify
// billing and NOT authorization for payment or fulfillment. One-off single
// item, non-Premium (standard Printify) supplier unit prices only.
// Estimates must never be substituted for actual Printify-verified costs.
export const HISTORIC_SUPPLIER_COSTS: ReadonlyArray<{
  product: string; variantId: number; costCents: number; provenance: "owner-reported";
}> = [
  {
    "product": "Soapstone Car Coaster",
    "variantId": 105476,
    "costCents": 481,
    "provenance": "owner-reported"
  },
  {
    "product": "Soapstone Car Coaster",
    "variantId": 105477,
    "costCents": 936,
    "provenance": "owner-reported"
  },
  {
    "product": "Magnets",
    "variantId": 62034,
    "costCents": 287,
    "provenance": "owner-reported"
  },
  {
    "product": "Magnets",
    "variantId": 62035,
    "costCents": 328,
    "provenance": "owner-reported"
  },
  {
    "product": "Magnets",
    "variantId": 62036,
    "costCents": 493,
    "provenance": "owner-reported"
  },
  {
    "product": "Puzzle (110, 252, 520, 1014-piece)",
    "variantId": 87917,
    "costCents": 2847,
    "provenance": "owner-reported"
  },
  {
    "product": "Puzzle (110, 252, 520, 1014-piece)",
    "variantId": 87919,
    "costCents": 839,
    "provenance": "owner-reported"
  },
  {
    "product": "Puzzle (110, 252, 520, 1014-piece)",
    "variantId": 87920,
    "costCents": 1256,
    "provenance": "owner-reported"
  },
  {
    "product": "Puzzle (110, 252, 520, 1014-piece)",
    "variantId": 87921,
    "costCents": 1673,
    "provenance": "owner-reported"
  },
  {
    "product": "Puzzle (110, 252, 520, 1014-piece)",
    "variantId": 87922,
    "costCents": 2847,
    "provenance": "owner-reported"
  },
  {
    "product": "Puzzle (110, 252, 520, 1014-piece)",
    "variantId": 87923,
    "costCents": 839,
    "provenance": "owner-reported"
  },
  {
    "product": "Puzzle (110, 252, 520, 1014-piece)",
    "variantId": 87924,
    "costCents": 1256,
    "provenance": "owner-reported"
  },
  {
    "product": "Puzzle (110, 252, 520, 1014-piece)",
    "variantId": 87925,
    "costCents": 1673,
    "provenance": "owner-reported"
  }
];
