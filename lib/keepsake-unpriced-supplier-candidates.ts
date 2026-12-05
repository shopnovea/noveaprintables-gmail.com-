import "server-only";

// Exact fully matching supplier candidates from the owner's December 5, 2026
// read-only Printify audit. Not a retail price or checkout approval.
// Do not enable products based on mappings without rechecking live variants,
// print areas, production costs, shipping rates and approved retail prices.
export const UNPRICED_SUPPLIER_CANDIDATES: ReadonlyArray<{
  title:string; blueprintId:number; providerId:number; providerName:string
}> = [
  {
    "title": "Ceramic Coaster",
    "blueprintId": 1523,
    "providerId": 23,
    "providerName": "WOYC"
  },
  {
    "title": "Cork Back Coaster",
    "blueprintId": 480,
    "providerId": 70,
    "providerName": "Printed Mint"
  },
  {
    "title": "Corkwood Coaster Set",
    "blueprintId": 510,
    "providerId": 48,
    "providerName": "Colorway"
  },
  {
    "title": "Hardboard Coasters with Cork Bottom (Set of 4)",
    "blueprintId": 2764,
    "providerId": 59,
    "providerName": "Imagine Your Photos"
  },
  {
    "title": "Acrylic Keychain",
    "blueprintId": 5341,
    "providerId": 80,
    "providerName": "M.i.A Merchandise"
  },
  {
    "title": "Heart Keychain",
    "blueprintId": 2673,
    "providerId": 332,
    "providerName": "Printdoors"
  },
  {
    "title": "Keyring Tag",
    "blueprintId": 674,
    "providerId": 23,
    "providerName": "WOYC"
  },
  {
    "title": "Round Stainless Steel Keychain",
    "blueprintId": 2738,
    "providerId": 332,
    "providerName": "Printdoors"
  },
  {
    "title": "Square Keychain",
    "blueprintId": 2716,
    "providerId": 332,
    "providerName": "Printdoors"
  },
  {
    "title": "Acrylic Ornament with Ribbon",
    "blueprintId": 1310,
    "providerId": 104,
    "providerName": "Acrylic Idea Factory"
  },
  {
    "title": "Aluminum Ornaments, 1pc",
    "blueprintId": 813,
    "providerId": 94,
    "providerName": "Harrier"
  },
  {
    "title": "Ceramic Ornament, 1-Pack",
    "blueprintId": 537,
    "providerId": 41,
    "providerName": "Duplium"
  },
  {
    "title": "Ceramic Ornament, 4 Shapes",
    "blueprintId": 531,
    "providerId": 59,
    "providerName": "Imagine Your Photos"
  },
  {
    "title": "Glass Ornaments",
    "blueprintId": 1362,
    "providerId": 70,
    "providerName": "Printed Mint"
  },
  {
    "title": "Wooden Ornaments",
    "blueprintId": 697,
    "providerId": 23,
    "providerName": "WOYC"
  },
  {
    "title": "Large Cotton Canvas Tote",
    "blueprintId": 5101,
    "providerId": 217,
    "providerName": "Fulfill Engine"
  },
  {
    "title": "Medium Cotton Canvas Tote",
    "blueprintId": 5100,
    "providerId": 217,
    "providerName": "Fulfill Engine"
  },
  {
    "title": "Porcelain Square Magnet",
    "blueprintId": 738,
    "providerId": 59,
    "providerName": "Imagine Your Photos"
  },
  {
    "title": "Die-Cut Magnet",
    "blueprintId": 851,
    "providerId": 99,
    "providerName": "Printify Choice"
  },
  {
    "title": "Custom Shape Magnet",
    "blueprintId": 1529,
    "providerId": 99,
    "providerName": "Printify Choice"
  }
];

export const UNRESOLVED_SUPPLIER_STYLES = [
  "MDF Square Coaster",
  "Ceramic Ornaments, 1-Side Print",
] as const;
