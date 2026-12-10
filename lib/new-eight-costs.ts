import "server-only";
/** Exact Printify hidden unpublished template cost observations, USD cents.
 * Checkout must revalidate supplier and prices on each order.
 * DO NOT PRINT template stubs do not constitute customer orders.
 */
export const NEW_EIGHT_COSTS=[
  {
    "title": "Sublimation Socks",
    "blueprintId": 376,
    "providerId": 1,
    "variantId": 45132,
    "productionCostCents": 739,
    "shippingCents": 459,
    "retailCents": 1899,
    "shippingMethod": "economy",
    "category": "Accessories"
  },
  {
    "title": "Classic Dad Cap",
    "blueprintId": 1447,
    "providerId": 410,
    "variantId": 105372,
    "productionCostCents": 1612,
    "shippingCents": 469,
    "retailCents": 2799,
    "shippingMethod": "economy",
    "category": "Accessories"
  },
  {
    "title": "Accessory Pouch w T-bottom",
    "blueprintId": 357,
    "providerId": 10,
    "variantId": 44526,
    "productionCostCents": 1021,
    "shippingCents": 499,
    "retailCents": 2199,
    "shippingMethod": "economy",
    "category": "Accessories"
  },
  {
    "title": "Custom Pin Buttons",
    "blueprintId": 430,
    "providerId": 1,
    "variantId": 62070,
    "productionCostCents": 228,
    "shippingCents": 449,
    "retailCents": 1299,
    "shippingMethod": "economy",
    "category": "Accessories"
  },
  {
    "title": "Cushioned Crew Socks",
    "blueprintId": 574,
    "providerId": 64,
    "variantId": 71924,
    "productionCostCents": 1140,
    "shippingCents": 499,
    "retailCents": 2299,
    "shippingMethod": "standard",
    "category": "Accessories"
  },
  {
    "title": "Poker Playing Cards",
    "blueprintId": 675,
    "providerId": 59,
    "variantId": 72763,
    "productionCostCents": 1396,
    "shippingCents": 709,
    "retailCents": 2799,
    "shippingMethod": "standard",
    "category": "Accessories"
  },
  {
    "title": "Apron (AOP)",
    "blueprintId": 418,
    "providerId": 10,
    "variantId": 61434,
    "productionCostCents": 2254,
    "shippingCents": 619,
    "retailCents": 3599,
    "shippingMethod": "standard",
    "category": "Accessories"
  },
  {
    "title": "Tablet Folio Case",
    "blueprintId": 1598,
    "providerId": 23,
    "variantId": 111492,
    "productionCostCents": 3627,
    "shippingCents": 619,
    "retailCents": 4999,
    "shippingMethod": "standard",
    "category": "Phone Cases & Accessories"
  }
,
  // NEW APRONS: fixed U.S.-address suppliers; exact per-color catalog print sizes and costs
  {"title":"Kitchen Apron","blueprintId":10697,"providerId":80,"variantId":397068,"productionCostCents":1532,"shippingCents":789,"retailCents":2999,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Full-Length Apron","blueprintId":5541,"providerId":217,"variantId":250676,"productionCostCents":1893,"shippingCents":589,"retailCents":3199,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Full-Length Apron","blueprintId":5541,"providerId":217,"variantId":250677,"productionCostCents":1893,"shippingCents":589,"retailCents":3199,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Full-Length Apron","blueprintId":5541,"providerId":217,"variantId":250678,"productionCostCents":1893,"shippingCents":589,"retailCents":3199,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Full-Length Apron","blueprintId":5541,"providerId":217,"variantId":250679,"productionCostCents":1893,"shippingCents":589,"retailCents":3199,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Full-Length Apron","blueprintId":5541,"providerId":217,"variantId":250680,"productionCostCents":1893,"shippingCents":589,"retailCents":3199,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Full-Length Apron","blueprintId":5541,"providerId":217,"variantId":250681,"productionCostCents":1893,"shippingCents":589,"retailCents":3199,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Full-Length Apron","blueprintId":5541,"providerId":217,"variantId":250682,"productionCostCents":1893,"shippingCents":589,"retailCents":3199,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Waist Apron with Pockets","blueprintId":7390,"providerId":217,"variantId":316169,"productionCostCents":1385,"shippingCents":589,"retailCents":2699,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Waist Apron with Pockets","blueprintId":7390,"providerId":217,"variantId":316171,"productionCostCents":1385,"shippingCents":589,"retailCents":2699,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Waist Apron with Pockets","blueprintId":7390,"providerId":217,"variantId":316173,"productionCostCents":1385,"shippingCents":589,"retailCents":2699,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Waist Apron with Pockets","blueprintId":7390,"providerId":217,"variantId":316174,"productionCostCents":1385,"shippingCents":589,"retailCents":2699,"shippingMethod":"standard","category":"Accessories"},
  {"title":"Waist Apron with Pockets","blueprintId":7390,"providerId":217,"variantId":316175,"productionCostCents":1385,"shippingCents":589,"retailCents":2699,"shippingMethod":"standard","category":"Accessories"}
] as const;
