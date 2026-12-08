import "server-only";
/** Actual Printify hidden DO NOT PRINT template costs from owner report.
 * USD cents. Changes to production cost or U.S. rates fail closed.
 */
export const FINAL_SIX_COSTS=[
  {
    "variantId": 148763,
    "productionCostCents": 538,
    "shippingCents": 599
  },
  {
    "variantId": 148764,
    "productionCostCents": 538,
    "shippingCents": 599
  },
  {
    "variantId": 476040,
    "productionCostCents": 864,
    "shippingCents": 559
  },
  {
    "variantId": 476041,
    "productionCostCents": 864,
    "shippingCents": 559
  },
  {
    "variantId": 118228,
    "productionCostCents": 1888,
    "shippingCents": 569
  },
  {
    "variantId": 118229,
    "productionCostCents": 1888,
    "shippingCents": 569
  },
  {
    "variantId": 78012,
    "productionCostCents": 819,
    "shippingCents": 569
  },
  {
    "variantId": 397009,
    "productionCostCents": 1645,
    "shippingCents": 719
  },
  {
    "variantId": 112188,
    "productionCostCents": 1437,
    "shippingCents": 569
  },
  {
    "variantId": 112189,
    "productionCostCents": 1437,
    "shippingCents": 569
  }
] as const;
