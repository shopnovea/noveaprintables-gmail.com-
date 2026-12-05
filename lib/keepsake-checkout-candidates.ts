import "server-only";

// Internal preparation data derived from the existing universal editor. These are
// NOT verified supplier assignments or approved sale prices. Never use this
// list alone to authorize payments, issue supplier orders, or enable checkout.
// A blueprint/provider pair is only a lookup candidate until the Printify API
// confirms it supports the exact variant and its current shipping rates.
export type KeepsakeCheckoutCandidate = {
  title: string;
  category: string;
  blueprintId: number | null;
  providerId: number | null;
  variants: ReadonlyArray<{
    variantId: number;
    priceCents: number;
    option: string;
    printWidth: number;
    printHeight: number;
    printPosition: string;
  }>;
};
export const KEEPSAKE_CHECKOUT_CANDIDATES: ReadonlyArray<KeepsakeCheckoutCandidate> = [
  {
    "title": "Soapstone Car Coaster",
    "category": "Coasters",
    "blueprintId": 1463,
    "providerId": 28,
    "variants": [
      {
        "variantId": 105476,
        "priceCents": 1699,
        "option": "1 piece",
        "printWidth": 1650,
        "printHeight": 1650,
        "printPosition": "front"
      },
      {
        "variantId": 105477,
        "priceCents": 2499,
        "option": "2 pieces",
        "printWidth": 1650,
        "printHeight": 1650,
        "printPosition": "front"
      }
    ]
  },
  {
    "title": "Rectangle Photo Keyring",
    "category": "Keychains",
    "blueprintId": null,
    "providerId": null,
    "variants": [
      {
        "variantId": 74997,
        "priceCents": 1999,
        "option": "One size / Glossy / Silver",
        "printWidth": 274,
        "printHeight": 394,
        "printPosition": "front"
      }
    ]
  },
  {
    "title": "Magnets",
    "category": "Magnets",
    "blueprintId": 428,
    "providerId": 1,
    "variants": [
      {
        "variantId": 62034,
        "priceCents": 1399,
        "option": "3 × 3 inches",
        "printWidth": 832,
        "printHeight": 832,
        "printPosition": "front"
      },
      {
        "variantId": 62035,
        "priceCents": 1499,
        "option": "4 × 4 inches",
        "printWidth": 1113,
        "printHeight": 1113,
        "printPosition": "front"
      },
      {
        "variantId": 62036,
        "priceCents": 1699,
        "option": "6 × 6 inches",
        "printWidth": 1664,
        "printHeight": 1664,
        "printPosition": "front"
      }
    ]
  },
  {
    "title": "Puzzle (110, 252, 520, 1014-piece)",
    "category": "Puzzles",
    "blueprintId": 1149,
    "providerId": 28,
    "variants": [
      {
        "variantId": 87917,
        "priceCents": 5499,
        "option": "1014 vertical",
        "printWidth": 5768,
        "printHeight": 8700,
        "printPosition": "front"
      },
      {
        "variantId": 87919,
        "priceCents": 2499,
        "option": "110 horizontal",
        "printWidth": 3150,
        "printHeight": 2550,
        "printPosition": "front"
      },
      {
        "variantId": 87920,
        "priceCents": 2999,
        "option": "252 horizontal",
        "printWidth": 4395,
        "printHeight": 3450,
        "printPosition": "front"
      },
      {
        "variantId": 87921,
        "priceCents": 3699,
        "option": "520 horizontal",
        "printWidth": 6300,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 87922,
        "priceCents": 5499,
        "option": "1014 horizontal",
        "printWidth": 8700,
        "printHeight": 5768,
        "printPosition": "front"
      },
      {
        "variantId": 87923,
        "priceCents": 2499,
        "option": "110 vertical",
        "printWidth": 2550,
        "printHeight": 3150,
        "printPosition": "front"
      },
      {
        "variantId": 87924,
        "priceCents": 2999,
        "option": "252 vertical",
        "printWidth": 3450,
        "printHeight": 4395,
        "printPosition": "front"
      },
      {
        "variantId": 87925,
        "priceCents": 3699,
        "option": "520 vertical",
        "printWidth": 5100,
        "printHeight": 6300,
        "printPosition": "front"
      }
    ]
  },
  {
    "title": "Kiss-Cut Stickers",
    "category": "Stickers",
    "blueprintId": 400,
    "providerId": 1,
    "variants": [
      {
        "variantId": 45747,
        "priceCents": 899,
        "option": "2 × 2 inches / Transparent",
        "printWidth": 559,
        "printHeight": 559,
        "printPosition": "front"
      },
      {
        "variantId": 45748,
        "priceCents": 899,
        "option": "2 × 2 inches / White",
        "printWidth": 559,
        "printHeight": 559,
        "printPosition": "front"
      },
      {
        "variantId": 45749,
        "priceCents": 999,
        "option": "3 × 3 inches / Transparent",
        "printWidth": 832,
        "printHeight": 832,
        "printPosition": "front"
      },
      {
        "variantId": 45750,
        "priceCents": 999,
        "option": "3 × 3 inches / White",
        "printWidth": 832,
        "printHeight": 832,
        "printPosition": "front"
      },
      {
        "variantId": 45751,
        "priceCents": 1099,
        "option": "4 × 4 inches / Transparent",
        "printWidth": 1113,
        "printHeight": 1113,
        "printPosition": "front"
      },
      {
        "variantId": 45752,
        "priceCents": 1099,
        "option": "4 × 4 inches / White",
        "printWidth": 1113,
        "printHeight": 1113,
        "printPosition": "front"
      },
      {
        "variantId": 45753,
        "priceCents": 1299,
        "option": "6 × 6 inches / Transparent",
        "printWidth": 1664,
        "printHeight": 1664,
        "printPosition": "front"
      },
      {
        "variantId": 45754,
        "priceCents": 1299,
        "option": "6 × 6 inches / White",
        "printWidth": 1664,
        "printHeight": 1664,
        "printPosition": "front"
      }
    ]
  },
  {
    "title": "Cotton Canvas Tote",
    "category": "Tote Bags",
    "blueprintId": 1313,
    "providerId": 29,
    "variants": [
      {
        "variantId": 242375,
        "priceCents": 2199,
        "option": "One size / Deep Black",
        "printWidth": 2700,
        "printHeight": 2100,
        "printPosition": "front_dtf"
      },
      {
        "variantId": 242376,
        "priceCents": 2199,
        "option": "One size / Deep Red",
        "printWidth": 2700,
        "printHeight": 2100,
        "printPosition": "front_dtf"
      },
      {
        "variantId": 242377,
        "priceCents": 2199,
        "option": "One size / Natural",
        "printWidth": 2700,
        "printHeight": 2100,
        "printPosition": "front_dtf"
      },
      {
        "variantId": 242378,
        "priceCents": 2199,
        "option": "One size / River Blue Navy",
        "printWidth": 2700,
        "printHeight": 2100,
        "printPosition": "front_dtf"
      },
      {
        "variantId": 242379,
        "priceCents": 2199,
        "option": "One size / Storm Grey",
        "printWidth": 2700,
        "printHeight": 2100,
        "printPosition": "front_dtf"
      },
      {
        "variantId": 242380,
        "priceCents": 2199,
        "option": "One size / True Royal",
        "printWidth": 2700,
        "printHeight": 2100,
        "printPosition": "front_dtf"
      }
    ]
  },
  {
    "title": "Cotton Canvas Tote Bag",
    "category": "Tote Bags",
    "blueprintId": 1313,
    "providerId": 29,
    "variants": [
      {
        "variantId": 101409,
        "priceCents": 2199,
        "option": "Natural / 15 × 16 inches",
        "printWidth": 3000,
        "printHeight": 3600,
        "printPosition": "front"
      }
    ]
  },
  {
    "title": "Classic Crew Neck",
    "category": "T-Shirts",
    "blueprintId": 6,
    "providerId": 29,
    "variants": [
      {
        "variantId": 11866,
        "priceCents": 2199,
        "option": "L / Carolina Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11867,
        "priceCents": 2199,
        "option": "M / Carolina Blue",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11868,
        "priceCents": 2199,
        "option": "S / Carolina Blue",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11869,
        "priceCents": 2199,
        "option": "XL / Carolina Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11872,
        "priceCents": 2199,
        "option": "L / Charcoal",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11873,
        "priceCents": 2199,
        "option": "M / Charcoal",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11874,
        "priceCents": 2199,
        "option": "S / Charcoal",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11875,
        "priceCents": 2199,
        "option": "XL / Charcoal",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11878,
        "priceCents": 2199,
        "option": "L / Coral Silk",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11879,
        "priceCents": 2199,
        "option": "M / Coral Silk",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11880,
        "priceCents": 2199,
        "option": "S / Coral Silk",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11881,
        "priceCents": 2199,
        "option": "XL / Coral Silk",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11896,
        "priceCents": 2199,
        "option": "L / Dark Chocolate",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11897,
        "priceCents": 2199,
        "option": "M / Dark Chocolate",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11898,
        "priceCents": 2199,
        "option": "S / Dark Chocolate",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11899,
        "priceCents": 2199,
        "option": "XL / Dark Chocolate",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11902,
        "priceCents": 2199,
        "option": "L / Dark Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11903,
        "priceCents": 2199,
        "option": "M / Dark Heather",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11904,
        "priceCents": 2199,
        "option": "S / Dark Heather",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11905,
        "priceCents": 2199,
        "option": "XL / Dark Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11944,
        "priceCents": 2199,
        "option": "L / Heliconia",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11945,
        "priceCents": 2199,
        "option": "M / Heliconia",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11946,
        "priceCents": 2199,
        "option": "S / Heliconia",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11947,
        "priceCents": 2199,
        "option": "XL / Heliconia",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11950,
        "priceCents": 2199,
        "option": "L / Irish Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11951,
        "priceCents": 2199,
        "option": "M / Irish Green",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11952,
        "priceCents": 2199,
        "option": "S / Irish Green",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11953,
        "priceCents": 2199,
        "option": "XL / Irish Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11956,
        "priceCents": 2199,
        "option": "L / Light Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11957,
        "priceCents": 2199,
        "option": "M / Light Blue",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11958,
        "priceCents": 2199,
        "option": "S / Light Blue",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11959,
        "priceCents": 2199,
        "option": "XL / Light Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11962,
        "priceCents": 2199,
        "option": "L / Light Pink",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11963,
        "priceCents": 2199,
        "option": "M / Light Pink",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11964,
        "priceCents": 2199,
        "option": "S / Light Pink",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11965,
        "priceCents": 2199,
        "option": "XL / Light Pink",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11974,
        "priceCents": 2199,
        "option": "L / Maroon",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11975,
        "priceCents": 2199,
        "option": "M / Maroon",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11976,
        "priceCents": 2199,
        "option": "S / Maroon",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11977,
        "priceCents": 2199,
        "option": "XL / Maroon",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11980,
        "priceCents": 2199,
        "option": "L / Natural",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11981,
        "priceCents": 2199,
        "option": "M / Natural",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11982,
        "priceCents": 2199,
        "option": "S / Natural",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11983,
        "priceCents": 2199,
        "option": "XL / Natural",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11986,
        "priceCents": 2199,
        "option": "L / Navy",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 11987,
        "priceCents": 2199,
        "option": "M / Navy",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 11988,
        "priceCents": 2199,
        "option": "S / Navy",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 11989,
        "priceCents": 2199,
        "option": "XL / Navy",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12010,
        "priceCents": 2199,
        "option": "L / Orange",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12011,
        "priceCents": 2199,
        "option": "M / Orange",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12012,
        "priceCents": 2199,
        "option": "S / Orange",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12013,
        "priceCents": 2199,
        "option": "XL / Orange",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12016,
        "priceCents": 2199,
        "option": "L / Purple",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12017,
        "priceCents": 2199,
        "option": "M / Purple",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12018,
        "priceCents": 2199,
        "option": "S / Purple",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12019,
        "priceCents": 2199,
        "option": "XL / Purple",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12022,
        "priceCents": 2199,
        "option": "L / Red",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12023,
        "priceCents": 2199,
        "option": "M / Red",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12024,
        "priceCents": 2199,
        "option": "S / Red",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12025,
        "priceCents": 2199,
        "option": "XL / Red",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12028,
        "priceCents": 2199,
        "option": "L / Royal",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12029,
        "priceCents": 2199,
        "option": "M / Royal",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12030,
        "priceCents": 2199,
        "option": "S / Royal",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12031,
        "priceCents": 2199,
        "option": "XL / Royal",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12052,
        "priceCents": 2199,
        "option": "L / Sand",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12053,
        "priceCents": 2199,
        "option": "M / Sand",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12054,
        "priceCents": 2199,
        "option": "S / Sand",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12055,
        "priceCents": 2199,
        "option": "XL / Sand",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12070,
        "priceCents": 2199,
        "option": "L / Sport Grey",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12071,
        "priceCents": 2199,
        "option": "M / Sport Grey",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12072,
        "priceCents": 2199,
        "option": "S / Sport Grey",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12073,
        "priceCents": 2199,
        "option": "XL / Sport Grey",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12082,
        "priceCents": 2199,
        "option": "L / Tropical Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12083,
        "priceCents": 2199,
        "option": "M / Tropical Blue",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12084,
        "priceCents": 2199,
        "option": "S / Tropical Blue",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12085,
        "priceCents": 2199,
        "option": "XL / Tropical Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12100,
        "priceCents": 2199,
        "option": "L / White",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12101,
        "priceCents": 2199,
        "option": "M / White",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12102,
        "priceCents": 2199,
        "option": "S / White",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12103,
        "priceCents": 2199,
        "option": "XL / White",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12106,
        "priceCents": 2199,
        "option": "L / Yellow Haze",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12107,
        "priceCents": 2199,
        "option": "M / Yellow Haze",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12108,
        "priceCents": 2199,
        "option": "S / Yellow Haze",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12109,
        "priceCents": 2199,
        "option": "XL / Yellow Haze",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12118,
        "priceCents": 2199,
        "option": "L / Azalea",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12119,
        "priceCents": 2199,
        "option": "M / Azalea",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12120,
        "priceCents": 2199,
        "option": "S / Azalea",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12121,
        "priceCents": 2199,
        "option": "XL / Azalea",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12124,
        "priceCents": 2199,
        "option": "L / Black",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12125,
        "priceCents": 2199,
        "option": "M / Black",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12126,
        "priceCents": 2199,
        "option": "S / Black",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12127,
        "priceCents": 2199,
        "option": "XL / Black",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12130,
        "priceCents": 2199,
        "option": "L / Cardinal Red",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12131,
        "priceCents": 2199,
        "option": "M / Cardinal Red",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12132,
        "priceCents": 2199,
        "option": "S / Cardinal Red",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12133,
        "priceCents": 2199,
        "option": "XL / Cardinal Red",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12142,
        "priceCents": 2199,
        "option": "L / Forest Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12143,
        "priceCents": 2199,
        "option": "M / Forest Green",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12144,
        "priceCents": 2199,
        "option": "S / Forest Green",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12145,
        "priceCents": 2199,
        "option": "XL / Forest Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12148,
        "priceCents": 2199,
        "option": "L / Gold",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12149,
        "priceCents": 2199,
        "option": "M / Gold",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12150,
        "priceCents": 2199,
        "option": "S / Gold",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12151,
        "priceCents": 2199,
        "option": "XL / Gold",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12154,
        "priceCents": 2199,
        "option": "L / Graphite Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12155,
        "priceCents": 2199,
        "option": "M / Graphite Heather",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12156,
        "priceCents": 2199,
        "option": "S / Graphite Heather",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12157,
        "priceCents": 2199,
        "option": "XL / Graphite Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12160,
        "priceCents": 2199,
        "option": "L / Ice Grey",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12161,
        "priceCents": 2199,
        "option": "M / Ice Grey",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12162,
        "priceCents": 2199,
        "option": "S / Ice Grey",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12163,
        "priceCents": 2199,
        "option": "XL / Ice Grey",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12172,
        "priceCents": 2199,
        "option": "L / Kiwi",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12173,
        "priceCents": 2199,
        "option": "M / Kiwi",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12174,
        "priceCents": 2199,
        "option": "S / Kiwi",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12175,
        "priceCents": 2199,
        "option": "XL / Kiwi",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12190,
        "priceCents": 2199,
        "option": "L / Military Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12191,
        "priceCents": 2199,
        "option": "M / Military Green",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12192,
        "priceCents": 2199,
        "option": "S / Military Green",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12193,
        "priceCents": 2199,
        "option": "XL / Military Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12214,
        "priceCents": 2199,
        "option": "L / Turf Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 12215,
        "priceCents": 2199,
        "option": "M / Turf Green",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 12216,
        "priceCents": 2199,
        "option": "S / Turf Green",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 12217,
        "priceCents": 2199,
        "option": "XL / Turf Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 42716,
        "priceCents": 2199,
        "option": "S / Ash",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 42717,
        "priceCents": 2199,
        "option": "M / Ash",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 42718,
        "priceCents": 2199,
        "option": "L / Ash",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 42719,
        "priceCents": 2199,
        "option": "XL / Ash",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      }
    ]
  },
  {
    "title": "Premium Crew Neck",
    "category": "T-Shirts",
    "blueprintId": 12,
    "providerId": 29,
    "variants": [
      {
        "variantId": 18052,
        "priceCents": 2499,
        "option": "S / Aqua",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18053,
        "priceCents": 2499,
        "option": "M / Aqua",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18054,
        "priceCents": 2499,
        "option": "L / Aqua",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18055,
        "priceCents": 2499,
        "option": "XL / Aqua",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18060,
        "priceCents": 2499,
        "option": "S / Army",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18061,
        "priceCents": 2499,
        "option": "M / Army",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18062,
        "priceCents": 2499,
        "option": "L / Army",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18063,
        "priceCents": 2499,
        "option": "XL / Army",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18068,
        "priceCents": 2499,
        "option": "S / Asphalt",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18069,
        "priceCents": 2499,
        "option": "M / Asphalt",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18070,
        "priceCents": 2499,
        "option": "L / Asphalt",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18071,
        "priceCents": 2499,
        "option": "XL / Asphalt",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18076,
        "priceCents": 2499,
        "option": "S / Athletic Heather",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18077,
        "priceCents": 2499,
        "option": "M / Athletic Heather",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18078,
        "priceCents": 2499,
        "option": "L / Athletic Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18079,
        "priceCents": 2499,
        "option": "XL / Athletic Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18084,
        "priceCents": 2499,
        "option": "S / Baby Blue",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18085,
        "priceCents": 2499,
        "option": "M / Baby Blue",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18086,
        "priceCents": 2499,
        "option": "L / Baby Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18087,
        "priceCents": 2499,
        "option": "XL / Baby Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18092,
        "priceCents": 2499,
        "option": "S / Berry",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18093,
        "priceCents": 2499,
        "option": "M / Berry",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18094,
        "priceCents": 2499,
        "option": "L / Berry",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18095,
        "priceCents": 2499,
        "option": "XL / Berry",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18100,
        "priceCents": 2499,
        "option": "S / Black",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18101,
        "priceCents": 2499,
        "option": "M / Black",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18102,
        "priceCents": 2499,
        "option": "L / Black",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18103,
        "priceCents": 2499,
        "option": "XL / Black",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18124,
        "priceCents": 2499,
        "option": "S / Cardinal",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18125,
        "priceCents": 2499,
        "option": "M / Cardinal",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18126,
        "priceCents": 2499,
        "option": "L / Cardinal",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18127,
        "priceCents": 2499,
        "option": "XL / Cardinal",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18140,
        "priceCents": 2499,
        "option": "S / Dark Grey",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18141,
        "priceCents": 2499,
        "option": "M / Dark Grey",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18142,
        "priceCents": 2499,
        "option": "L / Dark Grey",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18143,
        "priceCents": 2499,
        "option": "XL / Dark Grey",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18148,
        "priceCents": 2499,
        "option": "S / Dark Grey Heather",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18149,
        "priceCents": 2499,
        "option": "M / Dark Grey Heather",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18150,
        "priceCents": 2499,
        "option": "L / Dark Grey Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18151,
        "priceCents": 2499,
        "option": "XL / Dark Grey Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18156,
        "priceCents": 2499,
        "option": "S / Deep Heather",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18157,
        "priceCents": 2499,
        "option": "M / Deep Heather",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18158,
        "priceCents": 2499,
        "option": "L / Deep Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18159,
        "priceCents": 2499,
        "option": "XL / Deep Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18180,
        "priceCents": 2499,
        "option": "S / Forest",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18181,
        "priceCents": 2499,
        "option": "M / Forest",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18182,
        "priceCents": 2499,
        "option": "L / Forest",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18183,
        "priceCents": 2499,
        "option": "XL / Forest",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18188,
        "priceCents": 2499,
        "option": "S / Gold",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18189,
        "priceCents": 2499,
        "option": "M / Gold",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18190,
        "priceCents": 2499,
        "option": "L / Gold",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18191,
        "priceCents": 2499,
        "option": "XL / Gold",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18236,
        "priceCents": 2499,
        "option": "S / Heather Green",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18237,
        "priceCents": 2499,
        "option": "M / Heather Green",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18238,
        "priceCents": 2499,
        "option": "L / Heather Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18239,
        "priceCents": 2499,
        "option": "XL / Heather Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18244,
        "priceCents": 2499,
        "option": "S / Heather Kelly",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18245,
        "priceCents": 2499,
        "option": "M / Heather Kelly",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18246,
        "priceCents": 2499,
        "option": "L / Heather Kelly",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18247,
        "priceCents": 2499,
        "option": "XL / Heather Kelly",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18260,
        "priceCents": 2499,
        "option": "S / Heather Mint",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18261,
        "priceCents": 2499,
        "option": "M / Heather Mint",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18262,
        "priceCents": 2499,
        "option": "L / Heather Mint",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18263,
        "priceCents": 2499,
        "option": "XL / Heather Mint",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18268,
        "priceCents": 2499,
        "option": "S / Heather Navy",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18269,
        "priceCents": 2499,
        "option": "M / Heather Navy",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18270,
        "priceCents": 2499,
        "option": "L / Heather Navy",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18271,
        "priceCents": 2499,
        "option": "XL / Heather Navy",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18292,
        "priceCents": 2499,
        "option": "S / Heather Red",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18293,
        "priceCents": 2499,
        "option": "M / Heather Red",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18294,
        "priceCents": 2499,
        "option": "L / Heather Red",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18295,
        "priceCents": 2499,
        "option": "XL / Heather Red",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18316,
        "priceCents": 2499,
        "option": "S / Heather Team Purple",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18317,
        "priceCents": 2499,
        "option": "M / Heather Team Purple",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18318,
        "priceCents": 2499,
        "option": "L / Heather Team Purple",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18319,
        "priceCents": 2499,
        "option": "XL / Heather Team Purple",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18324,
        "priceCents": 2499,
        "option": "S / Heather True Royal",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18325,
        "priceCents": 2499,
        "option": "M / Heather True Royal",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18326,
        "priceCents": 2499,
        "option": "L / Heather True Royal",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18327,
        "priceCents": 2499,
        "option": "XL / Heather True Royal",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18340,
        "priceCents": 2499,
        "option": "S / Kelly",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18341,
        "priceCents": 2499,
        "option": "M / Kelly",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18342,
        "priceCents": 2499,
        "option": "L / Kelly",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18343,
        "priceCents": 2499,
        "option": "XL / Kelly",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18348,
        "priceCents": 2499,
        "option": "S / Leaf",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18349,
        "priceCents": 2499,
        "option": "M / Leaf",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18350,
        "priceCents": 2499,
        "option": "L / Leaf",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18351,
        "priceCents": 2499,
        "option": "XL / Leaf",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18356,
        "priceCents": 2499,
        "option": "S / Light Blue",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18357,
        "priceCents": 2499,
        "option": "M / Light Blue",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18358,
        "priceCents": 2499,
        "option": "L / Light Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18359,
        "priceCents": 2499,
        "option": "XL / Light Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18372,
        "priceCents": 2499,
        "option": "S / Maroon",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18373,
        "priceCents": 2499,
        "option": "M / Maroon",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18374,
        "priceCents": 2499,
        "option": "L / Maroon",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18375,
        "priceCents": 2499,
        "option": "XL / Maroon",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18388,
        "priceCents": 2499,
        "option": "S / Natural",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18389,
        "priceCents": 2499,
        "option": "M / Natural",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18390,
        "priceCents": 2499,
        "option": "L / Natural",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18391,
        "priceCents": 2499,
        "option": "XL / Natural",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18396,
        "priceCents": 2499,
        "option": "S / Navy",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18397,
        "priceCents": 2499,
        "option": "M / Navy",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18398,
        "priceCents": 2499,
        "option": "L / Navy",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18399,
        "priceCents": 2499,
        "option": "XL / Navy",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18412,
        "priceCents": 2499,
        "option": "S / Olive",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18413,
        "priceCents": 2499,
        "option": "M / Olive",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18414,
        "priceCents": 2499,
        "option": "L / Olive",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18415,
        "priceCents": 2499,
        "option": "XL / Olive",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18420,
        "priceCents": 2499,
        "option": "S / Orange",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18421,
        "priceCents": 2499,
        "option": "M / Orange",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18422,
        "priceCents": 2499,
        "option": "L / Orange",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18423,
        "priceCents": 2499,
        "option": "XL / Orange",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18436,
        "priceCents": 2499,
        "option": "S / Pink",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18437,
        "priceCents": 2499,
        "option": "M / Pink",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18438,
        "priceCents": 2499,
        "option": "L / Pink",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18439,
        "priceCents": 2499,
        "option": "XL / Pink",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18444,
        "priceCents": 2499,
        "option": "S / Red",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18445,
        "priceCents": 2499,
        "option": "M / Red",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18446,
        "priceCents": 2499,
        "option": "L / Red",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18447,
        "priceCents": 2499,
        "option": "XL / Red",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18452,
        "priceCents": 2499,
        "option": "S / Silver",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18453,
        "priceCents": 2499,
        "option": "M / Silver",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18454,
        "priceCents": 2499,
        "option": "L / Silver",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18455,
        "priceCents": 2499,
        "option": "XL / Silver",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18460,
        "priceCents": 2499,
        "option": "S / Soft Cream",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18461,
        "priceCents": 2499,
        "option": "M / Soft Cream",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18462,
        "priceCents": 2499,
        "option": "L / Soft Cream",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18463,
        "priceCents": 2499,
        "option": "XL / Soft Cream",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18468,
        "priceCents": 2499,
        "option": "S / Soft Pink",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18469,
        "priceCents": 2499,
        "option": "M / Soft Pink",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18470,
        "priceCents": 2499,
        "option": "L / Soft Pink",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18471,
        "priceCents": 2499,
        "option": "XL / Soft Pink",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18476,
        "priceCents": 2499,
        "option": "S / Solid Black Blend",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18477,
        "priceCents": 2499,
        "option": "M / Solid Black Blend",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18478,
        "priceCents": 2499,
        "option": "L / Solid Black Blend",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18479,
        "priceCents": 2499,
        "option": "XL / Solid Black Blend",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18492,
        "priceCents": 2499,
        "option": "S / Steel Blue",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18493,
        "priceCents": 2499,
        "option": "M / Steel Blue",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18494,
        "priceCents": 2499,
        "option": "L / Steel Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18495,
        "priceCents": 2499,
        "option": "XL / Steel Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18508,
        "priceCents": 2499,
        "option": "S / Team Purple",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18509,
        "priceCents": 2499,
        "option": "M / Team Purple",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18510,
        "priceCents": 2499,
        "option": "L / Team Purple",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18511,
        "priceCents": 2499,
        "option": "XL / Team Purple",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18516,
        "priceCents": 2499,
        "option": "S / True Royal",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18517,
        "priceCents": 2499,
        "option": "M / True Royal",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18518,
        "priceCents": 2499,
        "option": "L / True Royal",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18519,
        "priceCents": 2499,
        "option": "XL / True Royal",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18524,
        "priceCents": 2499,
        "option": "S / Turquoise",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18525,
        "priceCents": 2499,
        "option": "M / Turquoise",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18526,
        "priceCents": 2499,
        "option": "L / Turquoise",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18527,
        "priceCents": 2499,
        "option": "XL / Turquoise",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18540,
        "priceCents": 2499,
        "option": "S / White",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18541,
        "priceCents": 2499,
        "option": "M / White",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18542,
        "priceCents": 2499,
        "option": "L / White",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18543,
        "priceCents": 2499,
        "option": "XL / White",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18548,
        "priceCents": 2499,
        "option": "S / Yellow",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 18549,
        "priceCents": 2499,
        "option": "M / Yellow",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 18550,
        "priceCents": 2499,
        "option": "L / Yellow",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 18551,
        "priceCents": 2499,
        "option": "XL / Yellow",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38602,
        "priceCents": 2499,
        "option": "S / Ash",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 38605,
        "priceCents": 2499,
        "option": "M / Ash",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 38608,
        "priceCents": 2499,
        "option": "L / Ash",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38611,
        "priceCents": 2499,
        "option": "XL / Ash",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38656,
        "priceCents": 2499,
        "option": "S / Heather Peach",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 38659,
        "priceCents": 2499,
        "option": "M / Heather Peach",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 38662,
        "priceCents": 2499,
        "option": "L / Heather Peach",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38665,
        "priceCents": 2499,
        "option": "XL / Heather Peach",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38710,
        "priceCents": 2499,
        "option": "S / Heather Aqua",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 38713,
        "priceCents": 2499,
        "option": "M / Heather Aqua",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 38716,
        "priceCents": 2499,
        "option": "L / Heather Aqua",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38719,
        "priceCents": 2499,
        "option": "XL / Heather Aqua",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38728,
        "priceCents": 2499,
        "option": "S / Heather Clay",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 38731,
        "priceCents": 2499,
        "option": "M / Heather Clay",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 38734,
        "priceCents": 2499,
        "option": "L / Heather Clay",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38737,
        "priceCents": 2499,
        "option": "XL / Heather Clay",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38746,
        "priceCents": 2499,
        "option": "S / Heather Columbia Blue",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 38749,
        "priceCents": 2499,
        "option": "M / Heather Columbia Blue",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 38752,
        "priceCents": 2499,
        "option": "L / Heather Columbia Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38755,
        "priceCents": 2499,
        "option": "XL / Heather Columbia Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38764,
        "priceCents": 2499,
        "option": "S / Heather Ice Blue",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 38767,
        "priceCents": 2499,
        "option": "M / Heather Ice Blue",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 38770,
        "priceCents": 2499,
        "option": "L / Heather Ice Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38773,
        "priceCents": 2499,
        "option": "XL / Heather Ice Blue",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38782,
        "priceCents": 2499,
        "option": "S / Black Heather",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 38785,
        "priceCents": 2499,
        "option": "M / Black Heather",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 38788,
        "priceCents": 2499,
        "option": "L / Black Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 38791,
        "priceCents": 2499,
        "option": "XL / Black Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 39556,
        "priceCents": 2499,
        "option": "S / Heather Olive",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 39559,
        "priceCents": 2499,
        "option": "M / Heather Olive",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 39562,
        "priceCents": 2499,
        "option": "L / Heather Olive",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 39565,
        "priceCents": 2499,
        "option": "XL / Heather Olive",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 39577,
        "priceCents": 2499,
        "option": "S / Brown",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 39580,
        "priceCents": 2499,
        "option": "M / Brown",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 39583,
        "priceCents": 2499,
        "option": "L / Brown",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 39586,
        "priceCents": 2499,
        "option": "XL / Brown",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 61821,
        "priceCents": 2499,
        "option": "S / Heather Mauve",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 61822,
        "priceCents": 2499,
        "option": "M / Heather Mauve",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 61823,
        "priceCents": 2499,
        "option": "L / Heather Mauve",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 61824,
        "priceCents": 2499,
        "option": "XL / Heather Mauve",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 64317,
        "priceCents": 2499,
        "option": "S / Military Green",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 64318,
        "priceCents": 2499,
        "option": "M / Military Green",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 64319,
        "priceCents": 2499,
        "option": "L / Military Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 64320,
        "priceCents": 2499,
        "option": "XL / Military Green",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 66337,
        "priceCents": 2499,
        "option": "S / Charity Pink",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 66338,
        "priceCents": 2499,
        "option": "M / Charity Pink",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 66339,
        "priceCents": 2499,
        "option": "L / Charity Pink",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 66340,
        "priceCents": 2499,
        "option": "XL / Charity Pink",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 80473,
        "priceCents": 2499,
        "option": "S / Autumn",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 80474,
        "priceCents": 2499,
        "option": "M / Autumn",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 80475,
        "priceCents": 2499,
        "option": "L / Autumn",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 80476,
        "priceCents": 2499,
        "option": "XL / Autumn",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      }
    ]
  },
  {
    "title": "Premium V-Neck",
    "category": "T-Shirts",
    "blueprintId": 48,
    "providerId": 29,
    "variants": [
      {
        "variantId": 23654,
        "priceCents": 2699,
        "option": "S / Athletic Heather",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 23655,
        "priceCents": 2699,
        "option": "S / Black",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 23674,
        "priceCents": 2699,
        "option": "S / Navy",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 23681,
        "priceCents": 2699,
        "option": "S / Red",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 23688,
        "priceCents": 2699,
        "option": "S / White",
        "printWidth": 3319,
        "printHeight": 3761,
        "printPosition": "front"
      },
      {
        "variantId": 23693,
        "priceCents": 2699,
        "option": "M / Athletic Heather",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 23694,
        "priceCents": 2699,
        "option": "M / Black",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 23713,
        "priceCents": 2699,
        "option": "M / Navy",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 23720,
        "priceCents": 2699,
        "option": "M / Red",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 23727,
        "priceCents": 2699,
        "option": "M / White",
        "printWidth": 3909,
        "printHeight": 4431,
        "printPosition": "front"
      },
      {
        "variantId": 23732,
        "priceCents": 2699,
        "option": "L / Athletic Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 23733,
        "priceCents": 2699,
        "option": "L / Black",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 23752,
        "priceCents": 2699,
        "option": "L / Navy",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 23759,
        "priceCents": 2699,
        "option": "L / Red",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 23766,
        "priceCents": 2699,
        "option": "L / White",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 23771,
        "priceCents": 2699,
        "option": "XL / Athletic Heather",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 23772,
        "priceCents": 2699,
        "option": "XL / Black",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 23791,
        "priceCents": 2699,
        "option": "XL / Navy",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 23798,
        "priceCents": 2699,
        "option": "XL / Red",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      },
      {
        "variantId": 23805,
        "priceCents": 2699,
        "option": "XL / White",
        "printWidth": 4500,
        "printHeight": 5100,
        "printPosition": "front"
      }
    ]
  },
  {
    "title": "Classic Women's V-Neck",
    "category": "T-Shirts",
    "blueprintId": 972,
    "providerId": 39,
    "variants": [
      {
        "variantId": 78511,
        "priceCents": 2399,
        "option": "S / Charcoal",
        "printWidth": 2681,
        "printHeight": 3051,
        "printPosition": "front"
      },
      {
        "variantId": 78512,
        "priceCents": 2399,
        "option": "S / Heliconia",
        "printWidth": 2681,
        "printHeight": 3051,
        "printPosition": "front"
      },
      {
        "variantId": 78513,
        "priceCents": 2399,
        "option": "S / Sport Grey",
        "printWidth": 2681,
        "printHeight": 3051,
        "printPosition": "front"
      },
      {
        "variantId": 78514,
        "priceCents": 2399,
        "option": "S / White",
        "printWidth": 2681,
        "printHeight": 3051,
        "printPosition": "front"
      },
      {
        "variantId": 78515,
        "priceCents": 2399,
        "option": "S / Black",
        "printWidth": 2681,
        "printHeight": 3051,
        "printPosition": "front"
      },
      {
        "variantId": 78516,
        "priceCents": 2399,
        "option": "M / Charcoal",
        "printWidth": 2835,
        "printHeight": 3225,
        "printPosition": "front"
      },
      {
        "variantId": 78517,
        "priceCents": 2399,
        "option": "M / Heliconia",
        "printWidth": 2835,
        "printHeight": 3225,
        "printPosition": "front"
      },
      {
        "variantId": 78518,
        "priceCents": 2399,
        "option": "M / Sport Grey",
        "printWidth": 2835,
        "printHeight": 3225,
        "printPosition": "front"
      },
      {
        "variantId": 78519,
        "priceCents": 2399,
        "option": "M / White",
        "printWidth": 2835,
        "printHeight": 3225,
        "printPosition": "front"
      },
      {
        "variantId": 78520,
        "priceCents": 2399,
        "option": "M / Black",
        "printWidth": 2835,
        "printHeight": 3225,
        "printPosition": "front"
      },
      {
        "variantId": 78521,
        "priceCents": 2399,
        "option": "L / Charcoal",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 78522,
        "priceCents": 2399,
        "option": "L / Heliconia",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 78523,
        "priceCents": 2399,
        "option": "L / Sport Grey",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 78524,
        "priceCents": 2399,
        "option": "L / White",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 78525,
        "priceCents": 2399,
        "option": "L / Black",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 78527,
        "priceCents": 2399,
        "option": "XL / Heliconia",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 78528,
        "priceCents": 2399,
        "option": "XL / Sport Grey",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 78529,
        "priceCents": 2399,
        "option": "XL / White",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 78530,
        "priceCents": 2399,
        "option": "XL / Black",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 95112,
        "priceCents": 2399,
        "option": "S / Royal",
        "printWidth": 2681,
        "printHeight": 3051,
        "printPosition": "front"
      },
      {
        "variantId": 95113,
        "priceCents": 2399,
        "option": "M / Royal",
        "printWidth": 2835,
        "printHeight": 3225,
        "printPosition": "front"
      },
      {
        "variantId": 95114,
        "priceCents": 2399,
        "option": "L / Royal",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 95115,
        "priceCents": 2399,
        "option": "XL / Royal",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 112627,
        "priceCents": 2399,
        "option": "S / Navy",
        "printWidth": 2681,
        "printHeight": 3051,
        "printPosition": "front"
      },
      {
        "variantId": 112628,
        "priceCents": 2399,
        "option": "S / Purple",
        "printWidth": 2681,
        "printHeight": 3051,
        "printPosition": "front"
      },
      {
        "variantId": 112629,
        "priceCents": 2399,
        "option": "S / Red",
        "printWidth": 2681,
        "printHeight": 3051,
        "printPosition": "front"
      },
      {
        "variantId": 112631,
        "priceCents": 2399,
        "option": "S / Azalea",
        "printWidth": 2681,
        "printHeight": 3051,
        "printPosition": "front"
      },
      {
        "variantId": 112632,
        "priceCents": 2399,
        "option": "S / Graphite Heather",
        "printWidth": 2681,
        "printHeight": 3051,
        "printPosition": "front"
      },
      {
        "variantId": 112635,
        "priceCents": 2399,
        "option": "M / Navy",
        "printWidth": 2835,
        "printHeight": 3225,
        "printPosition": "front"
      },
      {
        "variantId": 112636,
        "priceCents": 2399,
        "option": "M / Purple",
        "printWidth": 2835,
        "printHeight": 3225,
        "printPosition": "front"
      },
      {
        "variantId": 112637,
        "priceCents": 2399,
        "option": "M / Red",
        "printWidth": 2835,
        "printHeight": 3225,
        "printPosition": "front"
      },
      {
        "variantId": 112639,
        "priceCents": 2399,
        "option": "M / Azalea",
        "printWidth": 2835,
        "printHeight": 3225,
        "printPosition": "front"
      },
      {
        "variantId": 112640,
        "priceCents": 2399,
        "option": "M / Graphite Heather",
        "printWidth": 2835,
        "printHeight": 3225,
        "printPosition": "front"
      },
      {
        "variantId": 112643,
        "priceCents": 2399,
        "option": "L / Navy",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 112644,
        "priceCents": 2399,
        "option": "L / Purple",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 112645,
        "priceCents": 2399,
        "option": "L / Red",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 112647,
        "priceCents": 2399,
        "option": "L / Azalea",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 112651,
        "priceCents": 2399,
        "option": "XL / Navy",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 112652,
        "priceCents": 2399,
        "option": "XL / Purple",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 112653,
        "priceCents": 2399,
        "option": "XL / Red",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      },
      {
        "variantId": 112655,
        "priceCents": 2399,
        "option": "XL / Azalea",
        "printWidth": 3000,
        "printHeight": 3413,
        "printPosition": "front"
      }
    ]
  }
];
