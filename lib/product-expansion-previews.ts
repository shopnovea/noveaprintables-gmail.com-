/** NOVÉA December 8, 2026: supplier catalog discovery previews.
 * Supplier blueprint and genuine gallery photos DO NOT approve checkout.
 * Before sale validate exact variant, U.S. production/shipping, art placement,
 * supplier prices and owner-approved retail; keep unsupported styles browse-only.
 */
export type ProductExpansionPreview = {
 category:"Puzzles"|"Stickers"|"Tote Bags"; title:string;
 blueprintId:number;brand:string;description:string;images:string[];
};
export const PRODUCT_EXPANSION_PREVIEWS:ReadonlyArray<ProductExpansionPreview>=[
  {
    "category": "Puzzles",
    "title": "Kids' Puzzle, 30 Pieces",
    "blueprintId": 1155,
    "brand": "Generic brand",
    "description": "An easy 30-piece jigsaw with large, rounded pieces.",
    "images": [
      "https://images.printify.com/api/catalog/66d0a474d89fe553800a78ec?s=520",
      "https://images.printify.com/api/catalog/66d0a4737b559e16e30f8fb3?s=520",
      "https://images.printify.com/api/catalog/62fdf772fbb48f644a0baaf5?s=520"
    ]
  },
  {
    "category": "Puzzles",
    "title": "Boxed Puzzle, 120–500 Pieces",
    "blueprintId": 616,
    "brand": "Generic brand",
    "description": "Jigsaw puzzle in a picture box with choices of 120, 252 or 500 pieces.",
    "images": [
      "https://images.printify.com/api/catalog/68382b6a093a5ddee30150c2?s=520",
      "https://images.printify.com/api/catalog/66d6f48e00256358e5092a58?s=520"
    ]
  },
  {
    "category": "Puzzles",
    "title": "Jigsaw Puzzle with Tin",
    "blueprintId": 532,
    "brand": "Generic brand",
    "description": "Personalized jigsaw in a reusable metal tin, with six supplier sizes: 30, 110, 252, 500, 1,000 or 2,000 pieces. Each size needs exact NOVÉA pricing and shipping approval before checkout.",
    "images": [
      "https://images.printify.com/api/catalog/66d5d1b1d29a827904090a54?s=520",
      "https://images.printify.com/api/catalog/66d5d1b0d29a827904090a53?s=520"
    ]
  },
  {
    "category": "Stickers",
    "title": "Die-Cut Vinyl Stickers",
    "blueprintId": 600,
    "brand": "Generic brand",
    "description": "Water-resistant matte stickers cut to your artwork's shape.",
    "images": [
      "https://images.printify.com/api/catalog/66d6efc0c47fa4c3c4040a53?s=520"
    ]
  },
  {
    "category": "Stickers",
    "title": "Sticker Sheets",
    "blueprintId": 661,
    "brand": "Generic brand",
    "description": "A whole sheet of individually customized stickers. White, clear and holographic supplier finishes are available.",
    "images": [
      "https://images.printify.com/api/catalog/67bd82051c349beffd0d3be2?s=520",
      "https://images.printify.com/api/catalog/67bd8140ebc225438c0e4a13?s=520"
    ]
  },
  {
    "category": "Stickers",
    "title": "Kiss-Cut Vinyl Decals",
    "blueprintId": 1268,
    "brand": "Generic brand",
    "description": "Removable, water-resistant kiss-cut vinyl decals with a backing border.",
    "images": [
      "https://images.printify.com/api/catalog/66cdd8ea60f9be2ae20029c4?s=520",
      "https://images.printify.com/api/catalog/6a4765642943159bd50e82f0?s=520"
    ]
  },
  {
    "category": "Stickers",
    "title": "Holographic Die-Cut Stickers",
    "blueprintId": 811,
    "brand": "Generic brand",
    "description": "Rainbow-finish vinyl stickers cut around the design.",
    "images": [
      "https://images.printify.com/api/catalog/66d70ecd87695c47390acec2?s=520"
    ]
  },
  {
    "category": "Stickers",
    "title": "Bumper Stickers",
    "blueprintId": 598,
    "brand": "Generic brand",
    "description": "Durable, weather-resistant matte bumper decals.",
    "images": [
      "https://images.printify.com/api/catalog/66d6ef18d7d6613d59099745?s=520"
    ]
  },
  {
    "category": "Stickers",
    "title": "Square Vinyl Stickers",
    "blueprintId": 384,
    "brand": "Generic brand",
    "description": "Classic glossy square stickers for indoor use, not waterproof.",
    "images": [
      "https://images.printify.com/api/catalog/66c5e1e46b5dc7c71c0c9672?s=520"
    ]
  },
  {
    "category": "Tote Bags",
    "title": "All-Over-Print Tote Bag",
    "blueprintId": 1389,
    "brand": "Generic brand",
    "description": "Full-surface printed tote with different sizes and handle colors.",
    "images": [
      "https://images.printify.com/api/catalog/6883649c0e14ddc83f0e6bb2?s=520",
      "https://images.printify.com/api/catalog/66cc6ee30651a4bc3701c792?s=520"
    ]
  },
  {
    "category": "Tote Bags",
    "title": "Two-Tone Cotton Canvas Tote",
    "blueprintId": 5111,
    "brand": "Port Authority BG429",
    "description": "Cotton tote with contrasting fabric straps and base.",
    "images": [
      "https://images.printify.com/api/catalog/6986f38733d203a93d00a673?s=520"
    ]
  },
  {
    "category": "Tote Bags",
    "title": "Organic Cotton Eco Tote",
    "blueprintId": 1920,
    "brand": "Econscious EC8000",
    "description": "Reusable tote made from 100% certified organic cotton twill.",
    "images": [
      "https://images.printify.com/api/catalog/67bedc661be3c303ee0d0883?s=520",
      "https://images.printify.com/api/catalog/67dd644da687c7aa9e02987c?s=520",
      "https://images.printify.com/api/catalog/67c0470302b390d3720fc342?s=520"
    ]
  },
  {
    "category": "Tote Bags",
    "title": "Weekender Tote Bag",
    "blueprintId": 1288,
    "brand": "Generic brand",
    "description": "Large weekender tote with room for a custom printed design.",
    "images": [
      "https://images.printify.com/api/catalog/66cdccaa0f0bad075600ad92?s=520",
      "https://images.printify.com/api/catalog/66cdcca7b8d8868f690dd1d2?s=520"
    ]
  }
];
