/** Owner-selected expansion options with real fixed suppliers.
 * Prices are USD including the verified basic U.S. shipping allowance.
 * These values do not authorize checkout: backend checks an ACTIVE database
 * record, exact Printify cost, US source, dimensions, and US shipping again.
 * The original internal $199.99 Printify templates remain hidden.
 */
import { PRODUCT_EXPANSION_PREVIEWS } from "./product-expansion-previews";
export const EXPANSION_SELLABLE_OPTIONS = [
  {
    "title": "Kids' Puzzle, 30 Pieces",
    "blueprintId": 1155,
    "providerId": 28,
    "variantId": 88140,
    "option": "30 pieces / Horizontal",
    "width": 4500,
    "height": 3600,
    "position": "front",
    "retailCents": 2499,
    "shippingMethod": "economy"
  },
  {
    "title": "Kids' Puzzle, 30 Pieces",
    "blueprintId": 1155,
    "providerId": 28,
    "variantId": 91357,
    "option": "30 pieces / Vertical",
    "width": 3600,
    "height": 4500,
    "position": "front",
    "retailCents": 2499,
    "shippingMethod": "economy"
  },
  {
    "title": "Boxed Puzzle, 120–500 Pieces",
    "blueprintId": 616,
    "providerId": 1,
    "variantId": 72663,
    "option": "120 pieces / 10 × 8 inches",
    "width": 3150,
    "height": 2550,
    "position": "front",
    "retailCents": 2699,
    "shippingMethod": "economy"
  },
  {
    "title": "Boxed Puzzle, 120–500 Pieces",
    "blueprintId": 616,
    "providerId": 1,
    "variantId": 72664,
    "option": "252 pieces / 14 × 11 inches",
    "width": 4350,
    "height": 3450,
    "position": "front",
    "retailCents": 3099,
    "shippingMethod": "economy"
  },
  {
    "title": "Jigsaw Puzzle with Tin",
    "blueprintId": 532,
    "providerId": 59,
    "variantId": 68984,
    "option": "252 pieces / 14 × 11 inches",
    "width": 4200,
    "height": 3300,
    "position": "front",
    "retailCents": 3599,
    "shippingMethod": "standard"
  },
  {
    "title": "Die-Cut Vinyl Stickers",
    "blueprintId": 600,
    "providerId": 73,
    "variantId": 72006,
    "option": "White / 2 × 2 inches",
    "width": 600,
    "height": 600,
    "position": "front",
    "retailCents": 1499,
    "shippingMethod": "standard"
  },
  {
    "title": "Kiss-Cut Vinyl Decals",
    "blueprintId": 1268,
    "providerId": 215,
    "variantId": 95743,
    "option": "Satin / 3 × 4 inches",
    "width": 600,
    "height": 800,
    "position": "front",
    "retailCents": 1199,
    "shippingMethod": "standard"
  },
  {
    "title": "Kiss-Cut Vinyl Decals",
    "blueprintId": 1268,
    "providerId": 215,
    "variantId": 95744,
    "option": "Satin / 4 × 6 inches",
    "width": 800,
    "height": 1200,
    "position": "front",
    "retailCents": 1299,
    "shippingMethod": "standard"
  },
  {
    "title": "Holographic Die-Cut Stickers",
    "blueprintId": 811,
    "providerId": 73,
    "variantId": 76266,
    "option": "Holographic / 2 × 2 inches",
    "width": 600,
    "height": 600,
    "position": "front",
    "retailCents": 1699,
    "shippingMethod": "standard"
  },
  {
    "title": "Bumper Stickers",
    "blueprintId": 598,
    "providerId": 73,
    "variantId": 71929,
    "option": "7.5 × 3.75 inches / White",
    "width": 2321,
    "height": 1196,
    "position": "front",
    "retailCents": 1599,
    "shippingMethod": "standard"
  },
  {
    "title": "Square Vinyl Stickers",
    "blueprintId": 384,
    "providerId": 1,
    "variantId": 45740,
    "option": "White / 2 × 2 inches",
    "width": 559,
    "height": 559,
    "position": "front",
    "retailCents": 1199,
    "shippingMethod": "economy"
  },
  {
    "title": "All-Over-Print Tote Bag",
    "blueprintId": 1389,
    "providerId": 10,
    "variantId": 103599,
    "option": "13 × 13 inches / Black",
    "width": 2175,
    "height": 4350,
    "position": "front",
    "retailCents": 2499,
    "shippingMethod": "economy"
  },
  {
    "title": "All-Over-Print Tote Bag",
    "blueprintId": 1389,
    "providerId": 10,
    "variantId": 103600,
    "option": "16 × 16 inches / Black",
    "width": 2625,
    "height": 5250,
    "position": "front",
    "retailCents": 2799,
    "shippingMethod": "economy"
  },
  {
    "title": "Two-Tone Cotton Canvas Tote",
    "blueprintId": 5111,
    "providerId": 217,
    "variantId": 242386,
    "option": "One size / Natural / Deep Black",
    "width": 1500,
    "height": 450,
    "position": "front_top_dtf",
    "retailCents": 3599,
    "shippingMethod": "standard"
  },
  {
    "title": "Weekender Tote Bag",
    "blueprintId": 1288,
    "providerId": 10,
    "variantId": 96566,
    "option": "24 × 13 inches",
    "width": 7650,
    "height": 9900,
    "position": "all",
    "retailCents": 3999,
    "shippingMethod": "economy"
  }
] as const;
export const EXPANSION_EDITOR_OPTIONS=EXPANSION_SELLABLE_OPTIONS.map(s=>({
 id:String(s.variantId),name:s.title,option:s.option,width:s.width,height:s.height,
 position:s.position,
 referenceImage:PRODUCT_EXPANSION_PREVIEWS.find(p=>p.title===s.title)?.images[0]??""
}));
