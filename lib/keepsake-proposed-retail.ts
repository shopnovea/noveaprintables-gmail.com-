import "server-only";

// DEC 5 2026: Owner authorized production registration for all 20 supplier-priced styles, including the five high-shipping styles. Supplier production costs and US catalog
// single-item shipping estimates were provided by the owner from Printify.
// Assumes separately customer-paid shipping and illustrative 2.9% + $0.30
// payment fee on product + shipping. Seeks at least $5 pre-overhead margin.
// Does NOT price multi-item orders, taxes, surcharges, refunds or actual
// destination rate. Owners must approve prices before any checkout enablement.
// Checkout and Printify production remain separately gated pending live testing.
export const KEEPSAKE_PROPOSED_RETAIL = [
  {
    "title": "Ceramic Coaster",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 109346,
        "option": "Round / One size",
        "supplierCostCents": 837,
        "usShippingMethod": "economy",
        "estimatedUsShippingCents": 459,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 1958,
        "illustrativeContributionCents": 575
      },
      {
        "variantId": 109347,
        "option": "Square / One size",
        "supplierCostCents": 837,
        "usShippingMethod": "economy",
        "estimatedUsShippingCents": 459,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 1958,
        "illustrativeContributionCents": 575
      }
    ]
  },
  {
    "title": "Cork Back Coaster",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 71689,
        "option": "Square / 3.75\" × 3.75\" / Cork",
        "supplierCostCents": 698,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 589,
        "suggestedRetailCents": 1299,
        "estimatedTotalCents": 1888,
        "illustrativeContributionCents": 516
      },
      {
        "variantId": 74633,
        "option": "Round / 4\" x 4\" / Cork",
        "supplierCostCents": 698,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 589,
        "suggestedRetailCents": 1299,
        "estimatedTotalCents": 1888,
        "illustrativeContributionCents": 516
      }
    ]
  },
  {
    "title": "Corkwood Coaster Set",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 72872,
        "option": "Cork / 3.75\" × 3.75\" / Square",
        "supplierCostCents": 1455,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 579,
        "suggestedRetailCents": 2099,
        "estimatedTotalCents": 2678,
        "illustrativeContributionCents": 536
      }
    ]
  },
  {
    "title": "Hardboard Coasters with Cork Bottom (Set of 4)",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 149519,
        "option": "4\" × 4\"",
        "supplierCostCents": 2018,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 579,
        "suggestedRetailCents": 2699,
        "estimatedTotalCents": 3278,
        "illustrativeContributionCents": 556
      }
    ]
  },
  {
    "title": "Acrylic Keychain",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 243784,
        "option": "Circle / One size",
        "supplierCostCents": 892,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 829,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 2328,
        "illustrativeContributionCents": 509
      },
      {
        "variantId": 243785,
        "option": "Square / One size",
        "supplierCostCents": 892,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 829,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 2328,
        "illustrativeContributionCents": 509
      },
      {
        "variantId": 243786,
        "option": "Heart / One size",
        "supplierCostCents": 892,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 829,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 2328,
        "illustrativeContributionCents": 509
      }
    ]
  },
  {
    "title": "Heart Keychain",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 147910,
        "option": "One size / Stainless Steel",
        "supplierCostCents": 260,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 949,
        "suggestedRetailCents": 899,
        "estimatedTotalCents": 1848,
        "illustrativeContributionCents": 555
      }
    ]
  },
  {
    "title": "Keyring Tag",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 72762,
        "option": "One size / Grey",
        "supplierCostCents": 1034,
        "usShippingMethod": "economy",
        "estimatedUsShippingCents": 459,
        "suggestedRetailCents": 1699,
        "estimatedTotalCents": 2158,
        "illustrativeContributionCents": 572
      }
    ]
  },
  {
    "title": "Round Stainless Steel Keychain",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 149194,
        "option": "Silver / One size",
        "supplierCostCents": 280,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 759,
        "suggestedRetailCents": 899,
        "estimatedTotalCents": 1658,
        "illustrativeContributionCents": 541
      }
    ]
  },
  {
    "title": "Square Keychain",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 148390,
        "option": "One size / Transparent",
        "supplierCostCents": 212,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 759,
        "suggestedRetailCents": 899,
        "estimatedTotalCents": 1658,
        "illustrativeContributionCents": 609
      }
    ]
  },
  {
    "title": "Acrylic Ornament with Ribbon",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 99089,
        "option": "Round / One size",
        "supplierCostCents": 1246,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 619,
        "suggestedRetailCents": 1899,
        "estimatedTotalCents": 2518,
        "illustrativeContributionCents": 550
      }
    ]
  },
  {
    "title": "Aluminum Ornaments, 1pc",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 76255,
        "option": "Rectangle / One Size",
        "supplierCostCents": 762,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 2479,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 3978,
        "illustrativeContributionCents": 592
      },
      {
        "variantId": 76256,
        "option": "Square / One Size",
        "supplierCostCents": 762,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 2479,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 3978,
        "illustrativeContributionCents": 592
      }
    ]
  },
  {
    "title": "Ceramic Ornament, 1-Pack",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 69368,
        "option": "Circle / One Size",
        "supplierCostCents": 647,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 1709,
        "suggestedRetailCents": 1299,
        "estimatedTotalCents": 3008,
        "illustrativeContributionCents": 535
      },
      {
        "variantId": 69369,
        "option": "Oval / One Size",
        "supplierCostCents": 704,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 1709,
        "suggestedRetailCents": 1399,
        "estimatedTotalCents": 3108,
        "illustrativeContributionCents": 575
      }
    ]
  },
  {
    "title": "Ceramic Ornament, 4 Shapes",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 68983,
        "option": "Star / One Size",
        "supplierCostCents": 634,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 589,
        "suggestedRetailCents": 1299,
        "estimatedTotalCents": 1888,
        "illustrativeContributionCents": 580
      },
      {
        "variantId": 69370,
        "option": "Circle / One Size",
        "supplierCostCents": 634,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 589,
        "suggestedRetailCents": 1299,
        "estimatedTotalCents": 1888,
        "illustrativeContributionCents": 580
      },
      {
        "variantId": 74403,
        "option": "Heart / One Size",
        "supplierCostCents": 634,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 589,
        "suggestedRetailCents": 1299,
        "estimatedTotalCents": 1888,
        "illustrativeContributionCents": 580
      },
      {
        "variantId": 74404,
        "option": "Snowflake / One Size",
        "supplierCostCents": 634,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 589,
        "suggestedRetailCents": 1299,
        "estimatedTotalCents": 1888,
        "illustrativeContributionCents": 580
      }
    ]
  },
  {
    "title": "Glass Ornaments",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 102659,
        "option": "5 pcs / Round / One Size",
        "supplierCostCents": 8461,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 619,
        "suggestedRetailCents": 9299,
        "estimatedTotalCents": 9918,
        "illustrativeContributionCents": 520
      },
      {
        "variantId": 102660,
        "option": "10 pcs / Round / One Size",
        "supplierCostCents": 16841,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 729,
        "suggestedRetailCents": 17999,
        "estimatedTotalCents": 18728,
        "illustrativeContributionCents": 585
      },
      {
        "variantId": 102661,
        "option": "50 pcs / Round / One Size",
        "supplierCostCents": 81548,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 1669,
        "suggestedRetailCents": 84599,
        "estimatedTotalCents": 86268,
        "illustrativeContributionCents": 519
      },
      {
        "variantId": 102662,
        "option": "25 pcs / Round / One Size",
        "supplierCostCents": 40814,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 829,
        "suggestedRetailCents": 42699,
        "estimatedTotalCents": 43528,
        "illustrativeContributionCents": 593
      },
      {
        "variantId": 103042,
        "option": "1 pc / Round / One Size",
        "supplierCostCents": 1586,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 589,
        "suggestedRetailCents": 2199,
        "estimatedTotalCents": 2788,
        "illustrativeContributionCents": 502
      }
    ]
  },
  {
    "title": "Wooden Ornaments",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 72960,
        "option": "Christmas Stocking / One Size",
        "supplierCostCents": 854,
        "usShippingMethod": "economy",
        "estimatedUsShippingCents": 479,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 1978,
        "illustrativeContributionCents": 558
      },
      {
        "variantId": 72961,
        "option": "Heart / One Size",
        "supplierCostCents": 854,
        "usShippingMethod": "economy",
        "estimatedUsShippingCents": 479,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 1978,
        "illustrativeContributionCents": 558
      },
      {
        "variantId": 72962,
        "option": "Oval / One Size",
        "supplierCostCents": 854,
        "usShippingMethod": "economy",
        "estimatedUsShippingCents": 479,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 1978,
        "illustrativeContributionCents": 558
      },
      {
        "variantId": 72963,
        "option": "Tree / One Size",
        "supplierCostCents": 854,
        "usShippingMethod": "economy",
        "estimatedUsShippingCents": 479,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 1978,
        "illustrativeContributionCents": 558
      },
      {
        "variantId": 72964,
        "option": "Bell / One Size",
        "supplierCostCents": 854,
        "usShippingMethod": "economy",
        "estimatedUsShippingCents": 479,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 1978,
        "illustrativeContributionCents": 558
      },
      {
        "variantId": 72965,
        "option": "Star / One Size",
        "supplierCostCents": 854,
        "usShippingMethod": "economy",
        "estimatedUsShippingCents": 479,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 1978,
        "illustrativeContributionCents": 558
      }
    ]
  },
  {
    "title": "Large Cotton Canvas Tote",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 242352,
        "option": "One size / Natural/ Black",
        "supplierCostCents": 4730,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 1219,
        "suggestedRetailCents": 5499,
        "estimatedTotalCents": 6718,
        "illustrativeContributionCents": 544
      },
      {
        "variantId": 242353,
        "option": "One size / Natural/ Navy",
        "supplierCostCents": 4730,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 1219,
        "suggestedRetailCents": 5499,
        "estimatedTotalCents": 6718,
        "illustrativeContributionCents": 544
      }
    ]
  },
  {
    "title": "Medium Cotton Canvas Tote",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 242348,
        "option": "One size / Natural/ Black",
        "supplierCostCents": 3754,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 959,
        "suggestedRetailCents": 4499,
        "estimatedTotalCents": 5458,
        "illustrativeContributionCents": 557
      },
      {
        "variantId": 242349,
        "option": "One size / Natural/ Navy",
        "supplierCostCents": 3754,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 959,
        "suggestedRetailCents": 4499,
        "estimatedTotalCents": 5458,
        "illustrativeContributionCents": 557
      },
      {
        "variantId": 242351,
        "option": "One size / Natural/ True Royal",
        "supplierCostCents": 3754,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 959,
        "suggestedRetailCents": 4499,
        "estimatedTotalCents": 5458,
        "illustrativeContributionCents": 557
      }
    ]
  },
  {
    "title": "Porcelain Square Magnet",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 74001,
        "option": "White / 2\" x 2\" / Square",
        "supplierCostCents": 1223,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 559,
        "suggestedRetailCents": 1899,
        "estimatedTotalCents": 2458,
        "illustrativeContributionCents": 575
      }
    ]
  },
  {
    "title": "Die-Cut Magnet",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 76774,
        "option": "2\" x 2\" / Die-Cut / 1 pc",
        "supplierCostCents": 480,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 529,
        "suggestedRetailCents": 1099,
        "estimatedTotalCents": 1628,
        "illustrativeContributionCents": 542
      },
      {
        "variantId": 76775,
        "option": "3\" x 3\" / Die-Cut / 1 pc",
        "supplierCostCents": 553,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 529,
        "suggestedRetailCents": 1199,
        "estimatedTotalCents": 1728,
        "illustrativeContributionCents": 566
      },
      {
        "variantId": 76776,
        "option": "4\" x 4\" / Die-Cut / 1 pc",
        "supplierCostCents": 641,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 529,
        "suggestedRetailCents": 1299,
        "estimatedTotalCents": 1828,
        "illustrativeContributionCents": 575
      },
      {
        "variantId": 76777,
        "option": "5\" x 5\" / Die-Cut / 1 pc",
        "supplierCostCents": 762,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 529,
        "suggestedRetailCents": 1399,
        "estimatedTotalCents": 1928,
        "illustrativeContributionCents": 551
      },
      {
        "variantId": 76778,
        "option": "6\" x 6\" / Die-Cut / 1 pc",
        "supplierCostCents": 883,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 529,
        "suggestedRetailCents": 1499,
        "estimatedTotalCents": 2028,
        "illustrativeContributionCents": 527
      }
    ]
  },
  {
    "title": "Custom Shape Magnet",
    "status": "suggested-draft-price",
    "variants": [
      {
        "variantId": 109684,
        "option": "2\" × 3.5\" / 1 pc",
        "supplierCostCents": 490,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 529,
        "suggestedRetailCents": 1099,
        "estimatedTotalCents": 1628,
        "illustrativeContributionCents": 532
      },
      {
        "variantId": 109685,
        "option": "2.7\" × 6\" / 1 pc",
        "supplierCostCents": 654,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 529,
        "suggestedRetailCents": 1299,
        "estimatedTotalCents": 1828,
        "illustrativeContributionCents": 562
      },
      {
        "variantId": 109686,
        "option": "3\" × 4\" / 1 pc",
        "supplierCostCents": 613,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 529,
        "suggestedRetailCents": 1199,
        "estimatedTotalCents": 1728,
        "illustrativeContributionCents": 506
      },
      {
        "variantId": 109687,
        "option": "4\" × 6\" / 1 pc",
        "supplierCostCents": 695,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 529,
        "suggestedRetailCents": 1299,
        "estimatedTotalCents": 1828,
        "illustrativeContributionCents": 521
      },
      {
        "variantId": 109688,
        "option": "5.5\" × 3.5\" / 1 pc",
        "supplierCostCents": 654,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 529,
        "suggestedRetailCents": 1299,
        "estimatedTotalCents": 1828,
        "illustrativeContributionCents": 562
      },
      {
        "variantId": 109689,
        "option": "4\" × 8\" / 1 pc",
        "supplierCostCents": 752,
        "usShippingMethod": "standard",
        "estimatedUsShippingCents": 529,
        "suggestedRetailCents": 1399,
        "estimatedTotalCents": 1928,
        "illustrativeContributionCents": 561
      }
    ]
  }
] as ReadonlyArray<{
 title:string;status:"hold-for-cost-review"|"suggested-draft-price";
 variants:ReadonlyArray<{
  variantId:number;option:string;supplierCostCents:number;
  usShippingMethod:string;estimatedUsShippingCents:number;
  suggestedRetailCents:number;estimatedTotalCents:number;
  illustrativeContributionCents:number;
 }>
}>;
