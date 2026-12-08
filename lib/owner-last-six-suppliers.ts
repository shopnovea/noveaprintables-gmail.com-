/** Fixed provider / exact SKU candidates discovered from the live Printify
 * public catalog. No supplier cost has been approved. Never activate checkout
 * merely because a candidate is listed here.
 * The source's country=US is a provider address, not factory certification.
 */
export const OWNER_LAST_SIX_SUPPLIERS=[
  {
    "title": "Paper Gift Bag",
    "blueprintId": 2729,
    "providerId": 228,
    "variantIds": [
      148763,
      148764
    ],
    "shippingMethod": "standard",
    "maxShippingCents": 599,
    "category": "Gift Wrap & Packaging"
  },
  {
    "title": "Ribbon",
    "blueprintId": 13770,
    "providerId": 228,
    "variantIds": [
      476040,
      476041
    ],
    "shippingMethod": "standard",
    "maxShippingCents": 559,
    "category": "Gift Wrap & Packaging"
  },
  {
    "title": "PU Leather Wallet (MagSafe Compatible)",
    "blueprintId": 1719,
    "providerId": 23,
    "variantIds": [
      118228,
      118229
    ],
    "shippingMethod": "standard",
    "maxShippingCents": 569,
    "category": "Phone Cases & Accessories"
  },
  {
    "title": "Mobile Display Stand for Smartphones",
    "blueprintId": 943,
    "providerId": 92,
    "variantIds": [
      78012
    ],
    "shippingMethod": "standard",
    "maxShippingCents": 569,
    "category": "Phone Cases & Accessories"
  },
  {
    "title": "Phone Grip",
    "blueprintId": 10672,
    "providerId": 80,
    "variantIds": [
      397009
    ],
    "shippingMethod": "standard",
    "maxShippingCents": 719,
    "category": "Phone Cases & Accessories"
  },
  {
    "title": "ClickIt Phone Stand",
    "blueprintId": 1606,
    "providerId": 23,
    "variantIds": [
      112188,
      112189
    ],
    "shippingMethod": "standard",
    "maxShippingCents": 569,
    "category": "Phone Cases & Accessories"
  }
] as const;
