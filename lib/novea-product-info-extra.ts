/**
 * Customer-facing descriptions for products whose catalog text was internal
 * (supplier/pricing review notes) or missing. Facts here come only from the
 * existing catalog descriptions and product titles; nothing is invented.
 */
import type {ShopperInfo} from "./novea-product-info";

const s=(summary:string,material:string|null=null,features:string[]=[],note:string|null=null):ShopperInfo=>
  ({summary,material,features,note});

const PHONE="Pick your phone model from the available options.";
const KIDS="Choose from the available sizes and colors.";

export const EXTRA_INFO:Record<string,ShopperInfo>={
  // Journals, posters
  "Hardcover Journal":s("A matte hardcover journal with lined pages and your photo, artwork or name on the cover.",null,["Lined pages","Matte personalized cover"]),
  "Spiral Notebook":s("A ruled spiral notebook with your photo, drawing or text on the front cover.",null,["Ruled pages","Spiral binding"]),
  "Gloss Poster":s("A glossy poster that makes your artwork, photos and digital designs shine.",null,["Glossy finish"]),

  // Candles
  "Scented Soy Candle":s("A 9 oz scented soy candle with your design on the front label.","Soy wax",["9 oz","Personalized front label","Assembled in the USA"]),
  "Amber Jar Candle":s("A soy candle in an amber glass jar with your design on the front label.","Soy wax, amber glass",["Personalized front label"]),
  "Black Lid Soy Candle":s("A small amber jar soy candle with a black lid and your personalized label.","Soy wax, amber glass",["Black lid","Personalized label"]),
  "Coconut Apricot Candle":s("A coconut-apricot wax candle with your design on the front label.","Coconut-apricot wax",["Personalized front label"]),
  "White Lid Soy Candle":s("A glass soy candle with a white lid and your personalized front label.","Soy wax, glass",["White lid","Personalized front label"]),
  "Frosted Glass Candle":s("A candle in frosted glass with your design printed on the label.","Frosted glass",["Personalized printed label"]),
  "Large Soy Candle":s("A larger soy candle with a tall front label for your design.","Soy wax",["Tall printed front label"]),
  "Tin Candle":s("A compact travel-friendly tin candle with your design printed on the front.","Metal tin",["Horizontal front print"]),
  "Glass Jar Candle":s("An 11 oz clear glass candle with your design on the front label.","Clear glass",["11 oz","Personalized front label"]),
  "Soy Wax Jar Candle":s("A soy wax candle in a clear jar with your design on the front label.","Soy wax, clear glass",["Personalized front label"]),
  "Full-Glass Scented Candle":s("An 11 oz scented glass candle with a wide front design area.","Glass",["11 oz","Scented","Wide printed design"]),

  // Puzzles
  "Kids' Puzzle, 30 Pieces":s("An easy 30-piece jigsaw with large, rounded pieces — great for little hands.",null,["30 pieces","Large rounded pieces"]),
  "Boxed Puzzle, 120–500 Pieces":s("A personalized jigsaw puzzle that comes in a picture box.",null,["Choose 120, 252 or 500 pieces","Picture box included"]),
  "Jigsaw Puzzle with Tin":s("A personalized jigsaw puzzle stored in a reusable metal tin.","Metal tin",["Several piece counts available","Reusable tin"]),

  // Stickers
  "Die-Cut Vinyl Stickers":s("Matte vinyl stickers cut to the exact shape of your artwork.","Vinyl",["Water-resistant","Matte finish","Cut to shape"]),
  "Kiss-Cut Vinyl Decals":s("Removable vinyl decals that peel easily from a bordered backing.","Vinyl",["Water-resistant","Removable"]),
  "Holographic Die-Cut Stickers":s("Rainbow-shimmer vinyl stickers cut around your design.","Holographic vinyl",["Cut to shape","Rainbow finish"]),
  "Bumper Stickers":s("Durable matte bumper decals built to handle the weather.","Vinyl",["Weather-resistant","Matte finish"]),
  "Square Vinyl Stickers":s("Classic glossy square stickers for indoor use.","Vinyl",["Glossy finish"],"Indoor use only — not waterproof."),
  "Round Stickers, Indoor/Outdoor":s("Round laminated vinyl stickers made for indoor and outdoor use.","Laminated vinyl",["Indoor/outdoor","One sticker per pack"]),
  "Square Stickers, Indoor/Outdoor":s("Square laminated vinyl stickers made for indoor and outdoor use.","Laminated vinyl",["Water-resistant","Scratch-resistant"]),

  // Totes & bags
  "All-Over-Print Tote Bag":s("A tote printed edge to edge with your design.",null,["Full-surface print","Choice of sizes and handle colors"]),
  "Two-Tone Cotton Canvas Tote":s("A cotton canvas tote with contrasting straps and base.","Cotton canvas",["Two-tone design"]),
  "Weekender Tote Bag":s("A roomy weekender tote with space for your custom design.",null,["Large size"]),
  "Promotional Tote":s("An affordable cotton tote for your artwork or a short personal message.","Cotton",["Variety of colors"]),
  "Large Eco Tote":s("A larger reusable cotton tote, ready for your custom print.","Cotton",["Reusable","Large size"]),
  "Clear Stadium Tote":s("A clear stadium-style bag with space for your design.",null,["Clear body","Printable area"]),
  "Adjustable Tote Bag (AOP)":s("An all-over-print tote with an adjustable strap and an inside zip pocket.",null,["Adjustable strap","Lined","Interior zippered pocket"]),
  "Canvas Lunch Bag With Strap":s("A small canvas lunch bag with a carry strap and your design.","Canvas",["Carry strap"]),

  // Magnets, accessories
  "Car Magnets":s("Durable personalized car magnets with a vinyl backing.",null,["Vinyl-backed"]),
  "Bottle Opener":s("A magnetic bottle opener shaped like a bottle cap, with your design on the face.",null,["Magnetic","Personalized face"]),
  "Sublimation Socks":s("Colorful socks printed with your artwork.",null,["Three sizes"]),
  "Classic Dad Cap":s("A six-panel cotton dad cap with an adjustable strap and your full-color design.","Cotton",["Six panels","Adjustable strap","Full-color print"]),
  "Accessory Pouch w T-bottom":s("A zip-top pouch with a stand-up base and colorful all-over print.",null,["Zip top","Stand-up base","Two sizes"]),
  "Custom Pin Buttons":s("Glossy metal pin-back buttons with your design.","Metal",["Glossy finish","Pin back"]),
  "Cushioned Crew Socks":s("Cushioned crew socks printed with your artwork.",null,["One size","Cushioned"]),
  "Poker Playing Cards":s("A personalized 52-card poker deck with your artwork on the backs.",null,["52 cards plus two jokers","Clear acrylic box"]),
  "Kitchen Apron":s("A white, adjustable bib apron with a large front area for your artwork.",null,["One size","Adjustable","No pockets — full print area"]),
  "Full-Length Apron":s("An adjustable full-length apron with pockets, personalized with your design.",null,["One size","Two front pockets plus a pen pocket","Black, Red, Khaki, Hunter, Faded Blue, Navy or White"]),
  "Waist Apron with Pockets":s("A waist-length apron with a three-section front pocket.",null,["One size","Black, Red, Natural, Royal or Navy"]),

  // Gift wrap
  "Gift Wrap Papers":s("Personalized wrapping paper in matte or satin finish.","100% paper",["30×20, 30×72 or 30×144 inches","Water- and scratch-resistant","Recyclable, no shrink wrap"]),
  "Wrapping Papers":s("Personalized wrapping paper on 90 gsm fine-art paper, matte or glossy.","90 gsm fine-art paper",["30×36, 30×72 or 30×180 inches","Ships rolled"],"Keep key artwork away from the edges; width can vary by up to ½ inch."),
  "Paper Gift Bag":s("A paper gift bag with your artwork or a name.","Paper"),
  "Ribbon":s("Custom-printed ribbon for gifts and celebrations."),

  // Phone & tablet
  "PU Leather Wallet (MagSafe Compatible)":s("A MagSafe-compatible faux-leather wallet that holds up to two cards.","Faux leather",["MagSafe compatible","Holds up to 2 cards"]),
  "Mobile Display Stand for Smartphones":s("A personalized phone stand for hands-free viewing at your desk."),
  "Phone Grip":s("A collapsible phone grip and kickstand with your design on top.",null,["Collapsible","Built-in kickstand"]),
  "ClickIt Phone Stand":s("A personalized phone stand that attaches to a compatible phone or case."),
  "Tablet Folio Case":s("A custom-printed folio cover for your tablet.",null,["Several tablet models"]),
  "Slim Phone Cases":s("A slim, lightweight phone case with your design.",null,[PHONE]),
  "Tough Phone Cases":s("A protective tough phone case with your design.",null,[PHONE]),
  "Tough Cases":s("A protective tough phone case with your design.",null,[PHONE]),
  "Phone Case With Card Holder":s("A personalized phone case with a built-in card holder.",null,[PHONE]),
  "Magnetic Clear Impact Cases":s("A clear, impact-resistant magnetic phone case with your design.",null,[PHONE]),
  "Tough Magnetic Cases":s("A tough magnetic phone case with your design.",null,[PHONE]),
  "Tough Magnetic Cases with Camera Protection":s("A tough magnetic phone case with extra camera protection.",null,[PHONE]),
  "Flexi Cases":s("A flexible phone case with your design.",null,[PHONE]),
  "Flip Cases":s("A flip-cover phone case personalized with your design.",null,[PHONE]),
  "Clear Cases":s("A clear phone case that shows off your design.",null,[PHONE]),
  "Snap Cases":s("A slim snap-on phone case with your design.",null,[PHONE]),
  "Eco-Friendly Phone Case":s("An eco-friendly phone case with your design.",null,[PHONE]),

  // Baby & kids
  "Youth Ultra Cotton Tee":s("A cotton kids' tee personalized with your design.",null,[KIDS]),
  "Youth Tie-Dye Tee":s("A fun tie-dye kids' tee with your design.",null,[KIDS]),
  "Heavyweight Color Blast Youth T-Shirt":s("A heavyweight kids' tee with a bold color-blast look and your design.",null,[KIDS]),
  "Youth Light Cotton Tee":s("A light cotton kids' tee personalized with your design.",null,[KIDS]),
  "Youth Long Sleeve Competitor Tee":s("A long-sleeve performance tee for kids with your design.",null,[KIDS]),
  "Youth Jersey Long Sleeve Tee":s("A soft jersey long-sleeve tee for kids with your design.",null,[KIDS]),
  "Youth DryBlend T-Shirt":s("A kids' DryBlend tee personalized with your design.",null,[KIDS]),
  "Youth Midweight Printed Hoodie":s("A midweight kids' hoodie with full-color printed artwork.",null,[KIDS,"Full-color print"]),
  "Toddler Pullover Fleece Hoodie":s("A cozy fleece pullover hoodie for toddlers with your design.",null,[KIDS]),
  "Toddler T-Shirt":s("A toddler tee personalized with your design.",null,[KIDS]),
  "Toddler Long Sleeve Tee":s("A long-sleeve toddler tee with your design.",null,[KIDS]),
  "Toddler Sweatshirt":s("A cozy toddler sweatshirt with your design.",null,[KIDS]),
  "Infant Baby Rib Bodysuit":s("A soft ribbed baby bodysuit with your design.",null,[KIDS]),
  "Infant Jersey One Piece":s("A jersey one-piece for babies with your design.",null,[KIDS]),

  // Clothing
  "Unisex Three-Quarter Sleeve Raglan Shirt":s("A unisex ¾-sleeve raglan shirt with your design.",null,[KIDS]),
  "Women's Core Cotton Tank Top":s("A women's cotton tank top personalized with your design.","Cotton",[KIDS]),
  "Women's Perfect Tri Long Sleeve Hoodie":s("A women's lightweight long-sleeve hoodie with your design.",null,[KIDS]),
};
