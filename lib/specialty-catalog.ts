// Single source of truth for newly listed ornaments and mouse-pad designs.
// Product discovery is NOT a checkout approval. Only exact, provider-verified
// Printify variants in the server checkout allowlist may take payment.
export type SpecialtyCatalogProduct = {
  category: string;
  title: string;
  description: string;
  options: string[];
  images: string[];
  specialty: boolean;
  blueprintId: number;
};
export const SPECIALTY_CATALOG: SpecialtyCatalogProduct[] = [
  {
    "category": "Ornaments",
    "title": "Double-Sided Metal Ornaments",
    "description": "Glossy white aluminum ornament printed on both sides, with a red hanging ribbon. Choose bell, tree, round, oval, Benelux or Berlin. Each order is one ornament. Product photos show genuine examples; variation availability may differ.",
    "options": [
      "Bell",
      "Tree",
      "Round",
      "Oval"
    ],
    "images": [
      "https://images.printify.com/api/catalog/66d09e91eb9bbcfb440fabe2?s=520"
    ],
    "specialty": true,
    "blueprintId": 1182
  },
  {
    "category": "Ornaments",
    "title": "Engraved Leatherette Ornament",
    "description": "Textured faux-leather ornament personalized by laser engraving. Choose a round, oval or tree shape; suitable for names and simple artwork, not full-color photo printing.",
    "options": [
      "Round",
      "Oval",
      "Tree"
    ],
    "images": [
      "https://images.printify.com/api/catalog/6926d06ec61488c02e0f0a02.png"
    ],
    "specialty": true,
    "blueprintId": 2756
  },
  {
    "category": "Ornaments",
    "title": "Crystal Glass Ornament — Engraved",
    "description": "Engraved crystal ornament with a frosted finish. For names and simple single-color designs; laser engraving cannot reproduce full-color photographs.",
    "options": [
      "Round or heart"
    ],
    "images": [
      "https://images.printify.com/api/catalog/6a05ddcf9d130728a60e32b4?s=520"
    ],
    "specialty": true,
    "blueprintId": 2671
  },
  {
    "category": "Ornaments",
    "title": "Pewter Snowflake Photo Ornament",
    "description": "Silver-tone snowflake keepsake with a circular photo insert.",
    "options": [
      "Snowflake photo insert"
    ],
    "images": [
      "https://images.printify.com/api/catalog/66f4fb317a0f7a1aac0a3382?s=520"
    ],
    "specialty": true,
    "blueprintId": 530
  },
  {
    "category": "Ornaments",
    "title": "Classic Christmas Ball Ornament",
    "description": "Festive ball ornament with a personalized printable area and a hanging ribbon.",
    "options": [
      "Christmas ball"
    ],
    "images": [
      "https://images.printify.com/api/catalog/66d707469138a291110a81c2?s=520"
    ],
    "specialty": true,
    "blueprintId": 681
  },
  {
    "category": "Ornaments",
    "title": "Personalized Sled Ornament",
    "description": "Little sled ornament with red runners and a personalized central image panel.",
    "options": [
      "Sled"
    ],
    "images": [
      "https://images.printify.com/api/catalog/66c461f6c8fe28208306d8d3?s=520"
    ],
    "specialty": true,
    "blueprintId": 1469
  },
  {
    "category": "Ornaments",
    "title": "Crystal Glass Ornament",
    "description": "Clear crystal glass ornament with a red ribbon. One-sided UV printing.",
    "options": [
      "Round",
      "Heart"
    ],
    "images": [
      "https://images.printify.com/api/catalog/67ff7d001c8e8a65160783b7?s=520"
    ],
    "specialty": true,
    "blueprintId": 1611
  },
  {
    "category": "Ornaments",
    "title": "Custom Shaped Ornament",
    "description": "One-sided custom-shaped acrylic ornament with a gold ribbon.",
    "options": [
      "One size"
    ],
    "images": [
      "https://images.printify.com/api/catalog/672a24e4d01cbc6556097562?s=520"
    ],
    "specialty": true,
    "blueprintId": 1636
  },
  {
    "category": "Ornaments",
    "title": "Custom Cut Acrylic Ornament",
    "description": "Clear custom-cut acrylic ornament with a red ribbon and one-sided print visible through the back.",
    "options": [
      "3″ × 3″"
    ],
    "images": [
      "https://images.printify.com/api/catalog/67067b9bd3b085728a07dc92?s=520"
    ],
    "specialty": true,
    "blueprintId": 1621
  },
  {
    "category": "Mouse Pads",
    "title": "Gaming Mouse Pad",
    "description": "Custom gaming mouse pad with black stitched edging and a non-slip backing.",
    "options": [
      "9″ × 7″"
    ],
    "images": [
      "https://images.printify.com/api/catalog/66d70177db800a6d3c023d75?s=520"
    ],
    "specialty": true,
    "blueprintId": 663
  },
  {
    "category": "Mouse Pads",
    "title": "Non-Slip Gaming Mouse Pad",
    "description": "Personalized mouse pad with a grippy underside and a smooth printable fabric surface.",
    "options": [
      "9.5″ × 8″"
    ],
    "images": [
      "https://images.printify.com/api/catalog/66d98fe19f88355afa0d89e2?s=520"
    ],
    "specialty": true,
    "blueprintId": 820
  },
  {
    "category": "Mouse Pads",
    "title": "Desk Mat",
    "description": "Larger neoprene desk mat with a non-slip underside. Make personalized artwork that covers a wider work area.",
    "options": [
      "18″ × 12″",
      "22″ × 12″",
      "32″ × 16″"
    ],
    "images": [
      "https://images.printify.com/api/catalog/66dad443b15b9466730e1f92?s=520"
    ],
    "specialty": true,
    "blueprintId": 488
  },
  {
    "category": "Mouse Pads",
    "title": "Stitched Edge Desk Mat",
    "description": "Personalized desk mat with rubber backing, multiple sizes and several stitched-edge finish options.",
    "options": [
      "Available sizes"
    ],
    "images": [
      "https://images.printify.com/api/catalog/6a2bc48002dd4b041907b933?s=520"
    ],
    "specialty": true,
    "blueprintId": 10665
  },
  {
    "category": "Mouse Pads",
    "title": "LED Gaming Mouse Pad",
    "description": "Extended personalized mouse pad with LED-lit edging, available in multiple sizes. Supplier ships from China.",
    "options": [
      "Four sizes"
    ],
    "images": [
      "https://images.printify.com/api/catalog/66d1bbb668d01e40720ffd05?s=520"
    ],
    "specialty": true,
    "blueprintId": 969
  },
  {
    "category": "Ornaments",
    "title": "Two-Sided Ceramic Ornament",
    "description": "Make a ceramic holiday keepsake with your favorite photo, drawing, or message on both sides. Includes a gold hanging cord.",
    "options": [
      "Circle / One size",
      "Heart / One size",
      "Oval / One size",
      "Star / One size"
    ],
    "images": [
      "https://images.printify.com/api/catalog/67af3084f37afede890d2fc2?s=520"
    ],
    "specialty": true,
    "blueprintId": 1599
  }
];
