/** Products sent to Google Shopping (shared by the feed and the product pages,
 * so the page shows the same name and price Google has). */
export type Entry={variantId:number;title:string;description:string;image:string;url:string};
// Start with a carefully selected set of physical, variant-specific items.
// Do NOT add digital downloads, pending supplier styles or open-ended apparel variants.
// Catalog prices are fallbacks for OUT-OF-STOCK records only. IN-STOCK requires
// the exact current checkout eligibility and all-in US price verification.
export const GOOGLE_FEED_ENTRIES:Entry[] = [
  {
    "variantId": 109346,
    "title": "Personalized Ceramic Coaster – Round",
    "description": "Create one round ceramic coaster with your own photo or artwork. Custom printed to order; free standard US shipping.",
    "image": "https://images.printify.com/67b588ff55ca648c57075657",
    "url": "/creative-studio/products/editor?variant=109346"
  },
  {
    "variantId": 71689,
    "title": "Personalized Cork-Back Coaster – Square",
    "description": "Design one square cork-backed coaster with your photo or artwork. Printed to order.",
    "image": "https://images.printify.com/66d5c1b8b827aa477403b425",
    "url": "/creative-studio/products/editor?variant=71689"
  },
  {
    "variantId": 72872,
    "title": "Personalized Corkwood Coasters – Set of Four",
    "description": "Set of four corkwood coasters personalized with your artwork. Made to order and shipped within the United States.",
    "image": "https://images.printify.com/66d5c89cb049b2ee3c0d24d2",
    "url": "/creative-studio/products/editor?variant=72872"
  },
  {
    "variantId": 243784,
    "title": "Personalized Acrylic Keychain – Circle",
    "description": "Personalized round acrylic keychain for an image or custom artwork. Made to order.",
    "image": "https://images.printify.com/6ae0868d8e650da769077882",
    "url": "/creative-studio/products/editor?variant=243784"
  },
  {
    "variantId": 72762,
    "title": "Personalized Photo Keyring Tag – Grey",
    "description": "Create a custom grey keyring tag with your selected artwork. One personalized tag.",
    "image": "https://images.printify.com/66d7055b7b85a683d0046032",
    "url": "/creative-studio/products/editor?variant=72762"
  },
  {
    "variantId": 74997,
    "title": "Personalized Rectangle Photo Keyring – Silver",
    "description": "Create a personalized rectangular photo keyring with a glossy silver-tone finish.",
    "image": "https://images.printify.com/66cd86f54181707e4b07b7e2",
    "url": "/creative-studio/products/editor?variant=74997"
  },
  {
    "variantId": 99089,
    "title": "Personalized Acrylic Ornament with Ribbon – Round",
    "description": "One custom round acrylic ornament with a hanging ribbon. Add a favorite photo or artwork.",
    "image": "https://images.printify.com/66deb9cb32eb28611d0d7b02",
    "url": "/creative-studio/products/editor?variant=99089"
  },
  {
    "variantId": 69370,
    "title": "Personalized Ceramic Ornament – Circle",
    "description": "One personalized circle ceramic ornament with your own photo or design. Order one ornament, not a set of four.",
    "image": "https://images.printify.com/66dadb61a9991ba7c400ab41",
    "url": "/creative-studio/products/editor?variant=69370"
  },
  {
    "variantId": 62034,
    "title": "Personalized Photo Magnet – 3 x 3 in",
    "description": "One custom 3 by 3 inch magnet printed with your image or design.",
    "image": "https://images.printify.com/66cc5ea5bb8995f16f04c7a2",
    "url": "/creative-studio/products/editor?variant=62034"
  },
  {
    "variantId": 76774,
    "title": "Personalized Die-Cut Magnet – 2 x 2 in",
    "description": "One custom die-cut magnet printed with your favorite image or design.",
    "image": "https://images.printify.com/66ed2bc2739b5de7cb0042d2",
    "url": "/creative-studio/products/editor?variant=76774"
  },
  {
    "variantId": 45748,
    "title": "Personalized Kiss-Cut Sticker – 2 x 2 in White",
    "description": "Create your own kiss-cut sticker on a white background, 2 by 2 inches. One custom sticker.",
    "image": "https://images.printify.com/66c5e3b718c4f0cee80b1e52",
    "url": "/creative-studio/products/editor?variant=45748"
  },
  {
    "variantId": 72962,
    "title": "Personalized Wooden Ornament – Oval",
    "description": "One custom oval wooden ornament with a hanging ribbon. Customize with your own image or artwork.",
    "image": "https://images.printify.com/66d70a43650830a5b305c266",
    "url": "/creative-studio/products/editor?variant=72962"
  }
];
