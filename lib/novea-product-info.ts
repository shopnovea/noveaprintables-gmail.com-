/** NOVÉA shopper-facing facts derived from original catalog descriptions. */
export type ShopperInfo={summary:string;material:string|null;features:string[];note:string|null};
import {EXTRA_INFO} from "./novea-product-info-extra";
const INFO:Record<string,ShopperInfo>={
  "Soapstone Car Coaster": {
    "summary": "Absorbent customized coasters for car cup holders.",
    "material": "Soapstone",
    "features": [
      "Helps absorb drink moisture",
      "Choose an available pack quantity"
    ],
    "note": null
  },
  "Ceramic Coaster": {
    "summary": "Glossy coasters that protect surfaces from hot or cold drinks.",
    "material": "Ceramic with cork backing",
    "features": [
      "Available in round and square shapes",
      "Wipe-clean surface"
    ],
    "note": null
  },
  "Cork Back Coaster": {
    "summary": "Glossy custom coaster with a non-slip cork base.",
    "material": "Coated hardboard with cork",
    "features": [
      "Choose round or square"
    ],
    "note": null
  },
  "Corkwood Coaster Set": {
    "summary": "Set of four personalized coasters with glossy tops.",
    "material": "Cork-backed coaster",
    "features": [
      "Four coasters per set"
    ],
    "note": null
  },
  "Hardboard Coasters with Cork Bottom (Set of 4)": {
    "summary": "Matching set of four personalized drink coasters.",
    "material": "Hardboard with cork base",
    "features": [
      "Four coasters",
      "Glossy finish"
    ],
    "note": null
  },
  "Acrylic Keychain": {
    "summary": "Lightweight custom keychain for your artwork or a photo.",
    "material": "Acrylic",
    "features": [
      "Circle, square and heart options"
    ],
    "note": null
  },
  "Heart Keychain": {
    "summary": "Personalized engraved heart keychain.",
    "material": "Stainless steel",
    "features": [
      "Add a name, word or date"
    ],
    "note": "Engraving is not full-color printing."
  },
  "Keyring Tag": {
    "summary": "Custom tag for keys or a bag.",
    "material": "Acrylic plate with TPU cover",
    "features": [
      "Metal hardware fittings"
    ],
    "note": null
  },
  "Rectangle Photo Keyring": {
    "summary": "Rectangular personalized photo keyring.",
    "material": null,
    "features": [
      "Swivel attachment",
      "Glossy silver-tone option"
    ],
    "note": null
  },
  "Round Stainless Steel Keychain": {
    "summary": "Smooth, compact round keychain for daily use.",
    "material": "Stainless steel",
    "features": [
      "Round design"
    ],
    "note": null
  },
  "Square Keychain": {
    "summary": "Transparent custom keychain for a favorite image.",
    "material": "Clear acrylic",
    "features": [
      "Square shape"
    ],
    "note": null
  },
  "Magnets": {
    "summary": "Display your custom photo or design on magnetic surfaces.",
    "material": null,
    "features": [
      "Choose from several sizes"
    ],
    "note": null
  },
  "Personalized Mouse Pad": {
    "summary": "Personalized mouse pad for your desk.",
    "material": null,
    "features": [
      "9 × 8 inch rectangular pad"
    ],
    "note": null
  },
  "Acrylic Ornament with Ribbon": {
    "summary": "A personalized round holiday ornament.",
    "material": "Acrylic",
    "features": [
      "Includes hanging ribbon"
    ],
    "note": null
  },
  "Aluminum Ornaments, 1pc": {
    "summary": "Personalized ornament with a brushed metal back.",
    "material": "Aluminum",
    "features": [
      "Square or rectangle",
      "Red hanging ribbon"
    ],
    "note": "Print is on the front only."
  },
  "Ceramic Ornament, 1-Pack": {
    "summary": "One personalized oval ceramic ornament.",
    "material": "Ceramic",
    "features": [
      "Oval shape",
      "One piece"
    ],
    "note": "Very small text and fine detail can appear blurry."
  },
  "Ceramic Ornament, 4 Shapes": {
    "summary": "Choose one personalized ceramic ornament shape.",
    "material": "Ceramic",
    "features": [
      "Heart, star, snowflake or circle",
      "One selected ornament, not a set of four"
    ],
    "note": null
  },
  "Glass Ornaments": {
    "summary": "Glass ornament with beveling and a gold ribbon.",
    "material": "100% glass",
    "features": [
      "3.5-inch round ornament",
      "Pack sizes 1, 5, 10, 25 or 50",
      "Single ornament comes gift-boxed; packs do not"
    ],
    "note": "Printed artwork may be slightly translucent; darker colors reproduce best."
  },
  "Wooden Ornaments": {
    "summary": "Rustic personalized wooden decoration.",
    "material": "Wood",
    "features": [
      "Red hanging ribbon",
      "Magnetic backing",
      "Six available shapes"
    ],
    "note": "Natural wood grain and color will vary."
  },
  "Puzzle (110, 252, 520, 1014-piece)": {
    "summary": "Make a personalized jigsaw puzzle from your artwork.",
    "material": "Laminated chipboard",
    "features": [
      "Glossy finish",
      "Reference image included",
      "Four piece counts and two orientations"
    ],
    "note": null
  },
  "Kiss-Cut Stickers": {
    "summary": "Personalized stickers that peel from the backing.",
    "material": null,
    "features": [
      "Transparent and white finishes",
      "Multiple available sizes"
    ],
    "note": "Cut lines may differ slightly from the preview."
  },
  "Cotton Canvas Tote": {
    "summary": "Roomy durable cotton tote for daily essentials.",
    "material": "100% cotton canvas",
    "features": [
      "13 H × 16 W × 3.5 D inches",
      "Gusseted bottom",
      "Fabric handles"
    ],
    "note": "Not intended for children ages 12 and under."
  },
  "Cotton Canvas Tote Bag": {
    "summary": "Everyday canvas tote customized with your design.",
    "material": "100% cotton canvas",
    "features": [
      "15 × 16 inches",
      "20-inch handles"
    ],
    "note": null
  },
  "Large Cotton Canvas Tote": {
    "summary": "Extra-roomy tote with inside and outside pockets.",
    "material": "100% cotton canvas",
    "features": [
      "16.5 H × 14 W × 7.5 D inches",
      "Reinforced handles and pockets"
    ],
    "note": "Not intended for children ages 12 and under."
  },
  "Medium Cotton Canvas Tote": {
    "summary": "Versatile everyday tote with pockets.",
    "material": "100% cotton canvas",
    "features": [
      "13.25 H × 12 W × 6.25 D inches",
      "Reinforced handles and pockets"
    ],
    "note": "Not intended for children ages 12 and under."
  },
  "Porcelain Square Magnet": {
    "summary": "Glossy personalized small refrigerator magnet.",
    "material": "Porcelain",
    "features": [
      "2 × 2 inches",
      "Magnetic back"
    ],
    "note": null
  },
  "Die-Cut Magnet": {
    "summary": "Flexible custom-shaped magnet.",
    "material": "Vinyl",
    "features": [
      "Black backing",
      "Five sizes",
      "Suitable for outdoor use"
    ],
    "note": "Finished cut line can differ slightly from preview."
  },
  "Custom Shape Magnet": {
    "summary": "Custom die-cut magnet with a white border.",
    "material": "Vinyl",
    "features": [
      "Black magnetic backing",
      "Multiple sizes"
    ],
    "note": "Finished cut line can differ slightly from preview."
  },
  "Classic Crew Neck": {
    "summary": "Classic comfortable crew-neck T-shirt.",
    "material": "Cotton; fabric blends vary by color",
    "features": [
      "Classic fit",
      "Tear-away label"
    ],
    "note": "White fabric may appear slightly off-white."
  },
  "Premium Crew Neck": {
    "summary": "Soft, lightweight unisex jersey T-shirt.",
    "material": "Cotton; blends vary by color",
    "features": [
      "Retail fit",
      "Ribbed collar",
      "Tear-away label"
    ],
    "note": null
  },
  "Premium V-Neck": {
    "summary": "Lightweight everyday V-neck T-shirt.",
    "material": "Cotton; blends vary by color",
    "features": [
      "V-neckline",
      "Retail fit",
      "Tear-away label"
    ],
    "note": null
  },
  "Classic Women's V-Neck": {
    "summary": "Semi-fitted classic V-neck T-shirt.",
    "material": "Cotton; composition may vary by color",
    "features": [
      "Midweight fabric",
      "Semi-fitted",
      "Tear-away label"
    ],
    "note": "White fabric may appear slightly off-white."
  },
  "Double-Sided Metal Ornaments": {
    "summary": "Glossy ornament with artwork on both sides.",
    "material": "Aluminum",
    "features": [
      "Red hanging ribbon",
      "Multiple festive shapes"
    ],
    "note": "Each selection contains ONE glossy white aluminum ornament plus a separate red hanging ribbon. The same artwork prints on both sides. Optional white gift packaging is an upgrade; it does not add another ornament. Wipe clean with a soft, damp cloth."
  },
  "Engraved Leatherette Ornament": {
    "summary": "Textured engraved keepsake.",
    "material": "Faux leather",
    "features": [
      "Multiple colors and shapes",
      "Great for names or simple graphics"
    ],
    "note": "Laser engraving is not full-color photo printing."
  },
  "Crystal Glass Ornament — Engraved": {
    "summary": "Crystal glass ornament with engraved personalization.",
    "material": "Crystal glass",
    "features": [
      "Circle or heart shape",
      "Frosted engraved finish"
    ],
    "note": "Engraving is best for names and simple designs, not full-color images."
  },
  "Pewter Snowflake Photo Ornament": {
    "summary": "Snowflake keepsake with your photo at the center.",
    "material": "Silver-tone pewter",
    "features": [
      "Circular photo insert"
    ],
    "note": null
  },
  "Classic Christmas Ball Ornament": {
    "summary": "Festive hanging decoration with your custom image.",
    "material": null,
    "features": [
      "Hanging ribbon",
      "Holiday-themed shape options"
    ],
    "note": null
  },
  "Personalized Sled Ornament": {
    "summary": "Little sled keepsake with a custom image panel.",
    "material": null,
    "features": [
      "Red runners",
      "Multiple pack sizes"
    ],
    "note": null
  },
  "Crystal Glass Ornament": {
    "summary": "Clear custom glass ornament with a ribbon.",
    "material": "Crystal glass",
    "features": [
      "Round and heart shapes",
      "Red ribbon"
    ],
    "note": "Artwork prints on one side."
  },
  "Custom Shaped Ornament": {
    "summary": "Clear custom-shaped hanging ornament.",
    "material": "Acrylic",
    "features": [
      "Gold ribbon"
    ],
    "note": "Artwork prints on one side."
  },
  "Custom Cut Acrylic Ornament": {
    "summary": "Personalized clear acrylic ornament.",
    "material": "Acrylic",
    "features": [
      "Approx. 3 × 3 inches",
      "Red ribbon"
    ],
    "note": "Artwork prints on one side."
  },
  "Gaming Mouse Pad": {
    "summary": "Custom gaming pad with a grippy underside.",
    "material": null,
    "features": [
      "9 × 7 inches",
      "Black stitched edges",
      "Non-slip backing"
    ],
    "note": null
  },
  "Non-Slip Gaming Mouse Pad": {
    "summary": "Smooth printable mouse pad that stays in place.",
    "material": null,
    "features": [
      "9.5 × 8 inches",
      "Grippy underside"
    ],
    "note": null
  },
  "Desk Mat": {
    "summary": "Wide customizable mat for a larger workspace.",
    "material": "Neoprene",
    "features": [
      "Non-slip underside",
      "Multiple available sizes"
    ],
    "note": null
  },
  "Stitched Edge Desk Mat": {
    "summary": "Personalized desk mat with size and edge choices.",
    "material": null,
    "features": [
      "Rubber backing",
      "Multiple sizes and edge finishes"
    ],
    "note": null
  },
  "LED Gaming Mouse Pad": {
    "summary": "Extended desk pad with illuminated trim.",
    "material": null,
    "features": [
      "LED-lit edging",
      "Multiple sizes"
    ],
    "note": null
  },
  "Two-Sided Ceramic Ornament": {
    "summary": "Personalized ceramic ornament with vibrant artwork on both sides.",
    "material": "100% ceramic",
    "features": [
      "Choose circle, heart, oval, or star",
      "Gold hanging cord included",
      "One ornament per selected shape",
      "Fade-resistant dye-sublimation printing"
    ],
    "note": "The SAME approved artwork prints on the front and the back. Clean by wiping with a soft, damp cloth."
  }
};
export function shopperInfo(title:string):ShopperInfo|null{return INFO[title]??EXTRA_INFO[title]??null;}
export function includedProduct(title:string,option:string){
  if(title==="Corkwood Coaster Set"||title==="Hardboard Coasters with Cork Bottom (Set of 4)")return "4 coasters";
  if(title==="Ceramic Ornament, 4 Shapes")return "1 ornament in the chosen shape";
  const m=option.match(/(\d+)\s*(?:pcs?|pieces?)\b/i);
  if(m){const n=Number(m[1]);if(n>0&&n<1000)return n+" "+(/ornament/i.test(title)?"ornament":/coaster/i.test(title)?"coaster":"item")+(n===1?"":"s");}
  if(/Ornament/.test(title))return "1 ornament";
  if(/Puzzle/.test(title))return "1 puzzle";
  if(/Mouse Pad|Desk Mat/.test(title))return "1 mouse pad or desk mat";
  if(/Tote/.test(title))return "1 bag";
  if(/Neck/.test(title))return "1 T-shirt";
  if(/Keychain|Keyring/.test(title))return "1 keychain";
  if(/Magnet/.test(title))return "1 magnet";
  return "Your selected option";
}
