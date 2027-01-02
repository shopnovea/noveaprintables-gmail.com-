"use client";

import { noFirstOrderDiscount } from "../../../../lib/business-info";
import { useEffect, useLayoutEffect, useRef, useState, Fragment } from "react";
import { loadPulledDesigns, type PulledDesign } from "../../../../lib/pulled-designs";
import { betterNamed, designGroup, designLabel, DESIGN_GROUPS, samePicture } from "../../../../lib/pulled-labels";
import { CLIP_ART } from "../../../../lib/clip-art";
import type { PointerEvent } from "react";
import Link from "next/link";
import { DELIVERY } from "../../../../lib/business-info";
import ColorPicture,{type ColorResult,blankSpotsWhite} from "../../ColorPicture";
import SplitOptionPicker from "../SplitOptionPicker";
import {colorNameRgb} from "../../../../lib/color-names";
import {COLORING_DESIGNS} from "../../../../lib/coloring-designs";
import {trackStudioActivity} from "../../../../lib/studio-activity";
import { supplierPhotoForOption } from "../supplierPhoto";
import SupplierPhotoDisplay from "../SupplierPhotoDisplay";
import { photoForSelectedProduct } from "../photoForSelectedProduct";
import PrintifyShirtPreview from "../PrintifyShirtPreview";
import ProductArtworkPreview from "../ProductArtworkPreview";
import {usePrintifyGallery} from "../usePrintifyGallery";
import PuzzlePrintLayout, {puzzleDetails} from "../PuzzlePrintLayout";

import { productPhotoGalleries } from "../productPhotoGalleries";
import { selectedColor,colorSwatchColor } from "../productSelectionColor";

import { supabase } from "../../../../lib/supabase";
import { uploadApprovedPrintArtwork } from "../../../../lib/upload-approved-print-artwork";
import { addToCart, designThumbnail, removeCartItemByKey, readCart, cartCount, CART_EVENT } from "../../../../lib/cart-store";
import { LARGE_ARTWORK_LIMIT } from "../../../../lib/artwork-limits";
import {SPECIALTY_EDITOR_OPTIONS} from "../../../../lib/specialty-editor-options";
import {SPECIALTY_SALE_OPTIONS} from "../../../../lib/specialty-sale-data";
import {EXPANSION_EDITOR_OPTIONS,EXPANSION_SELLABLE_OPTIONS} from "../../../../lib/expansion-sellable-options";
import {NEXT_SCREEN_11_CANDIDATES} from "../../../../lib/next-screen-11-candidates";
import {NEXT_SCREEN_11_EDITOR_OPTIONS} from "../../../../lib/next-screen-11-editor";
import {NEW_APRON_EDITOR_OPTIONS} from "../../../../lib/new-apron-editor";
import {QUOTED_ACCESSORY_EDITOR_OPTIONS} from "../../../../lib/quoted-accessory-editor";
import {NEW_EIGHT_CANDIDATES} from "../../../../lib/new-eight-candidates";
import {FINAL_SIX_OPTIONS} from "../../../../lib/final-six-options";
import {FINAL_SIX_EDITOR_OPTIONS} from "../../../../lib/final-six-editor";
import {PHONE_CASE_OPTIONS} from "../../../../lib/phone-case-options";
import {PHONE_CASE_EDITOR_OPTIONS} from "../../../../lib/phone-case-editor";
import {BABY_KIDS_SALE_OPTIONS} from "../../../../lib/baby-kids-sale-options";
import {parseBabyKidsSizeColor,compareBabyKidsSizes} from "../../../../lib/baby-kids-option-label";
import {SELECTED_NEW_ARRIVALS} from "../../../../lib/selected-new-arrivals";
import {SIMPLE_PROFIT_MAKERS,SIMPLE_PROFIT_MAKER_EDITOR_OPTIONS} from "../../../../lib/simple-profit-makers";
import {customerProductName} from "../../../../lib/customer-product-name";
import {displayPrices} from "../../../../lib/catalog-display-prices";
import {readLocalDesign,writeLocalDesign} from "../../../../lib/local-design-backup";
import RealOrnamentPhoto,{hasRealOrnamentPhoto} from "../RealOrnamentPhoto";
const newSpecialtyIds=new Set([
 ...SPECIALTY_SALE_OPTIONS.map(x=>String(x.variantId)),
 ...EXPANSION_SELLABLE_OPTIONS.map(x=>String(x.variantId)),
 ...NEXT_SCREEN_11_CANDIDATES.map(x=>String(x.variantId)),
 ...NEW_APRON_EDITOR_OPTIONS.map(x=>x.id),
 ...QUOTED_ACCESSORY_EDITOR_OPTIONS.map(x=>x.id),
 ...FINAL_SIX_OPTIONS.map(x=>String(x.variantId)),
 ...PHONE_CASE_OPTIONS.map(x=>String(x.variantId)),
 ...BABY_KIDS_SALE_OPTIONS.map(x=>String(x.variantId)),
 ...SIMPLE_PROFIT_MAKER_EDITOR_OPTIONS.map(item=>item.id)
]);

const catalog = [{"id": "71689", "name": "Cork Back Coaster", "option": "Square / 3.75\" × 3.75\" / Cork", "width": 1200, "height": 1200, "position": "front", "referenceImage": "https://images.printify.com/66d5c1b8b827aa477403b425"}, {"id": "74633", "name": "Cork Back Coaster", "option": "Round / 4\" x 4\" / Cork", "width": 1320, "height": 1320, "position": "front", "referenceImage": "https://images.printify.com/66d5c1b8b827aa477403b425"}, {"id": "72872", "name": "Corkwood Coaster Set", "option": "Cork / 3.75\" × 3.75\" / Square", "width": 1169, "height": 1169, "position": "front", "referenceImage": "https://images.printify.com/66d5c89cb049b2ee3c0d24d2"}, {"id": "109346", "name": "Ceramic Coaster", "option": "Round / One size", "width": 1260, "height": 1260, "position": "front", "referenceImage": "https://images.printify.com/67b588ff55ca648c57075657"}, {"id": "109347", "name": "Ceramic Coaster", "option": "Square / One size", "width": 1260, "height": 1260, "position": "front", "referenceImage": "https://images.printify.com/67b588ff55ca648c57075657"}, {"id": "118108", "name": "Coaster", "option": "3.5\" × 3.5\" / Square", "width": 1087, "height": 1087, "position": "front", "referenceImage": ""}, {"id": "149519", "name": "Hardboard Coasters with Cork Bottom (Set of 4)", "option": "4\" × 4\"", "width": 1238, "height": 1238, "position": "front", "referenceImage": "https://images.printify.com/6926ee8af42877a909081142"}, {"id": "72762", "name": "Keyring Tag", "option": "One size / Grey", "width": 555, "height": 555, "position": "front", "referenceImage": "https://images.printify.com/66d7055b7b85a683d0046032"}, {"id": "74997", "name": "Rectangle Photo Keyring", "option": "One size / Glossy / Silver", "width": 274, "height": 394, "position": "front", "referenceImage": "https://images.printify.com/66cd86f54181707e4b07b7e2"}, {"id": "147910", "name": "Heart Keychain", "option": "One size / Stainless Steel", "width": 1528, "height": 1496, "position": "front", "referenceImage": "https://images.printify.com/68efaade90f2eee2850c1ce2"}, {"id": "148390", "name": "Square Keychain", "option": "One size / Transparent", "width": 2165, "height": 2165, "position": "front", "referenceImage": "https://images.printify.com/68fa211abc0935fe31065ca2"}, {"id": "149194", "name": "Round Stainless Steel Keychain", "option": "Silver / One size", "width": 1240, "height": 1240, "position": "front", "referenceImage": "https://images.printify.com/6926e868af34346b3c042bf2"}, {"id": "243784", "name": "Acrylic Keychain", "option": "Circle / One size", "width": 639, "height": 639, "position": "front", "referenceImage": "https://images.printify.com/6ae0868d8e650da769077882"}, {"id": "243785", "name": "Acrylic Keychain", "option": "Square / One size", "width": 675, "height": 675, "position": "front", "referenceImage": "https://images.printify.com/6ae0868d8e650da769077882"}, {"id": "243786", "name": "Acrylic Keychain", "option": "Heart / One size", "width": 639, "height": 639, "position": "front", "referenceImage": "https://images.printify.com/6ae0868d8e650da769077882"}, {"id": "68983", "name": "Ceramic Ornament, 4 Shapes", "option": "Star / One Size", "width": 1043, "height": 996, "position": "front", "referenceImage": "https://images.printify.com/66dadb61a9991ba7c400ab41"}, {"id": "69370", "name": "Ceramic Ornament, 4 Shapes", "option": "Circle / One Size", "width": 954, "height": 954, "position": "front", "referenceImage": "https://images.printify.com/66dadb61a9991ba7c400ab41"}, {"id": "74403", "name": "Ceramic Ornament, 4 Shapes", "option": "Heart / One Size", "width": 978, "height": 972, "position": "front", "referenceImage": "https://images.printify.com/66dadb61a9991ba7c400ab41"}, {"id": "74404", "name": "Ceramic Ornament, 4 Shapes", "option": "Snowflake / One Size", "width": 866, "height": 960, "position": "front", "referenceImage": "https://images.printify.com/66dadb61a9991ba7c400ab41"}, {"id": "69368", "name": "Ceramic Ornament, 1-Pack", "option": "Circle / One Size", "width": 975, "height": 975, "position": "front", "referenceImage": "https://images.printify.com/66d6e0d0333cb662f000fa9c"}, {"id": "69369", "name": "Ceramic Ornament, 1-Pack", "option": "Oval / One Size", "width": 824, "height": 1108, "position": "front", "referenceImage": "https://images.printify.com/66d6e0d0333cb662f000fa9c"}, {"id": "72960", "name": "Wooden Ornaments", "option": "Christmas Stocking / One Size", "width": 1158, "height": 1874, "position": "front", "referenceImage": "https://images.printify.com/66d70a43650830a5b305c266"}, {"id": "72961", "name": "Wooden Ornaments", "option": "Heart / One Size", "width": 1098, "height": 1430, "position": "front", "referenceImage": "https://images.printify.com/66d70a43650830a5b305c266"}, {"id": "72962", "name": "Wooden Ornaments", "option": "Oval / One Size", "width": 1085, "height": 1545, "position": "front", "referenceImage": "https://images.printify.com/66d70a43650830a5b305c266"}, {"id": "72963", "name": "Wooden Ornaments", "option": "Tree / One Size", "width": 1149, "height": 1606, "position": "front", "referenceImage": "https://images.printify.com/66d70a43650830a5b305c266"}, {"id": "72964", "name": "Wooden Ornaments", "option": "Bell / One Size", "width": 1097, "height": 1299, "position": "front", "referenceImage": "https://images.printify.com/66d70a43650830a5b305c266"}, {"id": "72965", "name": "Wooden Ornaments", "option": "Star / One Size", "width": 1097, "height": 1214, "position": "front", "referenceImage": "https://images.printify.com/66d70a43650830a5b305c266"}, {"id": "76255", "name": "Aluminum Ornaments, 1pc", "option": "Rectangle / One Size", "width": 1276, "height": 957, "position": "front", "referenceImage": "https://images.printify.com/66e02343830151c5d5019f75"}, {"id": "76256", "name": "Aluminum Ornaments, 1pc", "option": "Square / One Size", "width": 998, "height": 998, "position": "front", "referenceImage": "https://images.printify.com/66e02343830151c5d5019f75"}, {"id": "99089", "name": "Acrylic Ornament with Ribbon", "option": "Round / One size", "width": 900, "height": 900, "position": "front", "referenceImage": "https://images.printify.com/66deb9cb32eb28611d0d7b02"}, {"id": "102659", "name": "Glass Ornaments", "option": "5 pcs / Round / One Size", "width": 1125, "height": 1125, "position": "front", "referenceImage": "https://images.printify.com/66ded1506388eb8fd40b7f7a"}, {"id": "102660", "name": "Glass Ornaments", "option": "10 pcs / Round / One Size", "width": 1125, "height": 1125, "position": "front", "referenceImage": "https://images.printify.com/66ded1506388eb8fd40b7f7a"}, {"id": "102661", "name": "Glass Ornaments", "option": "50 pcs / Round / One Size", "width": 1125, "height": 1125, "position": "front", "referenceImage": "https://images.printify.com/66ded1506388eb8fd40b7f7a"}, {"id": "102662", "name": "Glass Ornaments", "option": "25 pcs / Round / One Size", "width": 1125, "height": 1125, "position": "front", "referenceImage": "https://images.printify.com/66ded1506388eb8fd40b7f7a"}, {"id": "103042", "name": "Glass Ornaments", "option": "1 pc / Round / One Size", "width": 1125, "height": 1125, "position": "front", "referenceImage": "https://images.printify.com/66ded1506388eb8fd40b7f7a"}, {"id": "111948", "name": "Ceramic Ornaments, 1-Side Print", "option": "Circle / One size", "width": 886, "height": 886, "position": "front", "referenceImage": "https://images.printify.com/68ecd2ffac9e7e060f0c9ea3"}, {"id": "111949", "name": "Ceramic Ornaments, 1-Side Print", "option": "Heart / One size", "width": 945, "height": 886, "position": "front", "referenceImage": "https://images.printify.com/68ecd2ffac9e7e060f0c9ea3"}, {"id": "111950", "name": "Ceramic Ornaments, 1-Side Print", "option": "Oval / One size", "width": 720, "height": 1004, "position": "front", "referenceImage": "https://images.printify.com/68ecd2ffac9e7e060f0c9ea3"}, {"id": "111951", "name": "Ceramic Ornaments, 1-Side Print", "option": "Star / One size", "width": 961, "height": 921, "position": "front", "referenceImage": "https://images.printify.com/68ecd2ffac9e7e060f0c9ea3"}, {"id": "242348", "name": "Medium Cotton Canvas Tote", "option": "One size / Natural/ Black", "width": 1800, "height": 750, "position": "front_top_dtf", "referenceImage": "https://images.printify.com/69862be1bf7a31e174019f17"}, {"id": "242349", "name": "Medium Cotton Canvas Tote", "option": "One size / Natural/ Navy", "width": 1800, "height": 750, "position": "front_top_dtf", "referenceImage": "https://images.printify.com/69862be1bf7a31e174019f17"}, {"id": "242351", "name": "Medium Cotton Canvas Tote", "option": "One size / Natural/ True Royal", "width": 1800, "height": 750, "position": "front_top_dtf", "referenceImage": "https://images.printify.com/69862be1bf7a31e174019f17"}, {"id": "242352", "name": "Large Cotton Canvas Tote", "option": "One size / Natural/ Black", "width": 2400, "height": 2100, "position": "front_bottom_dtg", "referenceImage": "https://images.printify.com/69862be1002ca019c8066768"}, {"id": "242353", "name": "Large Cotton Canvas Tote", "option": "One size / Natural/ Navy", "width": 2400, "height": 2100, "position": "front_bottom_dtg", "referenceImage": "https://images.printify.com/69862be1002ca019c8066768"}, {"id": "242375", "name": "Cotton Canvas Tote", "option": "One size / Deep Black", "width": 2700, "height": 2100, "position": "front_dtf", "referenceImage": "https://images.printify.com/698640a6ff603960c60fec36"}, {"id": "242376", "name": "Cotton Canvas Tote", "option": "One size / Deep Red", "width": 2700, "height": 2100, "position": "front_dtf", "referenceImage": "https://images.printify.com/698640a6ff603960c60fec36"}, {"id": "242377", "name": "Cotton Canvas Tote", "option": "One size / Natural", "width": 2700, "height": 2100, "position": "front_dtf", "referenceImage": "https://images.printify.com/698640a6ff603960c60fec36"}, {"id": "242378", "name": "Cotton Canvas Tote", "option": "One size / River Blue Navy", "width": 2700, "height": 2100, "position": "front_dtf", "referenceImage": "https://images.printify.com/698640a6ff603960c60fec36"}, {"id": "242379", "name": "Cotton Canvas Tote", "option": "One size / Storm Grey", "width": 2700, "height": 2100, "position": "front_dtf", "referenceImage": "https://images.printify.com/698640a6ff603960c60fec36"}, {"id": "242380", "name": "Cotton Canvas Tote", "option": "One size / True Royal", "width": 2700, "height": 2100, "position": "front_dtf", "referenceImage": "https://images.printify.com/698640a6ff603960c60fec36"}, {"id": "105476", "name": "Soapstone Car Coaster", "option": "1 piece", "width": 1650, "height": 1650, "position": "front", "referenceImage": "https://images.printify.com/66c463ecd4c683fbcc07d272"}, {"id": "105477", "name": "Soapstone Car Coaster", "option": "2 pieces", "width": 1650, "height": 1650, "position": "front", "referenceImage": "https://images.printify.com/66c463ecd4c683fbcc07d272"}, {"id": "62034", "name": "Magnets", "option": "3 × 3 inches", "width": 832, "height": 832, "position": "front", "referenceImage": "https://images.printify.com/66cc5ea5bb8995f16f04c7a2"}, {"id": "62035", "name": "Magnets", "option": "4 × 4 inches", "width": 1113, "height": 1113, "position": "front", "referenceImage": "https://images.printify.com/66cc5ea5bb8995f16f04c7a2"}, {"id": "62036", "name": "Magnets", "option": "6 × 6 inches", "width": 1664, "height": 1664, "position": "front", "referenceImage": "https://images.printify.com/66cc5ea5bb8995f16f04c7a2"}, {"id": "87917", "name": "Puzzle", "option": "1014 vertical", "width": 5768, "height": 8700, "position": "front", "referenceImage": ""}, {"id": "87919", "name": "Puzzle", "option": "110 horizontal", "width": 3150, "height": 2550, "position": "front", "referenceImage": ""}, {"id": "87920", "name": "Puzzle", "option": "252 horizontal", "width": 4395, "height": 3450, "position": "front", "referenceImage": ""}, {"id": "87921", "name": "Puzzle", "option": "520 horizontal", "width": 6300, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "87922", "name": "Puzzle", "option": "1014 horizontal", "width": 8700, "height": 5768, "position": "front", "referenceImage": ""}, {"id": "87923", "name": "Puzzle", "option": "110 vertical", "width": 2550, "height": 3150, "position": "front", "referenceImage": ""}, {"id": "87924", "name": "Puzzle", "option": "252 vertical", "width": 3450, "height": 4395, "position": "front", "referenceImage": ""}, {"id": "87925", "name": "Puzzle", "option": "520 vertical", "width": 5100, "height": 6300, "position": "front", "referenceImage": ""}, {"id": "101409", "name": "Cotton Canvas Tote Bag", "option": "Natural / 15 × 16 inches", "width": 3000, "height": 3600, "position": "front", "referenceImage": "https://images.printify.com/66cdad7e4535d849640e155b"}, {"id": "45747", "name": "Kiss-Cut Stickers", "option": "2 × 2 inches / Transparent", "width": 559, "height": 559, "position": "front", "referenceImage": "https://images.printify.com/66c5e3b718c4f0cee80b1e52"}, {"id": "45748", "name": "Kiss-Cut Stickers", "option": "2 × 2 inches / White", "width": 559, "height": 559, "position": "front", "referenceImage": "https://images.printify.com/66c5e3b718c4f0cee80b1e52"}, {"id": "45749", "name": "Kiss-Cut Stickers", "option": "3 × 3 inches / Transparent", "width": 832, "height": 832, "position": "front", "referenceImage": "https://images.printify.com/66c5e3b718c4f0cee80b1e52"}, {"id": "45750", "name": "Kiss-Cut Stickers", "option": "3 × 3 inches / White", "width": 832, "height": 832, "position": "front", "referenceImage": "https://images.printify.com/66c5e3b718c4f0cee80b1e52"}, {"id": "45751", "name": "Kiss-Cut Stickers", "option": "4 × 4 inches / Transparent", "width": 1113, "height": 1113, "position": "front", "referenceImage": "https://images.printify.com/66c5e3b718c4f0cee80b1e52"}, {"id": "45752", "name": "Kiss-Cut Stickers", "option": "4 × 4 inches / White", "width": 1113, "height": 1113, "position": "front", "referenceImage": "https://images.printify.com/66c5e3b718c4f0cee80b1e52"}, {"id": "45753", "name": "Kiss-Cut Stickers", "option": "6 × 6 inches / Transparent", "width": 1664, "height": 1664, "position": "front", "referenceImage": "https://images.printify.com/66c5e3b718c4f0cee80b1e52"}, {"id": "45754", "name": "Kiss-Cut Stickers", "option": "6 × 6 inches / White", "width": 1664, "height": 1664, "position": "front", "referenceImage": "https://images.printify.com/66c5e3b718c4f0cee80b1e52"}, {"id": "71923", "name": "Mouse Pad", "option": "9 × 8 inches", "width": 2925, "height": 2502, "position": "front", "referenceImage": ""}, {"id": "74001", "name": "Porcelain Square Magnet", "option": "White / 2\" x 2\" / Square", "width": 676, "height": 676, "position": "front", "referenceImage": ""}, {"id": "76774", "name": "Die-Cut Magnet", "option": "2\" x 2\" / Die-Cut / 1 pc", "width": 600, "height": 600, "position": "front", "referenceImage": ""}, {"id": "76775", "name": "Die-Cut Magnet", "option": "3\" x 3\" / Die-Cut / 1 pc", "width": 900, "height": 900, "position": "front", "referenceImage": ""}, {"id": "76776", "name": "Die-Cut Magnet", "option": "4\" x 4\" / Die-Cut / 1 pc", "width": 1200, "height": 1200, "position": "front", "referenceImage": ""}, {"id": "76777", "name": "Die-Cut Magnet", "option": "5\" x 5\" / Die-Cut / 1 pc", "width": 1500, "height": 1500, "position": "front", "referenceImage": ""}, {"id": "76778", "name": "Die-Cut Magnet", "option": "6\" x 6\" / Die-Cut / 1 pc", "width": 1800, "height": 1800, "position": "front", "referenceImage": ""}, {"id": "109684", "name": "Custom Shape Magnet", "option": "2\" × 3.5\" / 1 pc", "width": 694, "height": 1144, "position": "front", "referenceImage": ""}, {"id": "109685", "name": "Custom Shape Magnet", "option": "2.7\" × 6\" / 1 pc", "width": 904, "height": 1894, "position": "front", "referenceImage": ""}, {"id": "109686", "name": "Custom Shape Magnet", "option": "3\" × 4\" / 1 pc", "width": 994, "height": 1294, "position": "front", "referenceImage": ""}, {"id": "109687", "name": "Custom Shape Magnet", "option": "4\" × 6\" / 1 pc", "width": 1294, "height": 1894, "position": "front", "referenceImage": ""}, {"id": "109688", "name": "Custom Shape Magnet", "option": "5.5\" × 3.5\" / 1 pc", "width": 1744, "height": 1144, "position": "front", "referenceImage": ""}, {"id": "109689", "name": "Custom Shape Magnet", "option": "4\" × 8\" / 1 pc", "width": 1294, "height": 2494, "position": "front", "referenceImage": ""}, {"id": "11866", "name": "Classic Crew Neck", "option": "L / Carolina Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11867", "name": "Classic Crew Neck", "option": "M / Carolina Blue", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11868", "name": "Classic Crew Neck", "option": "S / Carolina Blue", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11869", "name": "Classic Crew Neck", "option": "XL / Carolina Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11870", "name": "Classic Crew Neck", "option": "2XL / Carolina Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11871", "name": "Classic Crew Neck", "option": "3XL / Carolina Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11872", "name": "Classic Crew Neck", "option": "L / Charcoal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11873", "name": "Classic Crew Neck", "option": "M / Charcoal", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11874", "name": "Classic Crew Neck", "option": "S / Charcoal", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11875", "name": "Classic Crew Neck", "option": "XL / Charcoal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11876", "name": "Classic Crew Neck", "option": "2XL / Charcoal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11877", "name": "Classic Crew Neck", "option": "3XL / Charcoal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11878", "name": "Classic Crew Neck", "option": "L / Coral Silk", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11879", "name": "Classic Crew Neck", "option": "M / Coral Silk", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11880", "name": "Classic Crew Neck", "option": "S / Coral Silk", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11881", "name": "Classic Crew Neck", "option": "XL / Coral Silk", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11882", "name": "Classic Crew Neck", "option": "2XL / Coral Silk", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11883", "name": "Classic Crew Neck", "option": "3XL / Coral Silk", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11896", "name": "Classic Crew Neck", "option": "L / Dark Chocolate", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11897", "name": "Classic Crew Neck", "option": "M / Dark Chocolate", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11898", "name": "Classic Crew Neck", "option": "S / Dark Chocolate", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11899", "name": "Classic Crew Neck", "option": "XL / Dark Chocolate", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11900", "name": "Classic Crew Neck", "option": "2XL / Dark Chocolate", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11901", "name": "Classic Crew Neck", "option": "3XL / Dark Chocolate", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11902", "name": "Classic Crew Neck", "option": "L / Dark Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11903", "name": "Classic Crew Neck", "option": "M / Dark Heather", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11904", "name": "Classic Crew Neck", "option": "S / Dark Heather", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11905", "name": "Classic Crew Neck", "option": "XL / Dark Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11906", "name": "Classic Crew Neck", "option": "2XL / Dark Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11907", "name": "Classic Crew Neck", "option": "3XL / Dark Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11944", "name": "Classic Crew Neck", "option": "L / Heliconia", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11945", "name": "Classic Crew Neck", "option": "M / Heliconia", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11946", "name": "Classic Crew Neck", "option": "S / Heliconia", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11947", "name": "Classic Crew Neck", "option": "XL / Heliconia", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11948", "name": "Classic Crew Neck", "option": "2XL / Heliconia", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11949", "name": "Classic Crew Neck", "option": "3XL / Heliconia", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11950", "name": "Classic Crew Neck", "option": "L / Irish Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11951", "name": "Classic Crew Neck", "option": "M / Irish Green", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11952", "name": "Classic Crew Neck", "option": "S / Irish Green", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11953", "name": "Classic Crew Neck", "option": "XL / Irish Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11954", "name": "Classic Crew Neck", "option": "2XL / Irish Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11955", "name": "Classic Crew Neck", "option": "3XL / Irish Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11956", "name": "Classic Crew Neck", "option": "L / Light Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11957", "name": "Classic Crew Neck", "option": "M / Light Blue", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11958", "name": "Classic Crew Neck", "option": "S / Light Blue", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11959", "name": "Classic Crew Neck", "option": "XL / Light Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11960", "name": "Classic Crew Neck", "option": "2XL / Light Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11961", "name": "Classic Crew Neck", "option": "3XL / Light Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11962", "name": "Classic Crew Neck", "option": "L / Light Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11963", "name": "Classic Crew Neck", "option": "M / Light Pink", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11964", "name": "Classic Crew Neck", "option": "S / Light Pink", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11965", "name": "Classic Crew Neck", "option": "XL / Light Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11966", "name": "Classic Crew Neck", "option": "2XL / Light Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11967", "name": "Classic Crew Neck", "option": "3XL / Light Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11974", "name": "Classic Crew Neck", "option": "L / Maroon", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11975", "name": "Classic Crew Neck", "option": "M / Maroon", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11976", "name": "Classic Crew Neck", "option": "S / Maroon", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11977", "name": "Classic Crew Neck", "option": "XL / Maroon", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11978", "name": "Classic Crew Neck", "option": "2XL / Maroon", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11979", "name": "Classic Crew Neck", "option": "3XL / Maroon", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11980", "name": "Classic Crew Neck", "option": "L / Natural", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11981", "name": "Classic Crew Neck", "option": "M / Natural", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11982", "name": "Classic Crew Neck", "option": "S / Natural", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11983", "name": "Classic Crew Neck", "option": "XL / Natural", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11984", "name": "Classic Crew Neck", "option": "2XL / Natural", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11985", "name": "Classic Crew Neck", "option": "3XL / Natural", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11986", "name": "Classic Crew Neck", "option": "L / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11987", "name": "Classic Crew Neck", "option": "M / Navy", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "11988", "name": "Classic Crew Neck", "option": "S / Navy", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "11989", "name": "Classic Crew Neck", "option": "XL / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11990", "name": "Classic Crew Neck", "option": "2XL / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "11991", "name": "Classic Crew Neck", "option": "3XL / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12010", "name": "Classic Crew Neck", "option": "L / Orange", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12011", "name": "Classic Crew Neck", "option": "M / Orange", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12012", "name": "Classic Crew Neck", "option": "S / Orange", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12013", "name": "Classic Crew Neck", "option": "XL / Orange", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12014", "name": "Classic Crew Neck", "option": "2XL / Orange", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12015", "name": "Classic Crew Neck", "option": "3XL / Orange", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12016", "name": "Classic Crew Neck", "option": "L / Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12017", "name": "Classic Crew Neck", "option": "M / Purple", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12018", "name": "Classic Crew Neck", "option": "S / Purple", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12019", "name": "Classic Crew Neck", "option": "XL / Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12020", "name": "Classic Crew Neck", "option": "2XL / Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12021", "name": "Classic Crew Neck", "option": "3XL / Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12022", "name": "Classic Crew Neck", "option": "L / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12023", "name": "Classic Crew Neck", "option": "M / Red", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12024", "name": "Classic Crew Neck", "option": "S / Red", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12025", "name": "Classic Crew Neck", "option": "XL / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12026", "name": "Classic Crew Neck", "option": "2XL / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12027", "name": "Classic Crew Neck", "option": "3XL / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12028", "name": "Classic Crew Neck", "option": "L / Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12029", "name": "Classic Crew Neck", "option": "M / Royal", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12030", "name": "Classic Crew Neck", "option": "S / Royal", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12031", "name": "Classic Crew Neck", "option": "XL / Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12032", "name": "Classic Crew Neck", "option": "2XL / Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12033", "name": "Classic Crew Neck", "option": "3XL / Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12052", "name": "Classic Crew Neck", "option": "L / Sand", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12053", "name": "Classic Crew Neck", "option": "M / Sand", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12054", "name": "Classic Crew Neck", "option": "S / Sand", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12055", "name": "Classic Crew Neck", "option": "XL / Sand", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12056", "name": "Classic Crew Neck", "option": "2XL / Sand", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12057", "name": "Classic Crew Neck", "option": "3XL / Sand", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12070", "name": "Classic Crew Neck", "option": "L / Sport Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12071", "name": "Classic Crew Neck", "option": "M / Sport Grey", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12072", "name": "Classic Crew Neck", "option": "S / Sport Grey", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12073", "name": "Classic Crew Neck", "option": "XL / Sport Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12074", "name": "Classic Crew Neck", "option": "2XL / Sport Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12075", "name": "Classic Crew Neck", "option": "3XL / Sport Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12082", "name": "Classic Crew Neck", "option": "L / Tropical Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12083", "name": "Classic Crew Neck", "option": "M / Tropical Blue", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12084", "name": "Classic Crew Neck", "option": "S / Tropical Blue", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12085", "name": "Classic Crew Neck", "option": "XL / Tropical Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12086", "name": "Classic Crew Neck", "option": "2XL / Tropical Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12087", "name": "Classic Crew Neck", "option": "3XL / Tropical Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12100", "name": "Classic Crew Neck", "option": "L / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12101", "name": "Classic Crew Neck", "option": "M / White", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12102", "name": "Classic Crew Neck", "option": "S / White", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12103", "name": "Classic Crew Neck", "option": "XL / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12104", "name": "Classic Crew Neck", "option": "2XL / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12105", "name": "Classic Crew Neck", "option": "3XL / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12106", "name": "Classic Crew Neck", "option": "L / Yellow Haze", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12107", "name": "Classic Crew Neck", "option": "M / Yellow Haze", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12108", "name": "Classic Crew Neck", "option": "S / Yellow Haze", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12109", "name": "Classic Crew Neck", "option": "XL / Yellow Haze", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12110", "name": "Classic Crew Neck", "option": "2XL / Yellow Haze", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12111", "name": "Classic Crew Neck", "option": "3XL / Yellow Haze", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12118", "name": "Classic Crew Neck", "option": "L / Azalea", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12119", "name": "Classic Crew Neck", "option": "M / Azalea", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12120", "name": "Classic Crew Neck", "option": "S / Azalea", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12121", "name": "Classic Crew Neck", "option": "XL / Azalea", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12122", "name": "Classic Crew Neck", "option": "2XL / Azalea", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12123", "name": "Classic Crew Neck", "option": "3XL / Azalea", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12124", "name": "Classic Crew Neck", "option": "L / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12125", "name": "Classic Crew Neck", "option": "M / Black", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12126", "name": "Classic Crew Neck", "option": "S / Black", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12127", "name": "Classic Crew Neck", "option": "XL / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12128", "name": "Classic Crew Neck", "option": "2XL / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12129", "name": "Classic Crew Neck", "option": "3XL / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12130", "name": "Classic Crew Neck", "option": "L / Cardinal Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12131", "name": "Classic Crew Neck", "option": "M / Cardinal Red", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12132", "name": "Classic Crew Neck", "option": "S / Cardinal Red", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12133", "name": "Classic Crew Neck", "option": "XL / Cardinal Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12134", "name": "Classic Crew Neck", "option": "2XL / Cardinal Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12135", "name": "Classic Crew Neck", "option": "3XL / Cardinal Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12142", "name": "Classic Crew Neck", "option": "L / Forest Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12143", "name": "Classic Crew Neck", "option": "M / Forest Green", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12144", "name": "Classic Crew Neck", "option": "S / Forest Green", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12145", "name": "Classic Crew Neck", "option": "XL / Forest Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12146", "name": "Classic Crew Neck", "option": "2XL / Forest Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12147", "name": "Classic Crew Neck", "option": "3XL / Forest Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12148", "name": "Classic Crew Neck", "option": "L / Gold", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12149", "name": "Classic Crew Neck", "option": "M / Gold", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12150", "name": "Classic Crew Neck", "option": "S / Gold", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12151", "name": "Classic Crew Neck", "option": "XL / Gold", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12152", "name": "Classic Crew Neck", "option": "2XL / Gold", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12153", "name": "Classic Crew Neck", "option": "3XL / Gold", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12154", "name": "Classic Crew Neck", "option": "L / Graphite Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12155", "name": "Classic Crew Neck", "option": "M / Graphite Heather", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12156", "name": "Classic Crew Neck", "option": "S / Graphite Heather", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12157", "name": "Classic Crew Neck", "option": "XL / Graphite Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12158", "name": "Classic Crew Neck", "option": "2XL / Graphite Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12159", "name": "Classic Crew Neck", "option": "3XL / Graphite Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12160", "name": "Classic Crew Neck", "option": "L / Ice Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12161", "name": "Classic Crew Neck", "option": "M / Ice Grey", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12162", "name": "Classic Crew Neck", "option": "S / Ice Grey", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12163", "name": "Classic Crew Neck", "option": "XL / Ice Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12164", "name": "Classic Crew Neck", "option": "2XL / Ice Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12165", "name": "Classic Crew Neck", "option": "3XL / Ice Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12172", "name": "Classic Crew Neck", "option": "L / Kiwi", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12173", "name": "Classic Crew Neck", "option": "M / Kiwi", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12174", "name": "Classic Crew Neck", "option": "S / Kiwi", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12175", "name": "Classic Crew Neck", "option": "XL / Kiwi", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12176", "name": "Classic Crew Neck", "option": "2XL / Kiwi", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12177", "name": "Classic Crew Neck", "option": "3XL / Kiwi", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12190", "name": "Classic Crew Neck", "option": "L / Military Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12191", "name": "Classic Crew Neck", "option": "M / Military Green", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12192", "name": "Classic Crew Neck", "option": "S / Military Green", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12193", "name": "Classic Crew Neck", "option": "XL / Military Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12194", "name": "Classic Crew Neck", "option": "2XL / Military Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12195", "name": "Classic Crew Neck", "option": "3XL / Military Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12214", "name": "Classic Crew Neck", "option": "L / Turf Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12215", "name": "Classic Crew Neck", "option": "M / Turf Green", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "12216", "name": "Classic Crew Neck", "option": "S / Turf Green", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "12217", "name": "Classic Crew Neck", "option": "XL / Turf Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12218", "name": "Classic Crew Neck", "option": "2XL / Turf Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "12219", "name": "Classic Crew Neck", "option": "3XL / Turf Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23953", "name": "Classic Crew Neck", "option": "4XL / Carolina Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23955", "name": "Classic Crew Neck", "option": "4XL / Charcoal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23957", "name": "Classic Crew Neck", "option": "4XL / Coral Silk", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23963", "name": "Classic Crew Neck", "option": "4XL / Dark Chocolate", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23965", "name": "Classic Crew Neck", "option": "4XL / Dark Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23979", "name": "Classic Crew Neck", "option": "4XL / Heliconia", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23981", "name": "Classic Crew Neck", "option": "4XL / Irish Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23983", "name": "Classic Crew Neck", "option": "4XL / Light Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23985", "name": "Classic Crew Neck", "option": "4XL / Light Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23989", "name": "Classic Crew Neck", "option": "4XL / Maroon", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23991", "name": "Classic Crew Neck", "option": "4XL / Natural", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23993", "name": "Classic Crew Neck", "option": "4XL / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24001", "name": "Classic Crew Neck", "option": "4XL / Orange", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24003", "name": "Classic Crew Neck", "option": "4XL / Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24005", "name": "Classic Crew Neck", "option": "4XL / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24007", "name": "Classic Crew Neck", "option": "4XL / Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24015", "name": "Classic Crew Neck", "option": "4XL / Sand", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24021", "name": "Classic Crew Neck", "option": "4XL / Sport Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24024", "name": "Classic Crew Neck", "option": "4XL / Tropical Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24031", "name": "Classic Crew Neck", "option": "4XL / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24033", "name": "Classic Crew Neck", "option": "4XL / Yellow Haze", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24037", "name": "Classic Crew Neck", "option": "4XL / Azalea", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24039", "name": "Classic Crew Neck", "option": "4XL / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24041", "name": "Classic Crew Neck", "option": "4XL / Cardinal Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24045", "name": "Classic Crew Neck", "option": "4XL / Forest Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24046", "name": "Classic Crew Neck", "option": "4XL / Gold", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24048", "name": "Classic Crew Neck", "option": "4XL / Graphite Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24050", "name": "Classic Crew Neck", "option": "4XL / Ice Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24055", "name": "Classic Crew Neck", "option": "4XL / Kiwi", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24060", "name": "Classic Crew Neck", "option": "4XL / Military Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24086", "name": "Classic Crew Neck", "option": "5XL / Carolina Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24088", "name": "Classic Crew Neck", "option": "5XL / Charcoal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24090", "name": "Classic Crew Neck", "option": "5XL / Coral Silk", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24097", "name": "Classic Crew Neck", "option": "5XL / Dark Chocolate", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24099", "name": "Classic Crew Neck", "option": "5XL / Dark Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24112", "name": "Classic Crew Neck", "option": "5XL / Heliconia", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24114", "name": "Classic Crew Neck", "option": "5XL / Irish Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24116", "name": "Classic Crew Neck", "option": "5XL / Light Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24118", "name": "Classic Crew Neck", "option": "5XL / Light Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24122", "name": "Classic Crew Neck", "option": "5XL / Maroon", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24124", "name": "Classic Crew Neck", "option": "5XL / Natural", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24126", "name": "Classic Crew Neck", "option": "5XL / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24134", "name": "Classic Crew Neck", "option": "5XL / Orange", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24136", "name": "Classic Crew Neck", "option": "5XL / Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24138", "name": "Classic Crew Neck", "option": "5XL / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24140", "name": "Classic Crew Neck", "option": "5XL / Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24147", "name": "Classic Crew Neck", "option": "5XL / Sand", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24153", "name": "Classic Crew Neck", "option": "5XL / Sport Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24157", "name": "Classic Crew Neck", "option": "5XL / Tropical Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24164", "name": "Classic Crew Neck", "option": "5XL / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24166", "name": "Classic Crew Neck", "option": "5XL / Yellow Haze", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24169", "name": "Classic Crew Neck", "option": "5XL / Azalea", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24171", "name": "Classic Crew Neck", "option": "5XL / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24173", "name": "Classic Crew Neck", "option": "5XL / Cardinal Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24178", "name": "Classic Crew Neck", "option": "5XL / Forest Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24180", "name": "Classic Crew Neck", "option": "5XL / Gold", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24182", "name": "Classic Crew Neck", "option": "5XL / Graphite Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "24194", "name": "Classic Crew Neck", "option": "5XL / Military Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "42716", "name": "Classic Crew Neck", "option": "S / Ash", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "42717", "name": "Classic Crew Neck", "option": "M / Ash", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "42718", "name": "Classic Crew Neck", "option": "L / Ash", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "42719", "name": "Classic Crew Neck", "option": "XL / Ash", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "42720", "name": "Classic Crew Neck", "option": "2XL / Ash", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "42721", "name": "Classic Crew Neck", "option": "3XL / Ash", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "42722", "name": "Classic Crew Neck", "option": "4XL / Ash", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "42723", "name": "Classic Crew Neck", "option": "5XL / Ash", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18052", "name": "Premium Crew Neck", "option": "S / Aqua", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18053", "name": "Premium Crew Neck", "option": "M / Aqua", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18054", "name": "Premium Crew Neck", "option": "L / Aqua", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18055", "name": "Premium Crew Neck", "option": "XL / Aqua", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18056", "name": "Premium Crew Neck", "option": "2XL / Aqua", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18057", "name": "Premium Crew Neck", "option": "3XL / Aqua", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18060", "name": "Premium Crew Neck", "option": "S / Army", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18061", "name": "Premium Crew Neck", "option": "M / Army", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18062", "name": "Premium Crew Neck", "option": "L / Army", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18063", "name": "Premium Crew Neck", "option": "XL / Army", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18064", "name": "Premium Crew Neck", "option": "2XL / Army", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18065", "name": "Premium Crew Neck", "option": "3XL / Army", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18068", "name": "Premium Crew Neck", "option": "S / Asphalt", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18069", "name": "Premium Crew Neck", "option": "M / Asphalt", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18070", "name": "Premium Crew Neck", "option": "L / Asphalt", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18071", "name": "Premium Crew Neck", "option": "XL / Asphalt", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18072", "name": "Premium Crew Neck", "option": "2XL / Asphalt", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18073", "name": "Premium Crew Neck", "option": "3XL / Asphalt", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18076", "name": "Premium Crew Neck", "option": "S / Athletic Heather", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18077", "name": "Premium Crew Neck", "option": "M / Athletic Heather", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18078", "name": "Premium Crew Neck", "option": "L / Athletic Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18079", "name": "Premium Crew Neck", "option": "XL / Athletic Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18080", "name": "Premium Crew Neck", "option": "2XL / Athletic Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18081", "name": "Premium Crew Neck", "option": "3XL / Athletic Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18084", "name": "Premium Crew Neck", "option": "S / Baby Blue", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18085", "name": "Premium Crew Neck", "option": "M / Baby Blue", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18086", "name": "Premium Crew Neck", "option": "L / Baby Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18087", "name": "Premium Crew Neck", "option": "XL / Baby Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18088", "name": "Premium Crew Neck", "option": "2XL / Baby Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18089", "name": "Premium Crew Neck", "option": "3XL / Baby Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18092", "name": "Premium Crew Neck", "option": "S / Berry", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18093", "name": "Premium Crew Neck", "option": "M / Berry", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18094", "name": "Premium Crew Neck", "option": "L / Berry", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18095", "name": "Premium Crew Neck", "option": "XL / Berry", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18096", "name": "Premium Crew Neck", "option": "2XL / Berry", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18097", "name": "Premium Crew Neck", "option": "3XL / Berry", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18100", "name": "Premium Crew Neck", "option": "S / Black", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18101", "name": "Premium Crew Neck", "option": "M / Black", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18102", "name": "Premium Crew Neck", "option": "L / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18103", "name": "Premium Crew Neck", "option": "XL / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18104", "name": "Premium Crew Neck", "option": "2XL / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18105", "name": "Premium Crew Neck", "option": "3XL / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18124", "name": "Premium Crew Neck", "option": "S / Cardinal", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18125", "name": "Premium Crew Neck", "option": "M / Cardinal", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18126", "name": "Premium Crew Neck", "option": "L / Cardinal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18127", "name": "Premium Crew Neck", "option": "XL / Cardinal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18128", "name": "Premium Crew Neck", "option": "2XL / Cardinal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18129", "name": "Premium Crew Neck", "option": "3XL / Cardinal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18140", "name": "Premium Crew Neck", "option": "S / Dark Grey", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18141", "name": "Premium Crew Neck", "option": "M / Dark Grey", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18142", "name": "Premium Crew Neck", "option": "L / Dark Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18143", "name": "Premium Crew Neck", "option": "XL / Dark Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18144", "name": "Premium Crew Neck", "option": "2XL / Dark Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18145", "name": "Premium Crew Neck", "option": "3XL / Dark Grey", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18148", "name": "Premium Crew Neck", "option": "S / Dark Grey Heather", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18149", "name": "Premium Crew Neck", "option": "M / Dark Grey Heather", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18150", "name": "Premium Crew Neck", "option": "L / Dark Grey Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18151", "name": "Premium Crew Neck", "option": "XL / Dark Grey Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18152", "name": "Premium Crew Neck", "option": "2XL / Dark Grey Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18153", "name": "Premium Crew Neck", "option": "3XL / Dark Grey Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18156", "name": "Premium Crew Neck", "option": "S / Deep Heather", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18157", "name": "Premium Crew Neck", "option": "M / Deep Heather", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18158", "name": "Premium Crew Neck", "option": "L / Deep Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18159", "name": "Premium Crew Neck", "option": "XL / Deep Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18160", "name": "Premium Crew Neck", "option": "2XL / Deep Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18161", "name": "Premium Crew Neck", "option": "3XL / Deep Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18180", "name": "Premium Crew Neck", "option": "S / Forest", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18181", "name": "Premium Crew Neck", "option": "M / Forest", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18182", "name": "Premium Crew Neck", "option": "L / Forest", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18183", "name": "Premium Crew Neck", "option": "XL / Forest", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18184", "name": "Premium Crew Neck", "option": "2XL / Forest", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18185", "name": "Premium Crew Neck", "option": "3XL / Forest", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18188", "name": "Premium Crew Neck", "option": "S / Gold", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18189", "name": "Premium Crew Neck", "option": "M / Gold", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18190", "name": "Premium Crew Neck", "option": "L / Gold", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18191", "name": "Premium Crew Neck", "option": "XL / Gold", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18192", "name": "Premium Crew Neck", "option": "2XL / Gold", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18193", "name": "Premium Crew Neck", "option": "3XL / Gold", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18236", "name": "Premium Crew Neck", "option": "S / Heather Green", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18237", "name": "Premium Crew Neck", "option": "M / Heather Green", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18238", "name": "Premium Crew Neck", "option": "L / Heather Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18239", "name": "Premium Crew Neck", "option": "XL / Heather Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18240", "name": "Premium Crew Neck", "option": "2XL / Heather Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18241", "name": "Premium Crew Neck", "option": "3XL / Heather Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18244", "name": "Premium Crew Neck", "option": "S / Heather Kelly", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18245", "name": "Premium Crew Neck", "option": "M / Heather Kelly", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18246", "name": "Premium Crew Neck", "option": "L / Heather Kelly", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18247", "name": "Premium Crew Neck", "option": "XL / Heather Kelly", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18248", "name": "Premium Crew Neck", "option": "2XL / Heather Kelly", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18249", "name": "Premium Crew Neck", "option": "3XL / Heather Kelly", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18260", "name": "Premium Crew Neck", "option": "S / Heather Mint", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18261", "name": "Premium Crew Neck", "option": "M / Heather Mint", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18262", "name": "Premium Crew Neck", "option": "L / Heather Mint", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18263", "name": "Premium Crew Neck", "option": "XL / Heather Mint", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18264", "name": "Premium Crew Neck", "option": "2XL / Heather Mint", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18265", "name": "Premium Crew Neck", "option": "3XL / Heather Mint", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18268", "name": "Premium Crew Neck", "option": "S / Heather Navy", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18269", "name": "Premium Crew Neck", "option": "M / Heather Navy", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18270", "name": "Premium Crew Neck", "option": "L / Heather Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18271", "name": "Premium Crew Neck", "option": "XL / Heather Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18272", "name": "Premium Crew Neck", "option": "2XL / Heather Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18273", "name": "Premium Crew Neck", "option": "3XL / Heather Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18292", "name": "Premium Crew Neck", "option": "S / Heather Red", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18293", "name": "Premium Crew Neck", "option": "M / Heather Red", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18294", "name": "Premium Crew Neck", "option": "L / Heather Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18295", "name": "Premium Crew Neck", "option": "XL / Heather Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18296", "name": "Premium Crew Neck", "option": "2XL / Heather Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18297", "name": "Premium Crew Neck", "option": "3XL / Heather Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18316", "name": "Premium Crew Neck", "option": "S / Heather Team Purple", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18317", "name": "Premium Crew Neck", "option": "M / Heather Team Purple", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18318", "name": "Premium Crew Neck", "option": "L / Heather Team Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18319", "name": "Premium Crew Neck", "option": "XL / Heather Team Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18320", "name": "Premium Crew Neck", "option": "2XL / Heather Team Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18321", "name": "Premium Crew Neck", "option": "3XL / Heather Team Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18324", "name": "Premium Crew Neck", "option": "S / Heather True Royal", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18325", "name": "Premium Crew Neck", "option": "M / Heather True Royal", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18326", "name": "Premium Crew Neck", "option": "L / Heather True Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18327", "name": "Premium Crew Neck", "option": "XL / Heather True Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18328", "name": "Premium Crew Neck", "option": "2XL / Heather True Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18329", "name": "Premium Crew Neck", "option": "3XL / Heather True Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18340", "name": "Premium Crew Neck", "option": "S / Kelly", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18341", "name": "Premium Crew Neck", "option": "M / Kelly", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18342", "name": "Premium Crew Neck", "option": "L / Kelly", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18343", "name": "Premium Crew Neck", "option": "XL / Kelly", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18344", "name": "Premium Crew Neck", "option": "2XL / Kelly", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18345", "name": "Premium Crew Neck", "option": "3XL / Kelly", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18348", "name": "Premium Crew Neck", "option": "S / Leaf", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18349", "name": "Premium Crew Neck", "option": "M / Leaf", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18350", "name": "Premium Crew Neck", "option": "L / Leaf", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18351", "name": "Premium Crew Neck", "option": "XL / Leaf", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18352", "name": "Premium Crew Neck", "option": "2XL / Leaf", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18353", "name": "Premium Crew Neck", "option": "3XL / Leaf", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18356", "name": "Premium Crew Neck", "option": "S / Light Blue", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18357", "name": "Premium Crew Neck", "option": "M / Light Blue", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18358", "name": "Premium Crew Neck", "option": "L / Light Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18359", "name": "Premium Crew Neck", "option": "XL / Light Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18360", "name": "Premium Crew Neck", "option": "2XL / Light Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18361", "name": "Premium Crew Neck", "option": "3XL / Light Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18372", "name": "Premium Crew Neck", "option": "S / Maroon", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18373", "name": "Premium Crew Neck", "option": "M / Maroon", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18374", "name": "Premium Crew Neck", "option": "L / Maroon", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18375", "name": "Premium Crew Neck", "option": "XL / Maroon", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18376", "name": "Premium Crew Neck", "option": "2XL / Maroon", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18377", "name": "Premium Crew Neck", "option": "3XL / Maroon", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18388", "name": "Premium Crew Neck", "option": "S / Natural", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18389", "name": "Premium Crew Neck", "option": "M / Natural", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18390", "name": "Premium Crew Neck", "option": "L / Natural", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18391", "name": "Premium Crew Neck", "option": "XL / Natural", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18392", "name": "Premium Crew Neck", "option": "2XL / Natural", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18393", "name": "Premium Crew Neck", "option": "3XL / Natural", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18396", "name": "Premium Crew Neck", "option": "S / Navy", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18397", "name": "Premium Crew Neck", "option": "M / Navy", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18398", "name": "Premium Crew Neck", "option": "L / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18399", "name": "Premium Crew Neck", "option": "XL / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18400", "name": "Premium Crew Neck", "option": "2XL / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18401", "name": "Premium Crew Neck", "option": "3XL / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18412", "name": "Premium Crew Neck", "option": "S / Olive", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18413", "name": "Premium Crew Neck", "option": "M / Olive", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18414", "name": "Premium Crew Neck", "option": "L / Olive", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18415", "name": "Premium Crew Neck", "option": "XL / Olive", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18416", "name": "Premium Crew Neck", "option": "2XL / Olive", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18420", "name": "Premium Crew Neck", "option": "S / Orange", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18421", "name": "Premium Crew Neck", "option": "M / Orange", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18422", "name": "Premium Crew Neck", "option": "L / Orange", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18423", "name": "Premium Crew Neck", "option": "XL / Orange", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18424", "name": "Premium Crew Neck", "option": "2XL / Orange", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18425", "name": "Premium Crew Neck", "option": "3XL / Orange", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18436", "name": "Premium Crew Neck", "option": "S / Pink", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18437", "name": "Premium Crew Neck", "option": "M / Pink", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18438", "name": "Premium Crew Neck", "option": "L / Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18439", "name": "Premium Crew Neck", "option": "XL / Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18440", "name": "Premium Crew Neck", "option": "2XL / Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18441", "name": "Premium Crew Neck", "option": "3XL / Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18444", "name": "Premium Crew Neck", "option": "S / Red", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18445", "name": "Premium Crew Neck", "option": "M / Red", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18446", "name": "Premium Crew Neck", "option": "L / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18447", "name": "Premium Crew Neck", "option": "XL / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18448", "name": "Premium Crew Neck", "option": "2XL / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18449", "name": "Premium Crew Neck", "option": "3XL / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18452", "name": "Premium Crew Neck", "option": "S / Silver", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18453", "name": "Premium Crew Neck", "option": "M / Silver", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18454", "name": "Premium Crew Neck", "option": "L / Silver", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18455", "name": "Premium Crew Neck", "option": "XL / Silver", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18456", "name": "Premium Crew Neck", "option": "2XL / Silver", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18457", "name": "Premium Crew Neck", "option": "3XL / Silver", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18460", "name": "Premium Crew Neck", "option": "S / Soft Cream", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18461", "name": "Premium Crew Neck", "option": "M / Soft Cream", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18462", "name": "Premium Crew Neck", "option": "L / Soft Cream", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18463", "name": "Premium Crew Neck", "option": "XL / Soft Cream", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18464", "name": "Premium Crew Neck", "option": "2XL / Soft Cream", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18465", "name": "Premium Crew Neck", "option": "3XL / Soft Cream", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18468", "name": "Premium Crew Neck", "option": "S / Soft Pink", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18469", "name": "Premium Crew Neck", "option": "M / Soft Pink", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18470", "name": "Premium Crew Neck", "option": "L / Soft Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18471", "name": "Premium Crew Neck", "option": "XL / Soft Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18472", "name": "Premium Crew Neck", "option": "2XL / Soft Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18473", "name": "Premium Crew Neck", "option": "3XL / Soft Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18476", "name": "Premium Crew Neck", "option": "S / Solid Black Blend", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18477", "name": "Premium Crew Neck", "option": "M / Solid Black Blend", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18478", "name": "Premium Crew Neck", "option": "L / Solid Black Blend", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18479", "name": "Premium Crew Neck", "option": "XL / Solid Black Blend", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18480", "name": "Premium Crew Neck", "option": "2XL / Solid Black Blend", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18481", "name": "Premium Crew Neck", "option": "3XL / Solid Black Blend", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18492", "name": "Premium Crew Neck", "option": "S / Steel Blue", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18493", "name": "Premium Crew Neck", "option": "M / Steel Blue", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18494", "name": "Premium Crew Neck", "option": "L / Steel Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18495", "name": "Premium Crew Neck", "option": "XL / Steel Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18496", "name": "Premium Crew Neck", "option": "2XL / Steel Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18497", "name": "Premium Crew Neck", "option": "3XL / Steel Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18508", "name": "Premium Crew Neck", "option": "S / Team Purple", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18509", "name": "Premium Crew Neck", "option": "M / Team Purple", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18510", "name": "Premium Crew Neck", "option": "L / Team Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18511", "name": "Premium Crew Neck", "option": "XL / Team Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18512", "name": "Premium Crew Neck", "option": "2XL / Team Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18513", "name": "Premium Crew Neck", "option": "3XL / Team Purple", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18516", "name": "Premium Crew Neck", "option": "S / True Royal", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18517", "name": "Premium Crew Neck", "option": "M / True Royal", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18518", "name": "Premium Crew Neck", "option": "L / True Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18519", "name": "Premium Crew Neck", "option": "XL / True Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18520", "name": "Premium Crew Neck", "option": "2XL / True Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18521", "name": "Premium Crew Neck", "option": "3XL / True Royal", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18524", "name": "Premium Crew Neck", "option": "S / Turquoise", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18525", "name": "Premium Crew Neck", "option": "M / Turquoise", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18526", "name": "Premium Crew Neck", "option": "L / Turquoise", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18527", "name": "Premium Crew Neck", "option": "XL / Turquoise", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18528", "name": "Premium Crew Neck", "option": "2XL / Turquoise", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18529", "name": "Premium Crew Neck", "option": "3XL / Turquoise", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18540", "name": "Premium Crew Neck", "option": "S / White", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18541", "name": "Premium Crew Neck", "option": "M / White", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18542", "name": "Premium Crew Neck", "option": "L / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18543", "name": "Premium Crew Neck", "option": "XL / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18544", "name": "Premium Crew Neck", "option": "2XL / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18545", "name": "Premium Crew Neck", "option": "3XL / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18548", "name": "Premium Crew Neck", "option": "S / Yellow", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "18549", "name": "Premium Crew Neck", "option": "M / Yellow", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "18550", "name": "Premium Crew Neck", "option": "L / Yellow", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18551", "name": "Premium Crew Neck", "option": "XL / Yellow", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18552", "name": "Premium Crew Neck", "option": "2XL / Yellow", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "18553", "name": "Premium Crew Neck", "option": "3XL / Yellow", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38602", "name": "Premium Crew Neck", "option": "S / Ash", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "38605", "name": "Premium Crew Neck", "option": "M / Ash", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "38608", "name": "Premium Crew Neck", "option": "L / Ash", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38611", "name": "Premium Crew Neck", "option": "XL / Ash", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38614", "name": "Premium Crew Neck", "option": "2XL / Ash", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38617", "name": "Premium Crew Neck", "option": "3XL / Ash", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38656", "name": "Premium Crew Neck", "option": "S / Heather Peach", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "38659", "name": "Premium Crew Neck", "option": "M / Heather Peach", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "38662", "name": "Premium Crew Neck", "option": "L / Heather Peach", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38665", "name": "Premium Crew Neck", "option": "XL / Heather Peach", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38668", "name": "Premium Crew Neck", "option": "2XL / Heather Peach", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38671", "name": "Premium Crew Neck", "option": "3XL / Heather Peach", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38710", "name": "Premium Crew Neck", "option": "S / Heather Aqua", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "38713", "name": "Premium Crew Neck", "option": "M / Heather Aqua", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "38716", "name": "Premium Crew Neck", "option": "L / Heather Aqua", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38719", "name": "Premium Crew Neck", "option": "XL / Heather Aqua", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38722", "name": "Premium Crew Neck", "option": "2XL / Heather Aqua", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38725", "name": "Premium Crew Neck", "option": "3XL / Heather Aqua", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38728", "name": "Premium Crew Neck", "option": "S / Heather Clay", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "38731", "name": "Premium Crew Neck", "option": "M / Heather Clay", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "38734", "name": "Premium Crew Neck", "option": "L / Heather Clay", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38737", "name": "Premium Crew Neck", "option": "XL / Heather Clay", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38740", "name": "Premium Crew Neck", "option": "2XL / Heather Clay", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38743", "name": "Premium Crew Neck", "option": "3XL / Heather Clay", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38746", "name": "Premium Crew Neck", "option": "S / Heather Columbia Blue", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "38749", "name": "Premium Crew Neck", "option": "M / Heather Columbia Blue", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "38752", "name": "Premium Crew Neck", "option": "L / Heather Columbia Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38755", "name": "Premium Crew Neck", "option": "XL / Heather Columbia Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38758", "name": "Premium Crew Neck", "option": "2XL / Heather Columbia Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38761", "name": "Premium Crew Neck", "option": "3XL / Heather Columbia Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38764", "name": "Premium Crew Neck", "option": "S / Heather Ice Blue", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "38767", "name": "Premium Crew Neck", "option": "M / Heather Ice Blue", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "38770", "name": "Premium Crew Neck", "option": "L / Heather Ice Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38773", "name": "Premium Crew Neck", "option": "XL / Heather Ice Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38776", "name": "Premium Crew Neck", "option": "2XL / Heather Ice Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38779", "name": "Premium Crew Neck", "option": "3XL / Heather Ice Blue", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38782", "name": "Premium Crew Neck", "option": "S / Black Heather", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "38785", "name": "Premium Crew Neck", "option": "M / Black Heather", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "38788", "name": "Premium Crew Neck", "option": "L / Black Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38791", "name": "Premium Crew Neck", "option": "XL / Black Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38794", "name": "Premium Crew Neck", "option": "2XL / Black Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "38797", "name": "Premium Crew Neck", "option": "3XL / Black Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "39556", "name": "Premium Crew Neck", "option": "S / Heather Olive", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "39559", "name": "Premium Crew Neck", "option": "M / Heather Olive", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "39562", "name": "Premium Crew Neck", "option": "L / Heather Olive", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "39565", "name": "Premium Crew Neck", "option": "XL / Heather Olive", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "39568", "name": "Premium Crew Neck", "option": "2XL / Heather Olive", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "39571", "name": "Premium Crew Neck", "option": "3XL / Heather Olive", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "39577", "name": "Premium Crew Neck", "option": "S / Brown", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "39580", "name": "Premium Crew Neck", "option": "M / Brown", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "39583", "name": "Premium Crew Neck", "option": "L / Brown", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "39586", "name": "Premium Crew Neck", "option": "XL / Brown", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "39589", "name": "Premium Crew Neck", "option": "2XL / Brown", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "39592", "name": "Premium Crew Neck", "option": "3XL / Brown", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "61821", "name": "Premium Crew Neck", "option": "S / Heather Mauve", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "61822", "name": "Premium Crew Neck", "option": "M / Heather Mauve", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "61823", "name": "Premium Crew Neck", "option": "L / Heather Mauve", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "61824", "name": "Premium Crew Neck", "option": "XL / Heather Mauve", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "61825", "name": "Premium Crew Neck", "option": "2XL / Heather Mauve", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "61826", "name": "Premium Crew Neck", "option": "3XL / Heather Mauve", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "64317", "name": "Premium Crew Neck", "option": "S / Military Green", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "64318", "name": "Premium Crew Neck", "option": "M / Military Green", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "64319", "name": "Premium Crew Neck", "option": "L / Military Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "64320", "name": "Premium Crew Neck", "option": "XL / Military Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "64321", "name": "Premium Crew Neck", "option": "2XL / Military Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "64322", "name": "Premium Crew Neck", "option": "3XL / Military Green", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "66337", "name": "Premium Crew Neck", "option": "S / Charity Pink", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "66338", "name": "Premium Crew Neck", "option": "M / Charity Pink", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "66339", "name": "Premium Crew Neck", "option": "L / Charity Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "66340", "name": "Premium Crew Neck", "option": "XL / Charity Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "66341", "name": "Premium Crew Neck", "option": "2XL / Charity Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "66342", "name": "Premium Crew Neck", "option": "3XL / Charity Pink", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "80473", "name": "Premium Crew Neck", "option": "S / Autumn", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "80474", "name": "Premium Crew Neck", "option": "M / Autumn", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "80475", "name": "Premium Crew Neck", "option": "L / Autumn", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "80476", "name": "Premium Crew Neck", "option": "XL / Autumn", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "80477", "name": "Premium Crew Neck", "option": "2XL / Autumn", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "80478", "name": "Premium Crew Neck", "option": "3XL / Autumn", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23654", "name": "Premium V-Neck", "option": "S / Athletic Heather", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "23655", "name": "Premium V-Neck", "option": "S / Black", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "23674", "name": "Premium V-Neck", "option": "S / Navy", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "23681", "name": "Premium V-Neck", "option": "S / Red", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "23688", "name": "Premium V-Neck", "option": "S / White", "width": 3319, "height": 3761, "position": "front", "referenceImage": ""}, {"id": "23693", "name": "Premium V-Neck", "option": "M / Athletic Heather", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "23694", "name": "Premium V-Neck", "option": "M / Black", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "23713", "name": "Premium V-Neck", "option": "M / Navy", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "23720", "name": "Premium V-Neck", "option": "M / Red", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "23727", "name": "Premium V-Neck", "option": "M / White", "width": 3909, "height": 4431, "position": "front", "referenceImage": ""}, {"id": "23732", "name": "Premium V-Neck", "option": "L / Athletic Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23733", "name": "Premium V-Neck", "option": "L / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23752", "name": "Premium V-Neck", "option": "L / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23759", "name": "Premium V-Neck", "option": "L / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23766", "name": "Premium V-Neck", "option": "L / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23771", "name": "Premium V-Neck", "option": "XL / Athletic Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23772", "name": "Premium V-Neck", "option": "XL / Black", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23791", "name": "Premium V-Neck", "option": "XL / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23798", "name": "Premium V-Neck", "option": "XL / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23805", "name": "Premium V-Neck", "option": "XL / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23810", "name": "Premium V-Neck", "option": "2XL / Athletic Heather", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23830", "name": "Premium V-Neck", "option": "2XL / Navy", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23837", "name": "Premium V-Neck", "option": "2XL / Red", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "23844", "name": "Premium V-Neck", "option": "2XL / White", "width": 4500, "height": 5100, "position": "front", "referenceImage": ""}, {"id": "78511", "name": "Classic Women's V-Neck", "option": "S / Charcoal", "width": 2681, "height": 3051, "position": "front", "referenceImage": ""}, {"id": "78512", "name": "Classic Women's V-Neck", "option": "S / Heliconia", "width": 2681, "height": 3051, "position": "front", "referenceImage": ""}, {"id": "78513", "name": "Classic Women's V-Neck", "option": "S / Sport Grey", "width": 2681, "height": 3051, "position": "front", "referenceImage": ""}, {"id": "78514", "name": "Classic Women's V-Neck", "option": "S / White", "width": 2681, "height": 3051, "position": "front", "referenceImage": ""}, {"id": "78515", "name": "Classic Women's V-Neck", "option": "S / Black", "width": 2681, "height": 3051, "position": "front", "referenceImage": ""}, {"id": "78516", "name": "Classic Women's V-Neck", "option": "M / Charcoal", "width": 2835, "height": 3225, "position": "front", "referenceImage": ""}, {"id": "78517", "name": "Classic Women's V-Neck", "option": "M / Heliconia", "width": 2835, "height": 3225, "position": "front", "referenceImage": ""}, {"id": "78518", "name": "Classic Women's V-Neck", "option": "M / Sport Grey", "width": 2835, "height": 3225, "position": "front", "referenceImage": ""}, {"id": "78519", "name": "Classic Women's V-Neck", "option": "M / White", "width": 2835, "height": 3225, "position": "front", "referenceImage": ""}, {"id": "78520", "name": "Classic Women's V-Neck", "option": "M / Black", "width": 2835, "height": 3225, "position": "front", "referenceImage": ""}, {"id": "78521", "name": "Classic Women's V-Neck", "option": "L / Charcoal", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78522", "name": "Classic Women's V-Neck", "option": "L / Heliconia", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78523", "name": "Classic Women's V-Neck", "option": "L / Sport Grey", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78524", "name": "Classic Women's V-Neck", "option": "L / White", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78525", "name": "Classic Women's V-Neck", "option": "L / Black", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78527", "name": "Classic Women's V-Neck", "option": "XL / Heliconia", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78528", "name": "Classic Women's V-Neck", "option": "XL / Sport Grey", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78529", "name": "Classic Women's V-Neck", "option": "XL / White", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78530", "name": "Classic Women's V-Neck", "option": "XL / Black", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78531", "name": "Classic Women's V-Neck", "option": "2XL / Charcoal", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78532", "name": "Classic Women's V-Neck", "option": "2XL / Heliconia", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78533", "name": "Classic Women's V-Neck", "option": "2XL / Sport Grey", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78534", "name": "Classic Women's V-Neck", "option": "2XL / White", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "78535", "name": "Classic Women's V-Neck", "option": "2XL / Black", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "95112", "name": "Classic Women's V-Neck", "option": "S / Royal", "width": 2681, "height": 3051, "position": "front", "referenceImage": ""}, {"id": "95113", "name": "Classic Women's V-Neck", "option": "M / Royal", "width": 2835, "height": 3225, "position": "front", "referenceImage": ""}, {"id": "95114", "name": "Classic Women's V-Neck", "option": "L / Royal", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "95115", "name": "Classic Women's V-Neck", "option": "XL / Royal", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "95116", "name": "Classic Women's V-Neck", "option": "2XL / Royal", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112627", "name": "Classic Women's V-Neck", "option": "S / Navy", "width": 2681, "height": 3051, "position": "front", "referenceImage": ""}, {"id": "112628", "name": "Classic Women's V-Neck", "option": "S / Purple", "width": 2681, "height": 3051, "position": "front", "referenceImage": ""}, {"id": "112629", "name": "Classic Women's V-Neck", "option": "S / Red", "width": 2681, "height": 3051, "position": "front", "referenceImage": ""}, {"id": "112631", "name": "Classic Women's V-Neck", "option": "S / Azalea", "width": 2681, "height": 3051, "position": "front", "referenceImage": ""}, {"id": "112632", "name": "Classic Women's V-Neck", "option": "S / Graphite Heather", "width": 2681, "height": 3051, "position": "front", "referenceImage": ""}, {"id": "112635", "name": "Classic Women's V-Neck", "option": "M / Navy", "width": 2835, "height": 3225, "position": "front", "referenceImage": ""}, {"id": "112636", "name": "Classic Women's V-Neck", "option": "M / Purple", "width": 2835, "height": 3225, "position": "front", "referenceImage": ""}, {"id": "112637", "name": "Classic Women's V-Neck", "option": "M / Red", "width": 2835, "height": 3225, "position": "front", "referenceImage": ""}, {"id": "112639", "name": "Classic Women's V-Neck", "option": "M / Azalea", "width": 2835, "height": 3225, "position": "front", "referenceImage": ""}, {"id": "112640", "name": "Classic Women's V-Neck", "option": "M / Graphite Heather", "width": 2835, "height": 3225, "position": "front", "referenceImage": ""}, {"id": "112643", "name": "Classic Women's V-Neck", "option": "L / Navy", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112644", "name": "Classic Women's V-Neck", "option": "L / Purple", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112645", "name": "Classic Women's V-Neck", "option": "L / Red", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112647", "name": "Classic Women's V-Neck", "option": "L / Azalea", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112651", "name": "Classic Women's V-Neck", "option": "XL / Navy", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112652", "name": "Classic Women's V-Neck", "option": "XL / Purple", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112653", "name": "Classic Women's V-Neck", "option": "XL / Red", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112655", "name": "Classic Women's V-Neck", "option": "XL / Azalea", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112659", "name": "Classic Women's V-Neck", "option": "2XL / Navy", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112660", "name": "Classic Women's V-Neck", "option": "2XL / Purple", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112661", "name": "Classic Women's V-Neck", "option": "2XL / Red", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112663", "name": "Classic Women's V-Neck", "option": "2XL / Azalea", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112664", "name": "Classic Women's V-Neck", "option": "2XL / Graphite Heather", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112994", "name": "Classic Women's V-Neck", "option": "3XL / Charcoal", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112995", "name": "Classic Women's V-Neck", "option": "3XL / Coral Silk", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112997", "name": "Classic Women's V-Neck", "option": "3XL / Heliconia", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112998", "name": "Classic Women's V-Neck", "option": "3XL / Navy", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "112999", "name": "Classic Women's V-Neck", "option": "3XL / Purple", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "113000", "name": "Classic Women's V-Neck", "option": "3XL / Red", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "113001", "name": "Classic Women's V-Neck", "option": "3XL / Royal", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "113002", "name": "Classic Women's V-Neck", "option": "3XL / Sapphire", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "113003", "name": "Classic Women's V-Neck", "option": "3XL / White", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "113004", "name": "Classic Women's V-Neck", "option": "3XL / Sport Grey", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "113005", "name": "Classic Women's V-Neck", "option": "3XL / Azalea", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "113006", "name": "Classic Women's V-Neck", "option": "3XL / Black", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""}, {"id": "113007", "name": "Classic Women's V-Neck", "option": "3XL / Graphite Heather", "width": 3000, "height": 3413, "position": "front", "referenceImage": ""},...SPECIALTY_EDITOR_OPTIONS,...EXPANSION_EDITOR_OPTIONS,...NEXT_SCREEN_11_EDITOR_OPTIONS,...NEW_APRON_EDITOR_OPTIONS,...QUOTED_ACCESSORY_EDITOR_OPTIONS,...FINAL_SIX_EDITOR_OPTIONS,...PHONE_CASE_EDITOR_OPTIONS,
  ...SIMPLE_PROFIT_MAKER_EDITOR_OPTIONS];


// Display-only estimates matching the verified catalog. Never used for checkout.


type DesignObject = {
  id: number;
  type: "photo" | "text";
  src?: string;
  text?: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  font: string;
  color: string;
  textBackground?: string;
  bold: boolean;
  italic: boolean;
  /** fill = stretched to the box (owner 12/27: side tabs can stretch a picture). */
  fit: "cover" | "contain" | "fill";
  aspect?: number;
  flipX?: boolean;
  flipY?: boolean;
  textWidthRatio?: number;
  align?: "left" | "center" | "right";
  outline?: boolean;
  shadow?: boolean;
  /** Frame, line or box (owner 12/27); drawn in obj.color. */
  shape?: string;
  /** The picture before its background was removed (owner 12/27), for undo. */
  origSrc?: string;
  /** Owner 12/27: side tabs trim a picture. Untrimmed picture + share cut off each side [left, top, right, bottom]. */
  fullSrc?: string;
  /** Ready-made design (owner 12/27): this text follows the shopper's name, e.g. "The {name} Family". */
  nameTpl?: string;
  /** Biggest text size for the name, and the widest it may get (% of print width). */
  nameMax?: number;
  nameW?: number;
  /** Which personalize box fills this text, and that box's label. */
  nameKey?: string;
  nameLabel?: string;
  crop?: [number, number, number, number];
  /** Text box width in em (owner 12/27): words wrap to fit; letters keep their size. */
  wrapEm?: number;
  /** Thickness slider for frames and lines (owner 12/27), 1 = normal. */
  thickness?: number;
  /** Frame line thickness as % of the print width, kept while stretching. */
  strokePct?: number;
  /** Curved text (owner 12/26): -100 smile … 0 straight … 100 arch. One line only. */
  curve?: number;
  /** NOVÉA coloring page this photo was colored from (re-color any time). */
  lineArt?: string;
  /** Same picture with see-through blank spots, and whether white is showing (session only). */
  clearSrc?: string;
  blankWhite?: boolean;
  /** Ready-made artist design this picture came from (artist sales tracking). */
  readyId?: string;
  /** Handwriting added with "Add handwriting" (owner 12/28): ink only, recolorable. */
  hand?: boolean;
};

type DragState = {
  id: number;
  mode: "move" | "resize" | "rotate" | "stretchX" | "stretchY";
  startX: number;
  startY: number;
  centerX: number;
  centerY: number;
  distance: number;
  angle: number;
  original: DesignObject;
  startWidthEm?: number;
};

const fonts = [
  "Arial",
  "Georgia",
  "Times New Roman",
  "Verdana",
  "Trebuchet MS",
  "Courier New",
  "Impact",
  "Comic Sans MS",
  "Palatino Linotype",
  "Brush Script MT",
  "Lobster",
  "Bebas Neue",
  "Pacifico",
  "Oswald",
  "Playfair Display",
  "Great Vibes",
];

/** One color set for text, frames/lines/boxes and backgrounds (owner 12/27:
 * "they should all be uniform"). */
const NOVEA_PALETTE = ["#000000","#ffffff","#d32f2f","#f28c28","#f2c94c","#6aa36f","#1f6b3a","#3a7bd5","#1d2b53","#8e5bbf","#e07baa","#7a5548","#652c46","#c9a14a"];
const colors = NOVEA_PALETTE;

const textColors = NOVEA_PALETTE;

// Owner 12/25: gradient backgrounds (one color fading into another).
// Stored as "grad:#from:#to:dir" with dir v (top to bottom), h (left to right) or d (diagonal).
const GRAD_RE = /^grad:(#[0-9a-f]{6}):(#[0-9a-f]{6}):([vhd])$/i;
function validBackground(v: unknown): v is string {
  return typeof v === "string" && (v === "transparent" || /^#[0-9a-f]{6}$/i.test(v) || GRAD_RE.test(v));
}
function cssBackground(v: string): string {
  const m = GRAD_RE.exec(v);
  if (!m) return v;
  return "linear-gradient(" + (m[3] === "h" ? "to right" : m[3] === "d" ? "to bottom right" : "to bottom") + "," + m[1] + "," + m[2] + ")";
}
function paintBackground(ctx: CanvasRenderingContext2D, v: string, w: number, h: number) {
  if (v === "transparent") return;
  const m = GRAD_RE.exec(v);
  if (m) {
    const g = m[3] === "h" ? ctx.createLinearGradient(0, 0, w, 0) : m[3] === "d" ? ctx.createLinearGradient(0, 0, w, h) : ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, m[1]); g.addColorStop(1, m[2]);
    ctx.fillStyle = g;
  } else ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}
const GRADIENT_PRESETS = ["grad:#f2c94c:#f28c28:v", "grad:#e07baa:#652c46:v", "grad:#3a7bd5:#1d2b53:v", "grad:#6aa36f:#1f6b3a:v", "grad:#8e5bbf:#e07baa:v", "grad:#ffffff:#3a7bd5:v", "grad:#ffffff:#e07baa:v", "grad:#c9a14a:#7a5548:v"];

/** Curved text layout, used by BOTH the screen and the print file so they
 * match. widths = each letter's width at size 1. Returns letter centers and
 * turn (radians) at size 1, plus the box around them. */
function curveLayout(widths: number[], curve: number) {
  const total = widths.reduce((a, b) => a + b, 0) || 1;
  const theta = Math.max(0.05, Math.abs(curve) / 100 * Math.PI * 1.6); // up to ~290°
  const R = total / theta, arch = curve > 0;
  let run = 0;
  const pts = widths.map(w => {
    const a = (run + w / 2) / R - theta / 2; run += w;
    const x = R * Math.sin(a), lift = R * (1 - Math.cos(a));
    return { x, y: arch ? lift : -lift, r: arch ? a : -a };
  });
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const pad = 0.6, midY = (Math.min(...ys) + Math.max(...ys)) / 2;
  pts.forEach(p => { p.y -= midY; });
  return { pts, width: Math.max(...xs) - Math.min(...xs) + pad * 2, height: Math.max(...ys) - Math.min(...ys) + pad * 2 };
}
let curveMeasureCtx: CanvasRenderingContext2D | null = null;
function letterWidths(chars: string[], font: string, bold: boolean, italic: boolean) {
  if (!curveMeasureCtx && typeof document !== "undefined") curveMeasureCtx = document.createElement("canvas").getContext("2d");
  const ctx = curveMeasureCtx;
  if (!ctx) return chars.map(() => 0.55);
  ctx.font = `${italic ? "italic " : ""}${bold ? "bold " : ""}100px "${font}"`;
  return chars.map(ch => ctx.measureText(ch).width / 100);
}
const isCurved = (obj: { type: string; text?: string; curve?: number }) =>
  obj.type === "text" && !!obj.text && !obj.text.includes("\n") && Math.abs(obj.curve ?? 0) >= 3;

/** Frames, lines and boxes (owner 12/27). Each is drawn as a see-through
 * picture in the chosen color, so it moves, resizes and prints like a photo. */
const SHAPE_COLORS = NOVEA_PALETTE;
type ShapeDef = { kind: string; label: string; group: "Frames" | "Lines" | "Boxes"; aspect: number };
const SHAPES: ShapeDef[] = [
  { kind: "frame-square", label: "Square frame", group: "Frames", aspect: 1 },
  { kind: "frame-rect", label: "Wide frame", group: "Frames", aspect: 1.4 },
  { kind: "frame-rounded", label: "Rounded frame", group: "Frames", aspect: 1.4 },
  { kind: "frame-double", label: "Double frame", group: "Frames", aspect: 1.4 },
  { kind: "frame-dotted", label: "Dotted frame", group: "Frames", aspect: 1.4 },
  { kind: "frame-circle", label: "Circle frame", group: "Frames", aspect: 1 },
  { kind: "frame-oval", label: "Oval frame", group: "Frames", aspect: 1.4 },
  { kind: "frame-corners", label: "Corner frame", group: "Frames", aspect: 1.4 },
  { kind: "line", label: "Line", group: "Lines", aspect: 12 },
  { kind: "line-thick", label: "Thick line", group: "Lines", aspect: 12 },
  { kind: "line-dashed", label: "Dashed line", group: "Lines", aspect: 12 },
  { kind: "line-dotted", label: "Dotted line", group: "Lines", aspect: 12 },
  { kind: "line-wavy", label: "Wavy line", group: "Lines", aspect: 8 },
  { kind: "line-double", label: "Double line", group: "Lines", aspect: 12 },
  { kind: "box", label: "Box", group: "Boxes", aspect: 1.4 },
  { kind: "box-rounded", label: "Rounded box", group: "Boxes", aspect: 1.4 },
  { kind: "box-circle", label: "Circle", group: "Boxes", aspect: 1 },
  { kind: "box-banner", label: "Banner", group: "Boxes", aspect: 3.2 },
];
/** Owner 12/27 ("can we make pictures transparent"): remove a plain
 * background (white or any solid color) by filling in from the edges.
 * Returns a see-through PNG, or null if the edges aren't one plain color. */
/** Ready-made designs: shopper only types a name (owner 12/27). Sizes are shares of the print height. */
type ReadyPiece =
  | { kind: "text"; text: string; y: number; h: number; color?: string; italic?: boolean; curve?: number; font?: string;
      /** Word styles (owner 12/27): shopper types her own words in this line. */
      key?: string; label?: string; bold?: boolean; shadow?: boolean; def?: string; w?: number }
  | { kind: "clip"; src: string; x: number; y: number; h: number }
  | { kind: "frame"; shape: string; w: number; hh: number; color?: string }
  /** Owner's own artwork (made with ChatGPT, 12/27), with the name spot given as shares of the picture. */
  | { kind: "art"; src: string; aspect: number; hand?: boolean; slots: { key: string; label: string; def: string; x: number; y: number; w: number; h: number; color: string; font: string }[] };
type ReadyDef = { id: string; label: string; icon: string; name: string; group?: string; thumb?: string; pieces: ReadyPiece[] };
const READY_DESIGNS: ReadyDef[] = [
  { id: "birthday", label: "Birthday", icon: "🎂", name: "", pieces: [
    { kind: "art", src: "/ready/birthday-floral.webp", aspect: 1345 / 1170,
      slots: [{ key: "name", label: "Name", def: "Emma", x: .505, y: .727, w: .42, h: .1, color: "#8b1734", font: "Lobster" }] } ] },
  // Owner 12/29: her engagement card, front and back, with a name box.
  { id: "engaged-front", label: "We're Engaged!", icon: "💍", name: "", pieces: [
    { kind: "art", src: "/ready/engaged-front.webp", aspect: 1065 / 1477,
      slots: [{ key: "names", label: "Your names", def: "Emma & James", x: .5, y: .815, w: .66, h: .1, color: "#7a1c2e", font: "Great Vibes" }] } ] },
  { id: "engaged-back", label: "Our Next Chapter", icon: "💍", name: "", pieces: [
    { kind: "art", src: "/ready/engaged-back.webp", aspect: 1065 / 1477,
      slots: [{ key: "names", label: "Your names", def: "Emma & James", x: .5, y: .79, w: .62, h: .09, color: "#3b2418", font: "Great Vibes" }] } ] },
  { id: "wedding-lantern", label: "Wedding · lantern", icon: "💒", name: "", pieces: [
    { kind: "art", src: "/ready/wedding-lantern.webp", aspect: 1087 / 1446,
      slots: [{ key: "names", label: "Your names", def: "Emily & James", x: .5, y: .5, w: .62, h: .085, color: "#7a1229", font: "Great Vibes" },
        { key: "date", label: "Date", def: "Saturday, May 22, 2027", x: .5, y: .625, w: .5, h: .035, color: "#5b1a24", font: "Georgia" },
        { key: "place", label: "Place", def: "The Willow Creek Barn · Riverdale, NY", x: .5, y: .672, w: .58, h: .033, color: "#5b1a24", font: "Georgia" }] } ] },
  { id: "wedding-hydrangea", label: "Wedding · hydrangea", icon: "💒", name: "", pieces: [
    { kind: "art", src: "/ready/wedding-hydrangea.webp", aspect: 1122 / 1402,
      slots: [{ key: "names", label: "Your names", def: "Emily & James", x: .5, y: .45, w: .6, h: .085, color: "#1f3d22", font: "Great Vibes" },
        { key: "date", label: "Date", def: "Saturday, May 22, 2027", x: .5, y: .64, w: .5, h: .035, color: "#2f3a2a", font: "Georgia" },
        { key: "place", label: "Place", def: "The Willow Creek Barn · Riverdale, NY", x: .5, y: .69, w: .56, h: .033, color: "#2f3a2a", font: "Georgia" }] } ] },
  // Owner 12/29: the backs of both wedding invitations (Wedding Details).
  { id: "wedding-lantern-back", label: "Wedding details · lantern", icon: "💒", name: "", pieces: [
    { kind: "art", src: "/ready/wedding-lantern-back.webp", aspect: 1088 / 1446,
      slots: [{ key: "title", label: "Heading", def: "Wedding Details", x: .5, y: .2, w: .5, h: 0.109, color: "#7a1229", font: "Great Vibes" },
        { key: "date", label: "Date & time", def: "Saturday, May 22, 2027 · 4:00 PM", x: .5, y: .32, w: .62, h: 0.042, color: "#5b1a24", font: "Georgia" },
        { key: "venue", label: "Venue", def: "The Willow Creek Barn", x: .5, y: .38, w: .5, h: 0.047, color: "#5b1a24", font: "Georgia" },
        { key: "address", label: "Address", def: "123 Country Lane, Riverdale, NY", x: .5, y: .425, w: .55, h: 0.036, color: "#5b1a24", font: "Georgia" },
        { key: "reception", label: "Reception line", def: "Reception to follow", x: .5, y: .49, w: .42, h: 0.07, color: "#7a1229", font: "Great Vibes" },
        { key: "rsvp", label: "RSVP", def: "Kindly RSVP by May 1 · (555) 123-4567", x: .5, y: .565, w: .6, h: 0.036, color: "#5b1a24", font: "Georgia" }] } ] },
  { id: "wedding-hydrangea-back", label: "Wedding details · hydrangea", icon: "💒", name: "", pieces: [
    { kind: "art", src: "/ready/wedding-hydrangea-back.webp", aspect: 1122 / 1402,
      slots: [{ key: "title", label: "Heading", def: "Wedding Details", x: .5, y: .24, w: .48, h: 0.102, color: "#1f3d22", font: "Great Vibes" },
        { key: "date", label: "Date & time", def: "Saturday, May 22, 2027 · 4:00 PM", x: .5, y: .36, w: .56, h: 0.039, color: "#2f3a2a", font: "Georgia" },
        { key: "venue", label: "Venue", def: "The Willow Creek Barn", x: .5, y: .42, w: .46, h: 0.044, color: "#2f3a2a", font: "Georgia" },
        { key: "address", label: "Address", def: "123 Country Lane, Riverdale, NY", x: .5, y: .465, w: .5, h: 0.035, color: "#2f3a2a", font: "Georgia" },
        { key: "reception", label: "Reception line", def: "Reception to follow", x: .5, y: .53, w: .4, h: 0.067, color: "#1f3d22", font: "Great Vibes" },
        { key: "rsvp", label: "RSVP", def: "Kindly RSVP by May 1 · (555) 123-4567", x: .5, y: .605, w: .56, h: 0.035, color: "#2f3a2a", font: "Georgia" }] } ] },
  { id: "teacher", label: "Teacher", icon: "🍎", name: "", pieces: [
    { kind: "art", src: "/ready/teacher-chalkboard.webp", aspect: 977 / 666,
      slots: [{ key: "name", label: "Teacher's name", def: "Mrs. Smith", x: .502, y: .813, w: .44, h: .11, color: "#c8202a", font: "Lobster" }] } ] },
  { id: "mom", label: "Mom", icon: "💐", name: "", pieces: [
    { kind: "art", src: "/ready/mom-celebration.webp", aspect: 2122 / 741,
      slots: [{ key: "msg", label: "Message (optional)", def: "Love, Emma & Jack", x: .5, y: .772, w: .2, h: .075, color: "#a4134d", font: "Lobster" }] } ] },
  { id: "anniversary", label: "Anniversary", icon: "💍", name: "", pieces: [
    { kind: "art", src: "/ready/anniversary-hearts.webp", aspect: 1336 / 1177,
      slots: [{ key: "years", label: "Number of years", def: "25", x: .43, y: .636, w: .12, h: .085, color: "#9c1430", font: "Lobster" }] } ] },
  { id: "grad", label: "Graduation", icon: "🎓", name: "", thumb: "/ready/grad-cap.png", pieces: [
    { kind: "clip", src: "/ready/grad-cap.png", x: 50, y: 22, h: .24 },
    { kind: "text", key: "top", label: "Top line", text: "Congrats", y: 44, h: .12, font: "Pacifico", color: "#652c46" },
    { kind: "text", key: "name", label: "Grad's name", text: "EMMA", y: 62, h: .19, font: "Bebas Neue", color: "#2b1d23" },
    { kind: "text", key: "year", label: "Class of (year)", text: "CLASS OF {name}", def: "2027", y: 79, h: .075, font: "Oswald", bold: true, color: "#b8860b" } ] },
  { id: "family", label: "Family name", icon: "🏡", name: "Johnson", pieces: [
    { kind: "frame", shape: "frame-double", w: .82, hh: .78 },
    { kind: "text", text: "Home Sweet Home", y: 31, h: .09, curve: 35, italic: true, w: .62 },
    { kind: "text", text: "The {name} Family", y: 56, h: .12, w: .66 },
    { kind: "text", text: "est. 2026", y: 76, h: .065, color: "#8a6a3a" } ] },
  // Owner 12/27: word styles — shoppers type their own words, the style sets the look. Our own designs; free OFL fonts.
  // Owner 12/28: Joy's own handwriting from her letters (ink only; ink color can be changed).
  { id: "joy-thank", label: "Thank-you", icon: "", name: "", group: "Joy's handwriting", pieces: [
    { kind: "art", src: "/ready/joy-thank.png", aspect: 2625 / 591, hand: true, slots: [] } ] },
  { id: "joy-need", label: "need you", icon: "", name: "", group: "Joy's handwriting", pieces: [
    { kind: "art", src: "/ready/joy-need.png", aspect: 2673 / 549, hand: true, slots: [] } ] },
  { id: "joy-mom", label: "Mom", icon: "", name: "", group: "Joy's handwriting", pieces: [
    { kind: "art", src: "/ready/joy-mom.png", aspect: 1864 / 579, hand: true, slots: [] } ] },
  { id: "w-stacked", label: "Stacked", icon: "", name: "", group: "Word styles", pieces: [
    { kind: "text", key: "top", label: "Top line", text: "THE BEST", y: 31, h: .08, font: "Oswald", bold: true, color: "#652c46" },
    { kind: "text", key: "main", label: "Big word", text: "BIRTHDAY", y: 50, h: .22, font: "Bebas Neue", color: "#2b1d23" },
    { kind: "text", key: "bottom", label: "Bottom line", text: "ever", y: 70, h: .11, font: "Lobster", color: "#c8202a" } ] },
  { id: "w-script", label: "Script & caps", icon: "", name: "", group: "Word styles", pieces: [
    { kind: "text", key: "main", label: "Big words", text: "Sweet Dreams", y: 45, h: .2, font: "Pacifico", color: "#652c46" },
    { kind: "text", key: "bottom", label: "Small line", text: "MADE WITH LOVE", y: 67, h: .065, font: "Oswald", bold: true, color: "#2b1d23" } ] },
  { id: "w-arch", label: "Arch", icon: "", name: "", group: "Word styles", pieces: [
    { kind: "text", key: "top", label: "Arched line", text: "HAPPY BIRTHDAY", y: 31, h: .1, curve: 45, font: "Playfair Display", bold: true, color: "#652c46" },
    { kind: "text", key: "main", label: "Big word", text: "EMMA", y: 56, h: .22, font: "Bebas Neue", color: "#2b1d23" },
    { kind: "text", key: "bottom", label: "Bottom line", text: "est. 2019", y: 75, h: .07, font: "Playfair Display", bold: true, italic: true, color: "#652c46" } ] },
  { id: "w-badge", label: "Circle badge", icon: "", name: "", group: "Word styles", pieces: [
    { kind: "text", key: "top", label: "Top curve", text: "LOVE YOU MORE", y: 30, h: .085, curve: 70, font: "Oswald", bold: true, color: "#2b1d23" },
    { kind: "text", key: "main", label: "Middle word", text: "Mom", y: 52, h: .19, font: "Pacifico", color: "#c8202a" },
    { kind: "text", key: "bottom", label: "Bottom curve", text: "SINCE 1990", y: 74, h: .075, curve: -70, font: "Oswald", bold: true, color: "#2b1d23" } ] },
  { id: "w-elegant", label: "Elegant", icon: "", name: "", group: "Word styles", pieces: [
    { kind: "text", key: "main", label: "Big word", text: "Johnson", y: 46, h: .2, font: "Playfair Display", bold: true, italic: true, color: "#652c46" },
    { kind: "text", key: "bottom", label: "Small line", text: "EST. 2027", y: 64, h: .06, font: "Oswald", bold: true, color: "#8a6a3a" } ] },
  { id: "w-retro", label: "Retro", icon: "", name: "", group: "Word styles", pieces: [
    { kind: "text", key: "top", label: "Small top line", text: "60 YEARS", y: 26, h: .065, font: "Oswald", bold: true, color: "#2b1d23" },
    { kind: "text", key: "main", label: "First big word", text: "CERTIFIED", y: 43, h: .17, font: "Bebas Neue", shadow: true, color: "#c8202a" },
    { kind: "text", key: "second", label: "Second big word", text: "CLASSIC", y: 62, h: .17, font: "Bebas Neue", shadow: true, color: "#c8202a" } ] },
  { id: "w-one", label: "One line", icon: "", name: "", group: "Word styles", pieces: [
    { kind: "text", key: "main", label: "Your words", text: "Your words", y: 50, h: .2, font: "Pacifico", color: "#652c46" } ] },
];
/** Text size (share of print width) that fits: wanted height h, but never wider than 86% of the area. */
function readyTextScale(text: string, max: number, widthPct: number): number {
  return Math.max(1, Math.min(max, widthPct / (0.56 * Math.max(3, text.length))));
}

/** Owner 12/27: keep only the drawn lines of a picture (white and light gray become see-through),
 * so colors filled under the lines show. Used for "Color in this picture". */
async function linesOnly(src: string): Promise<string> {
  const img = await loadImage(src);
  const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const g = c.getContext("2d", { willReadFrequently: true }); if (!g) return src;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    const light = Math.min(px[i], px[i + 1], px[i + 2]);
    px[i + 3] = light >= 235 ? 0 : Math.round(255 * Math.min(1, (235 - light) / 120));
  }
  g.putImageData(d, 0, 0);
  return c.toDataURL("image/png");
}

/** Owner 12/28 "Add handwriting": a photo of handwriting on paper becomes ink only.
 * The paper (even with uneven light) turns see-through; returns a gray mask
 * (black ink with see-through), cropped to the writing. */
async function handwritingMask(src: string): Promise<{ mask: string; aspect: number } | null> {
  const img = await loadImage(src);
  const k = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight));
  const W = Math.max(1, Math.round(img.naturalWidth * k)), H = Math.max(1, Math.round(img.naturalHeight * k));
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true }); if (!g) return null;
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0, W, H);
  // Paper brightness around each spot, worked out by hand (owner 12/28: iPhone
  // Safari ignores canvas blur, so the ink counted as "paper" and came out dotted).
  const sw = Math.max(4, Math.round(W / 24)), sh = Math.max(4, Math.round(H / 24));
  const s = document.createElement("canvas"); s.width = sw; s.height = sh;
  const sg = s.getContext("2d", { willReadFrequently: true }); if (!sg) return null;
  sg.imageSmoothingEnabled = true; sg.imageSmoothingQuality = "high"; sg.drawImage(c, 0, 0, sw, sh);
  const sd = sg.getImageData(0, 0, sw, sh).data;
  let S = new Float32Array(sw * sh);
  for (let i = 0; i < S.length; i++) S[i] = 0.3 * sd[i * 4] + 0.59 * sd[i * 4 + 1] + 0.11 * sd[i * 4 + 2];
  const pass = (fn: (vals: number[]) => number, rad: number) => {
    const out = new Float32Array(S.length);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const vals: number[] = [];
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
        const xx = Math.min(sw - 1, Math.max(0, x + dx)), yy = Math.min(sh - 1, Math.max(0, y + dy)); vals.push(S[yy * sw + xx]); }
      out[y * sw + x] = fn(vals);
    }
    S = out;
  };
  pass(v => Math.max(...v), 2);                              // ink is darker than paper: keep the paper
  pass(v => v.reduce((a, b) => a + b, 0) / v.length, 1);     // soften
  const paperAt = (x: number, y: number) => {
    const fx = Math.min(sw - 1.001, Math.max(0, x / W * sw - .5)), fy = Math.min(sh - 1.001, Math.max(0, y / H * sh - .5));
    const ix = Math.floor(fx), iy = Math.floor(fy), ax = fx - ix, ay = fy - iy, i0 = iy * sw + ix;
    return (S[i0] * (1 - ax) + S[i0 + 1] * ax) * (1 - ay) + (S[i0 + sw] * (1 - ax) + S[i0 + sw + 1] * ax) * ay;
  };
  const d = g.getImageData(0, 0, W, H), px = d.data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 0, p = 0; i < px.length; i += 4, p++) {
    const v = 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2];
    const pv = Math.max(v, paperAt(p % W, (p / W) | 0), 40);
    const ink = (pv - v) / pv;                     // 0 = paper, 1 = darkest ink
    const a = Math.round(255 * Math.max(0, Math.min(1, (ink - 0.19) / 0.24)));
    px[i] = px[i + 1] = px[i + 2] = 0; px[i + 3] = a;
    if (a > 60) { const x = p % W, y = (p / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  g.putImageData(d, 0, 0);
  const pad = Math.round(Math.max(W, H) * 0.02);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
  const o = document.createElement("canvas"); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
  const og = o.getContext("2d"); if (!og) return null;
  og.drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return { mask: o.toDataURL("image/png"), aspect: o.width / o.height };
}
/** Paint the handwriting mask in an ink color. */
async function inkColor(mask: string, color: string): Promise<string> {
  const img = await loadImage(mask);
  const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext("2d"); if (!g) return mask;
  g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}
const INKS: [string, string][] = [["Black", "#1b1b1b"], ["Navy", "#1f2f5c"], ["Brown", "#5a3a22"], ["Plum", "#652c46"], ["Red", "#b3202a"], ["Gold", "#b8892e"], ["White", "#ffffff"]];

/** Cut the trimmed part out of a picture (owner 12/27: side tabs trim pictures). */
function cropPicture(img: CanvasImageSource, W: number, H: number, c: [number, number, number, number], maxSide = 0, jpeg = false): string {
  const sw = W * (1 - c[0] - c[2]), sh = H * (1 - c[1] - c[3]);
  const k = maxSide > 0 ? Math.min(1, maxSide / Math.max(sw, sh)) : 1;
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
  const ctx = cv.getContext("2d"); if (!ctx) return "";
  ctx.drawImage(img, W * c[0], H * c[1], sw, sh, 0, 0, cv.width, cv.height);
  return cv.toDataURL(jpeg ? "image/jpeg" : "image/png", .9);
}

async function removePlainBackground(src: string): Promise<string | null> {
  const img = new Image(); img.crossOrigin = "anonymous";
  await new Promise<void>((ok, bad) => { img.onload = () => ok(); img.onerror = () => bad(new Error("load")); img.src = src; });
  const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true }); if (!g) return null;
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), px = d.data;
  // Background color = the most common color along the edges.
  const counts = new Map<number, number>(); const edge: number[] = [];
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  for (const i of edge) { const q = ((px[i*4] >> 4) << 8) | ((px[i*4+1] >> 4) << 4) | (px[i*4+2] >> 4); counts.set(q, (counts.get(q) ?? 0) + 1); }
  let best = 0, bestN = 0; for (const [q, n] of counts) if (n > bestN) { best = q; bestN = n; }
  if (bestN < edge.length * 0.35) return null;
  const br = ((best >> 8) & 15) * 16 + 8, bg = ((best >> 4) & 15) * 16 + 8, bb = (best & 15) * 16 + 8;
  const dist = (i: number) => Math.hypot(px[i*4] - br, px[i*4+1] - bg, px[i*4+2] - bb);
  const TOL = 46, SOFT = 90;
  const seen = new Uint8Array(w * h), stack: number[] = [];
  for (const i of edge) if (!seen[i] && dist(i) < TOL) { seen[i] = 1; stack.push(i); }
  let removed = 0;
  while (stack.length) {
    const i = stack.pop() as number; px[i*4+3] = 0; removed++;
    const x = i % w, y = (i - x) / w;
    for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
      if (n >= 0 && !seen[n]) { if (dist(n) < TOL) { seen[n] = 1; stack.push(n); } else seen[n] = 2; }
  }
  if (removed < w * h * 0.03) return null;
  // Background caught inside the picture (between leaves, under a stem):
  // larger patches of the same color are removed too; tiny ones stay.
  const inner = new Int32Array(w * h).fill(-1), minArea = Math.max(60, w * h * 0.0015);
  for (let s0 = 0; s0 < w * h; s0++) {
    if (seen[s0] || inner[s0] >= 0 || dist(s0) >= TOL * 0.8) continue;
    const patch: number[] = [s0]; inner[s0] = s0;
    for (let q = 0; q < patch.length; q++) {
      const i = patch[q], x = i % w, y = (i - x) / w;
      for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
        if (n >= 0 && !seen[n] && inner[n] < 0 && dist(n) < TOL * 0.8) { inner[n] = s0; patch.push(n); }
    }
    if (patch.length >= minArea) for (const i of patch) { px[i*4+3] = 0; seen[i] = 1; }
  }
  for (let i = 0; i < w * h; i++) if (!seen[i] && i % w > 0 && seen[i-1] === 1) seen[i] = seen[i] || 2;
  // Soften the edge where the picture meets the removed background.
  for (let i = 0; i < w * h; i++) if (seen[i] === 2) { const t = dist(i); if (t < SOFT) px[i*4+3] = Math.min(px[i*4+3], Math.round(255 * (t - TOL) / (SOFT - TOL))); }
  g.putImageData(d, 0, 0);
  return c.toDataURL("image/png");
}
function shapePng(kind: string, color: string, base = 1200, aspect?: number, strokeOfWidth?: number, thick = 1): string {
  const def = SHAPES.find(x => x.kind === kind); if (!def || typeof document === "undefined") return "";
  const ar = aspect && aspect > 0 ? aspect : def.aspect;
  // Keep strokes the same thickness however the shape is stretched.
  const w = ar >= 1 ? base : Math.max(24, Math.round(base * ar)), h = ar >= 1 ? Math.max(24, Math.round(base / ar)) : base;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); if (!g) return "";
  g.strokeStyle = color; g.fillStyle = color; g.lineCap = "round"; g.lineJoin = "round";
  // thick (owner 12/27): thinner or thicker lines, 0.3x to 3x.
  const t = Math.min(Math.min(w, h) * .45, (strokeOfWidth ? Math.max(3, strokeOfWidth * w) : Math.max(6, Math.round(Math.min(w, h) * 0.035))) * thick), m = t / 2 + 1;
  const rr = (x: number, y: number, ww: number, hh: number, r: number) => { g.beginPath(); g.roundRect(x, y, ww, hh, r); };
  switch (kind) {
    case "frame-square": case "frame-rect": g.lineWidth = t; g.strokeRect(m, m, w - 2 * m, h - 2 * m); break;
    case "frame-rounded": g.lineWidth = t; rr(m, m, w - 2 * m, h - 2 * m, h * .12); g.stroke(); break;
    case "frame-double": g.lineWidth = t * .7; g.strokeRect(m, m, w - 2 * m, h - 2 * m); g.strokeRect(m + t * 2.4, m + t * 2.4, w - 2 * m - t * 4.8, h - 2 * m - t * 4.8); break;
    case "frame-dotted": g.lineWidth = t; g.setLineDash([0.1, t * 2.4]); rr(m, m, w - 2 * m, h - 2 * m, h * .06); g.stroke(); g.setLineDash([]); break;
    case "frame-circle": case "frame-oval": g.lineWidth = t; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - m, h / 2 - m, 0, 0, Math.PI * 2); g.stroke(); break;
    case "frame-corners": { g.lineWidth = t; const L = Math.min(w, h) * .28;
      for (const [x, y, dx, dy] of [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]]) {
        g.beginPath(); g.moveTo(x, y + dy * L); g.lineTo(x, y); g.lineTo(x + dx * L, y); g.stroke(); } break; }
    case "line": case "line-thick": case "line-dashed": case "line-dotted": {
      g.lineWidth = Math.min(h * .95, (kind === "line-thick" ? h * .55 : h * .28) * thick);
      if (kind === "line-dashed") g.setLineDash([h * 1.6, h * 1.1]);
      if (kind === "line-dotted") g.setLineDash([0.1, h * .9]);
      g.beginPath(); g.moveTo(h * .4, h / 2); g.lineTo(w - h * .4, h / 2); g.stroke(); g.setLineDash([]); break; }
    case "line-double": g.lineWidth = Math.min(h * .4, h * .16 * thick); for (const y of [h * .28, h * .72]) { g.beginPath(); g.moveTo(h * .3, y); g.lineTo(w - h * .3, y); g.stroke(); } break;
    case "line-wavy": { g.lineWidth = Math.min(h * .5, h * .14 * thick); g.beginPath(); const amp = h * .3, waves = 6;
      for (let x = h * .3; x <= w - h * .3; x += 4) { const y = h / 2 + Math.sin((x / (w - h * .6)) * waves * Math.PI * 2) * amp; x === h * .3 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke(); break; }
    case "box": g.fillRect(0, 0, w, h); break;
    case "box-rounded": rr(0, 0, w, h, h * .16); g.fill(); break;
    case "box-circle": g.beginPath(); g.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill(); break;
    case "box-banner": { g.beginPath(); const n = h * .35;
      g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w - n, h / 2); g.lineTo(w, h); g.lineTo(0, h); g.lineTo(n, h / 2); g.closePath(); g.fill(); break; }
  }
  return c.toDataURL("image/png");
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    // Pictures saved on the web (ready designs) must load with permission, or printing fails.
    if (/^https?:/i.test(src)) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("Unable to load artwork."));
    image.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
) {
  const lines: string[] = [];

  for (const paragraph of text.split("\n")) {
    let line = "";

    for (const word of paragraph.split(" ")) {
      const candidate = line ? `${line} ${word}` : word;

      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
        continue;
      }

      if (line) {
        lines.push(line);
        line = "";
      }

      for (const character of word) {
        const next = line + character;

        if (
          line &&
          ctx.measureText(next).width > maxWidth
        ) {
          lines.push(line);
          line = character;
        } else {
          line = next;
        }
      }
    }

    lines.push(line);
  }

  return lines;
}

// Sort the product picker for display only. Every option retains its exact
// supplier variant ID; these are never changed or inferred from list order.
const editorOptionCollator = new Intl.Collator("en-US",{numeric:true,sensitivity:"base"});
const editorApparelSizes = ["XS","S","M","L","XL","2XL","3XL","4XL","5XL","6XL"];
// Keep the editor consistent with the small, purchasable assortment shown
// in the product catalog. No new SKU IDs, supplier photos or prices are invented.
const hiddenUntilSupplierVerified = new Set([
  "MDF Square Coaster",
  "Coaster",
  "Ceramic Ornaments, 1-Side Print",
  "Ceramic Ornament, 1-Pack",
  "Gift Wrapping Paper Rolls, 1pc",
  "Heart Keychain",
  "Round Stainless Steel Keychain",
  "Square Keychain",
  "Aluminum Ornaments, 1pc",
  "Pewter Snowflake Photo Ornament",
  "Crystal Glass Ornament",
  "Custom Shaped Ornament",
  "LED Gaming Mouse Pad",
]);
// Specific fixed variant IDs already registered in NOVÉA's approved catalog.
// Preserve the underlying supplier variant identity and print dimensions.
const featuredEditorVariantIds: Record<string, readonly string[]> = {
  "Glass Ornaments": ["103042","102659","102660"],
  "Wooden Ornaments": ["72961","72963","72965","72964"],
  "Puzzle": ["87919","87920","87921","87922","87923","87924","87925","87917"],
  "Kiss-Cut Stickers": ["45748","45750","45752","45754"],
  "Cotton Canvas Tote": ["242375","242377","242378","242376"],
  "Die-Cut Magnet": ["76774","76775","76776"],
  "Custom Shape Magnet": ["109684","109686","109687"],
};
const curatedSpecialtyIds=new Set<string>();
for(const row of SPECIALTY_SALE_OPTIONS) {
  if(curatedSpecialtyIds.has(String(row.variantId)))continue;
  const rows=SPECIALTY_SALE_OPTIONS.filter(v=>v.title===row.title);
  const keep=row.title==="Engraved Leatherette Ornament"
    ?["Round","Oval","Tree"].flatMap(shape=>{
      const found=rows.find(v=>v.option.startsWith(shape+" / ")&&/Black/i.test(v.option))
        ??rows.find(v=>v.option.startsWith(shape+" / "));
      return found?[found]:[];
    })
    :row.title==="Double-Sided Metal Ornaments"
      ?[...rows.filter(v=>!v.option.includes("White Gift Packaging")).slice(0,3),
         ...rows.filter(v=>v.option.includes("White Gift Packaging")).slice(0,1)]
      :rows.slice(0,4);
  for(const chosen of keep)curatedSpecialtyIds.add(String(chosen.variantId));
}
const basicEditorOptionCap=new Map<string,Set<string>>();
for(const option of catalog){
  if(!basicEditorOptionCap.has(option.name))basicEditorOptionCap.set(option.name,new Set());
  const listed=basicEditorOptionCap.get(option.name)!;
  if(listed.size<4)listed.add(option.id);
}
// A customer arriving with an exact variant link from the public catalog
// must not be bounced to the empty product picker just because the editor's
// featured/curated variants omit that color, finish or size. This only grants
// free design access and never overrides the independent payment safeguards.
function safeLinkedEditorVariant(p:typeof catalog[number]):boolean{
  return !hiddenUntilSupplierVerified.has(p.name)&&
    /^[1-9][0-9]{1,8}$/.test(p.id)&&
    Number.isSafeInteger(p.width)&&p.width>=100&&
    Number.isSafeInteger(p.height)&&p.height>=100&&
    typeof p.position==="string"&&/^[a-z_]+$/.test(p.position);
}
function offeredInEditor(p:typeof catalog[number]):boolean{
  // Safe free design only until owner approves exact private production cost,
  // retail and catalog registration. Stripe checkout remains denied.
  if(SIMPLE_PROFIT_MAKER_EDITOR_OPTIONS.some(item=>item.id===p.id))return true;
  if(QUOTED_ACCESSORY_EDITOR_OPTIONS.some(item=>item.id===p.id))return true;
  if(NEW_APRON_EDITOR_OPTIONS.some(item=>item.id===p.id))return true;
  if(BABY_KIDS_SALE_OPTIONS.some(v=>String(v.variantId)===p.id))return true;
  if(PHONE_CASE_OPTIONS.some(v=>String(v.variantId)===p.id))return true;
  if(hiddenUntilSupplierVerified.has(p.name))return false;
  if(/crew neck|v-neck/i.test(p.name)){
    // The storefront offers more colors than Black, White and Navy.
    // Accept every genuine, dimensioned catalog SKU for free artwork editing;
    // live checkout still verifies the exact supplier, cost and approved price.
    const [size,color]=p.option.split(" / ");
    return editorApparelSizes.includes(size)&&Boolean(color?.trim())&&
      Number.isSafeInteger(Number(p.id))&&Number(p.id)>0&&
      Number.isSafeInteger(p.width)&&p.width>=100&&
      Number.isSafeInteger(p.height)&&p.height>=100;
  }
  const chosen=featuredEditorVariantIds[p.name];
  if(chosen)return chosen.includes(p.id);
  if(SPECIALTY_SALE_OPTIONS.some(v=>String(v.variantId)===p.id))
    return curatedSpecialtyIds.has(p.id);
  if(p.name==="Gift Wrap Papers"||p.name==="Wrapping Papers"||p.name==="Ribbon")
    return true;
  // Do not expose unpriced legacy options as selectable merchandise.
  if(displayPrices[p.id]===undefined)return false;
  return basicEditorOptionCap.get(p.name)?.has(p.id)===true;
}

/** Smaller public choice lists without invalidating saved SKU links or designs.
 * The original supplier variants remain intact for legacy artwork.
 */
function shopEditorOptions(rows:typeof catalog,activeId:string){
  if(!rows.length)return rows;
  const name=rows[0].name;
  // Preserve every real size/color variant from the supplier catalog.
  // Filtering to three colors here made a paid storefront selection resolve to
  // "Select a product" or disappear after the customer changed color.
  // Design access does not grant payment or print fulfillment.
  if(BABY_KIDS_SALE_OPTIONS.some(v=>v.title===name))return rows;
  if(/crew neck|v-neck/i.test(name))return rows;
  const showAll=new Set([
    "Ceramic Ornament, 4 Shapes","Two-Sided Ceramic Ornament",
    "Wooden Ornaments","Double-Sided Metal Ornaments",
  ]);
  // Owner, 12/21: the product tool must offer the same sizes/colors as the
  // shop card (it used to cut the list to three). Checkout still blocks any
  // option without an approved price.
  void showAll; void activeId;
  return rows;
}
function editorCategory(name:string):string {
  const simple=SIMPLE_PROFIT_MAKERS.find(item=>item.title===name);
  if(simple)return simple.category;
  const selected=[...NEXT_SCREEN_11_CANDIDATES,...FINAL_SIX_OPTIONS,...PHONE_CASE_OPTIONS,...NEW_EIGHT_CANDIDATES]
    .find(row=>row.title===name);
  if(selected)return selected.category;
  if(/youth|kids|toddler|baby|infant|children|onesie|bib/i.test(name))return "Baby & Kids";
  if(/crew neck|v-neck|hoodie|sweatshirt|polo|tank top|long sleeve/i.test(name))return "Clothing";
  if(/gift|wrapping|wrap papers|ribbon/i.test(name)) return "Gift Wrap & Packaging";
  if(/bottle opener/i.test(name)) return "Accessories";
  if(/phone|magsafe|wallet|display stand|clickit/i.test(name)) return "Phone Cases & Accessories";
  if(/coaster/i.test(name)) return "Coasters";
  if(/keychain|keyring/i.test(name)) return "Keychains";
  if(/magnet/i.test(name)) return "Magnets";
  if(/mouse pad|desk mat/i.test(name)) return "Mouse Pads";
  if(/ornament/i.test(name)) return "Ornaments";
  if(/puzzle/i.test(name)) return "Puzzles";
  if(/sticker/i.test(name)) return "Stickers";
  if(/tote/i.test(name)) return "Tote Bags";
  return "Other";
}
const editorCategoryOrder=["Accessories","Baby & Kids","Candles","Clothing","Coasters","Drinkware","Gift Wrap & Packaging","Home Decor","Journals & Notebooks","Keychains","Magnets","Mouse Pads","Ornaments","Phone Cases & Accessories","Puzzles","Stickers","Tote Bags","Wall Art & Posters"];
function sortEditorVariants(a:typeof catalog[number],b:typeof catalog[number]):number {
  if(a.name==="Puzzle"&&b.name==="Puzzle"){
    const aa=puzzleDetails(a.option),bb=puzzleDetails(b.option);
    if(aa&&bb){
      const orientation=Number(aa.orientation==="vertical")-Number(bb.orientation==="vertical");
      if(orientation!==0)return orientation;
      return Number(aa.count)-Number(bb.count);
    }
  }
  if(/crew neck|v-neck/i.test(a.name)){
    const i=editorApparelSizes.indexOf(a.option.split(" / ")[0].toUpperCase());
    const j=editorApparelSizes.indexOf(b.option.split(" / ")[0].toUpperCase());
    if(i>=0&&j>=0&&i!==j)return i-j;
  }
  // Natural numeric order for pack quantities, sizes and options.
  const num=(s:string)=>Number(s.match(/^\d+/)?.[0]??0);
  if(/^\d+ pc/i.test(a.option) && /^\d+ pc/i.test(b.option))return num(a.option)-num(b.option);
  return editorOptionCollator.compare(a.option,b.option);
}
/** Keep actual supplier SKU, print width and height coupled to the selected
 * orientation. Both fields update the same option ID, not a visual-only state.
 */
function PuzzleVariantControls({variants,selected,onChange}:{
  variants:typeof catalog;selected:typeof catalog[number];
  onChange:(id:string)=>void;
}){
 const current=puzzleDetails(selected.option);
 if(!current)return null;
 const options=variants.map(row=>({row,details:puzzleDetails(row.option)}))
   .filter((item):item is {row:typeof catalog[number];details:NonNullable<ReturnType<typeof puzzleDetails>>}=>!!item.details);
 const counts=[...new Set(options.map(item=>item.details.count))]
   .sort((a,b)=>Number(a)-Number(b));
 const directions=["horizontal","vertical"] as const;
 function choose(count:string,orientation:"horizontal"|"vertical"){
   const match=options.find(item=>item.details.count===count&&item.details.orientation===orientation)
     ??options.find(item=>item.details.count===count);
   if(match)onChange(match.row.id);
 }
 const style={width:"100%",minHeight:43,padding:"10px 12px",
   border:"1px solid #ccbcb0",borderRadius:8,background:"white",
   color:"#342e32",fontSize:15};
 return <div style={{display:"grid",gap:12,gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))"}}>
   <label style={{display:"grid",gap:6,fontWeight:700,fontSize:14}}>
     Puzzle pieces
     <select aria-label="Puzzle piece count" value={current.count}
       onChange={e=>choose(e.target.value,current.orientation)} style={style}>
       {counts.map(count=><option key={count} value={count}>{count} pieces</option>)}
     </select>
   </label>
   <label style={{display:"grid",gap:6,fontWeight:700,fontSize:14}}>
     Orientation
     <select aria-label="Puzzle orientation" value={current.orientation}
       onChange={e=>choose(current.count,e.target.value as "horizontal"|"vertical")}
       style={style}>
       {directions.filter(orientation=>options.some(item=>
         item.details.count===current.count&&item.details.orientation===orientation))
         .map(orientation=><option key={orientation} value={orientation}>
           {orientation==="vertical"?"Vertical / Portrait":"Horizontal / Landscape"}
         </option>)}
     </select>
   </label>
 </div>;
}
/** Actual Printify size/color combinations, not invented dropdown values.
 * If a combination doesn't exist, choose the nearest real supplier
 * variant rather than claiming a nonexistent size/color is for sale.
 */
function BabyKidsVariantPickers({variants,selected,onChange}:{
  variants:typeof catalog;selected:typeof catalog[number];
  onChange:(id:string)=>void;
}){
  const rows=variants.filter(v=>v.name===selected.name&&
    parseBabyKidsSizeColor(v.option).valid);
  const current=parseBabyKidsSizeColor(selected.option);
  const sizes=Array.from(new Set(rows.map(v=>
    parseBabyKidsSizeColor(v.option).size))).sort(compareBabyKidsSizes);
  const colors=Array.from(new Set(rows.map(v=>
    parseBabyKidsSizeColor(v.option).color))).sort((a,b)=>
      a.localeCompare(b,undefined,{sensitivity:"base"}));
  function choose(size:string,color:string,priority:"size"|"color"){
    const exact=rows.find(v=>{const x=parseBabyKidsSizeColor(v.option);
      return x.size===size&&x.color===color});
    const alternative=rows.find(v=>{const x=parseBabyKidsSizeColor(v.option);
      return priority==="size"?x.size===size:x.color===color});
    const next=exact??alternative;
    if(next)onChange(next.id);
  }
  return <div style={{display:"grid",gridTemplateColumns:
    "repeat(auto-fit,minmax(140px,1fr))",gap:12}}>
    <label style={{display:"grid",gap:6,fontWeight:700,fontSize:14}}>
      Size
      <select value={current.size} onChange={e=>
        choose(e.target.value,current.color,"size")}
        style={{width:"100%",padding:11,border:"1px solid #ccbcb0",
          borderRadius:8,background:"white",color:"#333"}}>
        {sizes.map(size=><option key={size} value={size}>{size}</option>)}
      </select>
    </label>
    <label style={{display:"grid",gap:6,fontWeight:700,fontSize:14}}>
      Color
      <select value={current.color} onChange={e=>
        choose(current.size,e.target.value,"color")}
        style={{width:"100%",padding:11,border:"1px solid #ccbcb0",
          borderRadius:8,background:"white",color:"#333"}}>
        {colors.map(color=><option key={color} value={color}>{color}</option>)}
      </select>
      <span style={{display:"flex",alignItems:"center",gap:6,fontSize:12}}>
        <span aria-hidden="true" style={{background:colorSwatchColor(current.color),
          width:19,height:19,border:"1px solid #8c8384",borderRadius:4}}/>
        Actual supplier color selection
      </span>
    </label>
  </div>;
}
/** "front_left_chest" → "Front left chest"; print-ready files are 300 pixels per inch. */
function spotLabel(position:string){
  const words=position.replace(/_(?:dtf|dtg|sublimation|embroidery)$/,"").split("_").filter(Boolean);
  const s=words.join(" ");return s?s[0].toUpperCase()+s.slice(1):"Front";
}
function printInches(w:number,h:number){
  const r=(n:number)=>Math.round(n/300*2)/2;
  const wi=r(w),hi=r(h);if(!(wi>0&&hi>0))return "";
  return (wi*hi<=20?"a small area, about ":"print area about ")+wi+" × "+hi+" in";
}
/** Show the first-order 10% note once it is on for real shoppers. */
const WELCOME_SHOWN = true;
/** Read-only copy for the owner print-area check (12/25). */
export const EDITOR_PRINT_SIZES:ReadonlyArray<{id:string;width:number;height:number;position:string}>=catalog;
export default function UniversalPage() {
  const [variant,setVariant]=useState<string|null>(null);
  const [ready,setReady]=useState(false);
  const [babyEditorOptions,setBabyEditorOptions]=useState<Array<(typeof catalog)[number]>>([]);
  const [ownerEditorOptions,setOwnerEditorOptions]=useState<Array<(typeof catalog)[number]>>([]);
  // Catalog product id, kept for real on-product previews.
  const [expansionBlueprintId,setExpansionBlueprintId]=useState<number|null>(null);
  useEffect(()=>{
    let active=true;
    const sync=async()=>{
      const params=new URLSearchParams(window.location.search);
      const id=params.get("variant");
      const known=BABY_KIDS_SALE_OPTIONS.find(v=>String(v.variantId)===id);
      const styleRaw=params.get("babyStyle");
      let baby=known??BABY_KIDS_SALE_OPTIONS.find(v=>String(v.style)===styleRaw);
      if(!baby&&id&&/^[1-9][0-9]{1,8}$/.test(id)&&
         !catalog.some(p=>p.id===id)){
        try{
          const lookup=await fetch("/api/baby-kids/resolve-style?variantId="+id,
            {cache:"no-store"});
          const data=lookup.ok?await lookup.json():null;
          baby=BABY_KIDS_SALE_OPTIONS.find(v=>v.style===data?.style&&
            v.title===data?.title);
        }catch{/* This is not an approved Baby & Kids variant. */}
      }
      if(baby){
        setReady(false);
        try{
          const response=await fetch("/api/baby-kids/catalog?style="+baby.style,
            {cache:"no-store"});
          if(!response.ok)throw new Error("Supplier specifications unavailable.");
          const data=await response.json();
          const selectedId=id?Number(id):0;
          const all=Array.isArray(data.variants)?data.variants:[];
          const chosen=all.filter((v:{variantId:number;inStock?:boolean})=>v.variantId===selectedId&&v.inStock!==false);
          if(data.title!==baby.title||data.blueprintId!==baby.blueprintId||
             data.providerId!==baby.providerId||chosen.length!==1||
             !parseBabyKidsSizeColor(chosen[0].option).valid||
             !Number.isSafeInteger(selectedId)||
             !Number.isSafeInteger(chosen[0].width)||
             !Number.isSafeInteger(chosen[0].height)||
             chosen[0].width<100||chosen[0].height<100||
             !["dtg","dtf"].includes(chosen[0].decorationMethod))
            throw new Error("Supplier printing dimensions or size/color no longer match.");
          const source=SELECTED_NEW_ARRIVALS.find(v=>
            v.title===baby.title&&v.blueprintId===baby.blueprintId);
          if(!source?.sourceImage)throw new Error("Supplier photograph is unavailable.");
          if(!active)return;
          const validOptions=all.filter((v:{
            variantId:number;option:string;width:number;height:number;
            position:string;decorationMethod:string;inStock?:boolean
          })=>Number.isSafeInteger(v.variantId)&&v.inStock!==false&&
            typeof v.option==="string"&&parseBabyKidsSizeColor(v.option).valid&&
            Number.isSafeInteger(v.width)&&Number.isSafeInteger(v.height)&&
            v.width>=100&&v.height>=100&&typeof v.position==="string"&&
            ["dtg","dtf"].includes(v.decorationMethod));
          setBabyEditorOptions(validOptions.map((v:{
            variantId:number;option:string;width:number;height:number;
            position:string
          })=>({id:String(v.variantId),name:baby.title,
            option:v.option,width:v.width,height:v.height,
            position:v.position,referenceImage:source.sourceImage})));
          setVariant(String(selectedId));
        }catch{
          if(!active)return;
          setBabyEditorOptions([]);setVariant(null);
        }finally{if(active)setReady(true);}
      }else{
        let blueprintId=Number(params.get("blueprintId"));
        const editKey=params.get("cartEdit");
        if(!(blueprintId>0)&&editKey){
          const item=readCart().find(i=>i.productType+"|"+i.artworkHash===editKey);
          let fromItem=Number(item?.blueprintId);
          if(!(fromItem>0)&&item?.editorHref){
            try{fromItem=Number(new URL(item.editorHref,window.location.origin).searchParams.get("blueprintId"));}catch{}
          }
          if(fromItem>0)blueprintId=fromItem;
        }
        // Owner 12/27: an old saved design or link may lack the product number; look it up.
        if(!(blueprintId>0)&&id&&/^[1-9][0-9]{1,8}$/.test(id)&&!catalog.some(p=>p.id===id)){
          try{
            const r=await fetch("/api/expansion-blueprint-for-variant?variantId="+id);
            const j=r.ok?await r.json():null;
            if(Number.isSafeInteger(j?.blueprintId)&&j.blueprintId>0)blueprintId=j.blueprintId;
          }catch{/* fall back to the product list */}
        }
        if(id&&/^[1-9][0-9]{1,8}$/.test(id)&&
           Number.isSafeInteger(blueprintId)&&blueprintId>0){
          setReady(false);
          try{
            const response=await fetch("/api/expansion-editor-options?blueprintId="+blueprintId,
              {cache:"no-store"});
            const data=response.ok?await response.json():null;
            const rows=Array.isArray(data?.options)?data.options:[];
            // Owner 1/1: one of her own designs may be saved in a size/color the shop doesn't sell.
            // Open the same product in one it does (white if there is one), not an empty page.
            let openId=id;
            if(params.has("own")&&rows.length&&!rows.some((p:{variantId:number})=>String(p.variantId)===id))
              openId=String((rows.find((p:{option?:string})=>/\bwhite\b/i.test(p.option??""))??rows[0]).variantId);
            const matches=rows.filter((p:{variantId:number})=>String(p.variantId)===openId);
            if(matches.length===1&&active){
              const selections=rows.filter((p:{
                variantId:number;width:number;height:number;position:string
              })=>Number.isSafeInteger(p.variantId)&&p.variantId>0&&
                Number.isSafeInteger(p.width)&&p.width>=100&&
                Number.isSafeInteger(p.height)&&p.height>=100&&
                typeof p.position==="string"&&/^[a-z_]+$/.test(p.position));
              setOwnerEditorOptions(selections.map((p:{
                variantId:number;title:string;option:string;width:number;
                height:number;position:string;image:string
              })=>({id:String(p.variantId),name:p.title,option:p.option,
                width:p.width,height:p.height,position:p.position,
                referenceImage:p.image??""})));
              setExpansionBlueprintId(blueprintId);
              setVariant(openId);setReady(true);return;
            }
          }catch{/* Keep legacy edit choices, no invented supplier SKU. */}
        }
        if(!active)return;
        const known=!!id&&catalog.some(p=>p.id===id&&(offeredInEditor(p)||safeLinkedEditorVariant(p)));
        // Owner 1/1: that product isn't sold here: keep the design and pick another product.
        const own=params.get("own");
        if(!known&&own){
          window.location.replace("/creative-studio/products?fromStudio=1&unavailable=1"+(/^[a-z]{3,12}$/.test(own)?"&q="+own:""));
          return;
        }
        setVariant(known?id:null);
        setReady(true);
      }
    };
    void sync();
    window.addEventListener("popstate",sync);
    return ()=>{active=false;window.removeEventListener("popstate",sync);};
  },[]);
  const standardProducts=catalog.filter(offeredInEditor);
  const directlySelected=variant?catalog.find(p=>p.id===variant&&safeLinkedEditorVariant(p)):null;
  // A verified blueprint-specific supplier option must take precedence
  // over any legacy variant ID with older print geometry. Never export art
  // using a stale static print area for a newly recovered product.
  const productChoices=[...ownerEditorOptions,...babyEditorOptions,...standardProducts,
    ...(directlySelected&&!standardProducts.some(p=>p.id===directlySelected.id)
      ?[directlySelected]:[])];
  const availableProducts=productChoices.filter((p,index)=>
    productChoices.findIndex(x=>x.id===p.id)===index);
  const product=availableProducts.find(p=>p.id===variant);
  const gallery=usePrintifyGallery(product?.name==="Puzzle"
    ?"Puzzle (110, 252, 520, 1014-piece)":product?.name??"",
    product?.referenceImage?[product.referenceImage]:[]);
  const [galleryIndex,setGalleryIndex]=useState<number|null>(null);
  useEffect(()=>setGalleryIndex(null),[variant]);
  // The editor displays the same small U.S.-eligible assortment as the shop.
  if(!ready)return <p style={{textAlign:"center"}}>Loading selected product…</p>;
  if(!product)return <div style={{padding:30,textAlign:"center"}}>
     {typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("cartEdit")
       ?<p role="status" style={{margin:"0 auto 14px",maxWidth:520,padding:"10px 14px",borderRadius:10,
          background:"#FBEAEA",color:"#7A2E3A",fontWeight:700}}>
          We couldn't reopen this cart item. It was added before this fix. Please remove it from
          your cart, design it again and tap Add to cart. <a href="/cart">Back to cart</a></p>:null}
     <h2>Select a product</h2><p>Choose a product from our organized collection to start designing.</p>
     <Link href="/creative-studio/products">Browse all products</Link>
   </div>;

  function chooseProduct(id:string){
    const url=new URL(window.location.href);
    const selected=availableProducts.find(p=>p.id===id);
    const baby=BABY_KIDS_SALE_OPTIONS.find(v=>v.title===selected?.name);
    if(baby)url.searchParams.set("babyStyle",String(baby.style));
    else url.searchParams.delete("babyStyle");
    // Keep the confirmed Printify blueprint when switching sizes or colors.
    if(!ownerEditorOptions.some(p=>p.id===id))
      url.searchParams.delete("blueprintId");
    url.searchParams.set("variant",id);
    url.searchParams.delete("saved");
    window.history.replaceState(null,"",url.toString());
    setVariant(id);
  }
  // Product choice belongs in the storefront, NOT inside the editor.
  // Only matching options for the product opened by the shopper may change.
  const options=shopEditorOptions((product.name==="Ceramic Ornament, 1-Pack" &&
      product.option.startsWith("Circle /")?
      catalog.filter(p=>p.name===product.name):
      availableProducts.filter(p=>p.name===product.name)).sort(sortEditorVariants),product.id);
  const supplierPhoto=photoForSelectedProduct(product.name,product.option,gallery,
    options.map(p=>p.option),product.referenceImage || shirtPhotos[product.name] || "");
  const selectedGalleryPhoto=galleryIndex!==null?gallery[galleryIndex]??null:null;
  const reference=selectedGalleryPhoto||supplierPhoto.url||"";
  const referenceNote=supplierPhoto.kind==="exact"
    ? "Real supplier photo of the selected shape."
    : supplierPhoto.kind==="cropped"
      ? "Real supplier photo of this ONE selected ornament."
      : "Real supplier photo example. The selected color, size, or puzzle option is shown separately; the photo may show a different variation.";
  const isWooden=product.name==="Wooden Ornaments";
  const isBabyGarment=BABY_KIDS_SALE_OPTIONS.some(v=>v.title===product.name);
  const isShirt=/crew neck|v-neck/i.test(product.name)||isBabyGarment;
  const largerSizeNeedsApproval=isShirt&&
    /^(?:[2-9]XL|XXL|XXXL|XXXXL)$/i.test(product.option.split(" / ")[0]??"")&&
    displayPrices[product.id]===undefined;
  const colorName=selectedColor(product.name,product.option)||"";


  return <>
    <ProductEditor product={product} availableProducts={availableProducts}
      ownerVariantIds={ownerEditorOptions.map(p=>p.id)} onSelectProduct={chooseProduct}
      expansionBlueprintId={expansionBlueprintId}/>
  </>;
}
// Supplier photographs are style references, not verified blank mockup templates.
const shirtPhotos: Record<string,string> = {
  "Classic Crew Neck": "https://images.printify.com/66d81786ae1f0775ec0aef82",
  "Premium Crew Neck": "https://images.printify.com/66d81b70295ea4f038065152",
  "Premium V-Neck": "https://images.printify.com/68de6ccea86faddead05c862",
  "Classic Women's V-Neck": "https://images.printify.com/671b8b355cb8232b49074889"
};
const approximateFabricColors: Record<string,string> = {"Sand": "#d5c3a5", "White": "#ffffff", "Black": "#222222", "Natural": "#e8dfc9", "Navy": "#28354e", "Red": "#b92d36", "Royal": "#3156a2", "Sport Grey": "#b7b7b7", "Ash": "#dedede", "Charcoal": "#55565a", "Light Blue": "#a8c9e5", "Light Pink": "#efc6d1", "Soft Cream": "#f0e4ca", "Forest Green": "#344d3b", "Maroon": "#70323e", "Military Green": "#646b49", "Athletic Heather": "#b5b5b5", "Dark Grey": "#555555", "Solid Black Blend": "#222222", "Aqua": "#36a9bd", "Army": "#575d42", "Asphalt": "#505457", "Autumn": "#b45b36", "Azalea": "#e76b9c", "Baby Blue": "#b6d8ed", "Berry": "#a83e72", "Black Heather": "#393939", "Brown": "#654838", "Cardinal": "#932d40", "Cardinal Red": "#9b253b", "Carolina Blue": "#83add5", "Charity Pink": "#ed81b1", "Coral Silk": "#f58283", "Dark Chocolate": "#49332c", "Dark Grey Heather": "#55565a", "Dark Heather": "#55585b", "Deep Heather": "#777779", "Forest": "#304d3c", "Gold": "#f3b923", "Graphite Heather": "#66686b", "Heather Aqua": "#68b9c0", "Heather Clay": "#b98570", "Heather Columbia Blue": "#83b4d4", "Heather Green": "#719b75", "Heather Ice Blue": "#b8d6e0", "Heather Kelly": "#55a16d", "Heather Mauve": "#b58b94", "Heather Mint": "#a6d9c3", "Heather Navy": "#414f68", "Heather Olive": "#83866b", "Heather Peach": "#edb39e", "Heather Red": "#c45e63", "Heather Team Purple": "#806b9d", "Heather True Royal": "#5378b6", "Heliconia": "#d52d83", "Ice Grey": "#d5d5d3", "Irish Green": "#24994e", "Kelly": "#249b56", "Kiwi": "#9dc34d", "Leaf": "#648c43", "Olive": "#77794b", "Orange": "#ed792b", "Pink": "#ec8cb5", "Purple": "#67448b", "Sapphire": "#168ac0", "Silver": "#c4c6c8", "Soft Pink": "#f4cbd6", "Steel Blue": "#63869d", "Team Purple": "#573e82", "Tropical Blue": "#008cb4", "True Royal": "#315ab1", "Turf Green": "#438849", "Turquoise": "#32b9c1", "Yellow": "#f5d34b", "Yellow Haze": "#f4e7a0"};
/** Fabric color for the design box. Options can be "Size / Color" or
 * "Color / Size" (owner, 12/21: a Black / XL tee showed a white box). */
function fabricColor(option:string) {
  const parts=option.split(/\s*\/\s*/);
  for(const p of [...parts].reverse()){const hex=approximateFabricColors[p];if(hex)return hex;}
  for(const p of [...parts].reverse()){const rgb=colorNameRgb(p);if(rgb)return "#"+rgb.map(n=>n.toString(16).padStart(2,"0")).join("");}
  return undefined;
}
function toteColors(option:string) {
  const colors: Record<string,string> = {"Deep Black":"#252525","Deep Red":"#a62b35","River Blue Navy":"#29384c","Storm Grey":"#77797c","True Royal":"#315ab1","Black":"#252525","Navy":"#28354e","Natural":"#e8dfc9"};
  const parts=option.split(/\s*\/\s*/);
  const found=parts.filter(p=>colors[p]);
  return {body:colors[found[0]] || colors.Natural, handles:colors[found[1] || found[0]] || colors.Natural};
}
function renderPriceWithGreenShipping(text:string){
  const mark="FREE U.S. SHIPPING";
  const index=text.indexOf(mark);
  if(index<0)return text;
  return <>{text.slice(0,index)}
    <span className="novea-free-shipping-text">{mark}</span>
    {text.slice(index+mark.length)}</>;
}
function ProductEditor({product,availableProducts,ownerVariantIds,onSelectProduct,expansionBlueprintId=null}:{
  product:typeof catalog[number];availableProducts:typeof catalog;
  ownerVariantIds:readonly string[];onSelectProduct:(id:string)=>void;
  expansionBlueprintId?:number|null
}) {
  // Customer-chosen print spot (owner, 12/21): front or back on tees,
  // sweatshirts and hoodies; front or left chest on sweaters. The server
  // decides which spots this exact option allows and re-checks at checkout.
  const [spotInfo,setSpotInfo]=useState<{defaultSpot:string;spots:Array<{position:string;width:number;height:number;label:string}>;duplex?:{width:number;height:number}}>({defaultSpot:"",spots:[]});
  const [chosenSpot,setChosenSpot]=useState<string|null>(null);
  useEffect(()=>{
    // Owner 12/31: opens on Front, and changing size or color keeps the spot she picked.
    let alive=true;setSpotInfo({defaultSpot:"",spots:[]});
    if(!/^[1-9][0-9]{1,8}$/.test(String(product.id)))return;
    fetch("/api/merch-print-spots?variantId="+product.id).then(r=>r.ok?r.json():null)
      .then(j=>{if(alive&&j&&Array.isArray(j.spots)&&(j.spots.length>1||(j.duplex&&j.duplex.width>0))){
        const spots=j.spots as Array<{position:string}>;
        setSpotInfo(j);
        setChosenSpot(c=>c&&spots.some(x=>x.position===c)?c:spots.some(x=>x.position==="front")?"front":null);
      }}).catch(()=>{});
    return()=>{alive=false;};
  },[product.id]);
  const pickedSpot=chosenSpot&&chosenSpot!==spotInfo.defaultSpot?spotInfo.spots.find(s=>s.position===chosenSpot):undefined;
  // Owner 12/29: Front & back for cards. The side not on screen waits here.
  const duplexSize=spotInfo.duplex;
  const [side,setSide]=useState<"front"|"back">("front");
  const [otherSide,setOtherSide]=useState<{objects:DesignObject[];background:string;vals?:Record<string,string>}>({objects:[],background:"transparent"});
  useEffect(()=>{setSide("front");setOtherSide({objects:[],background:"transparent"});},[product.id]);
  // Owner 12/25 (Printify template): the bottle cooler sleeve's strip is the
  // front panel on top (upright), the round base in the middle, and the
  // zipper/back panel on the bottom (upside down). Each panel is ~46% of it.
  // Shoppers design one upright panel; the print file gets it on both halves,
  // flipped the right way for the front. OUTPUT_HEIGHT is the real file height.
  const OUTPUT_HEIGHT=pickedSpot?.height??product.height;
  const foldedPanel=/bottle cooler sleeve/i.test(product.name)&&OUTPUT_HEIGHT>(pickedSpot?.width??product.width)*2.5;
  const PRINT_WIDTH=pickedSpot?.width??product.width, PRINT_HEIGHT=foldedPanel?Math.round(OUTPUT_HEIGHT*0.46):OUTPUT_HEIGHT, RATIO=PRINT_WIDTH/PRINT_HEIGHT;
  // The back panel is split down the middle by the zipper (owner's Printify
  // mockups, 12/25), so by default only the front gets the design.
  const [sleeveBack,setSleeveBack]=useState(false);
  const printSpot=pickedSpot?.position??(typeof (product as {position?:unknown}).position==="string"?(product as {position:string}).position:"");
  // The supplier's 1.5 x 72-inch ribbon area is exceptionally narrow.
  // Magnify only the editing view horizontally; the downloaded and
  // confirmed artwork retains its exact 1136 x 21600 print dimensions.
  const ribbonMagnified=product.name==="Ribbon" &&
    PRINT_WIDTH===1136 && PRINT_HEIGHT===21600;
  const productType="keepsake-"+product.id;
  const printsAllFourSockPanels=[...NEXT_SCREEN_11_CANDIDATES,...NEW_EIGHT_CANDIDATES].some(v=>
    v.variantId===Number(product.id)&&v.printPositions.length===4);
  const printsBothSides=NEXT_SCREEN_11_CANDIDATES.some(v=>
    v.variantId===Number(product.id)&&v.printPositions.length===2)||
    SPECIALTY_SALE_OPTIONS.some(v=>v.variantId===Number(product.id)&&
      v.printPositions.length===2)||
    NEW_EIGHT_CANDIDATES.some(v=>v.variantId===Number(product.id)&&
      v.printPositions.length===2);
  const knownBaby=BABY_KIDS_SALE_OPTIONS.find(v=>v.title===product.name);
  // Newly recovered supplier variants are not in the compiled static catalog.
  // Their fixed retail and U.S. shipping must use the live merchandise
  // readiness endpoint, never the old keepsake estimate-only endpoint.
  const isMerchandiseVariant=newSpecialtyIds.has(product.id)||
    ownerVariantIds.includes(product.id)||!catalog.some(v=>v.id===product.id);
  // The public retail for each new size/color stays at the already
  // approved style price. This is DISPLAY ONLY until live availability
  // verifies that exact variant cost and shipping still leave $5.
  const displayPrice=displayPrices[product.id]??knownBaby?.retailCents;
  const [shippingPreview, setShippingPreview] = useState<{
    productName:string;variantId:number;itemPriceCents:number;
    estimatedShippingCents:number;estimatedTotalCents:number;
    shippingMethod:string;disclaimer:string;includedBasicUSShipping?:boolean;
    paidShippingCents?:number;
  } | null>(null);
  const [shippingPreviewLoading, setShippingPreviewLoading] = useState(false);
  const [shippingPreviewError, setShippingPreviewError] = useState("");
  const verifiedPreview=shippingPreview?.variantId===Number(product.id)&&shippingPreview.productName===product.name
    ? shippingPreview : null;
  const displayPriceText=product.id==="71923"&&displayPrice!==undefined
    ? displayMoney(displayPrice)
    : verifiedPreview
      ? verifiedPreview.paidShippingCents!==undefined
        ? displayMoney(verifiedPreview.itemPriceCents)+" + "+displayMoney(verifiedPreview.paidShippingCents)+" U.S. shipping"
        : displayMoney(verifiedPreview.itemPriceCents)
      : shippingPreviewLoading
        ? "Checking price..."
        : "Price not currently available";
  async function checkDraftShipping() {
    if (shippingPreviewLoading || product.id === "71923") return;
    setShippingPreviewLoading(true);
    setShippingPreviewError("");
    setShippingPreview(null);
    try {
      const special=isMerchandiseVariant;
      const response=await fetch(special
        ?"/api/merch-availability?variantId="+encodeURIComponent(product.id)
        :"/api/keepsake-shipping-preview?variantId="+encodeURIComponent(product.id)+
         "&productName="+encodeURIComponent(product.name),{cache:"no-store"});
      const data=await response.json();
      if(special){
        if(!response.ok||data.available!==true||data.variantId!==Number(product.id)||
           data.includedBasicUSShipping!==true||
           !Number.isSafeInteger(data.itemPriceCents)||data.itemPriceCents<=0||
           typeof data.shippingMethod!=="string"||!data.shippingMethod)
          throw new Error("This option is not activated for checkout yet. You can still save a design.");
        setShippingPreview({productName:product.name,variantId:Number(product.id),
          itemPriceCents:data.itemPriceCents,estimatedShippingCents:0,
          estimatedTotalCents:data.itemPriceCents,
          shippingMethod:data.shippingMethod,
          disclaimer:Number.isSafeInteger(data.paidShippingCents)?"Shipping is added at checkout.":"",
          includedBasicUSShipping:true,
          ...(Number.isSafeInteger(data.paidShippingCents)?{paidShippingCents:data.paidShippingCents as number}:{})});
        return;
      }
      if(!response.ok || data.estimateOnly!==true || data.checkoutEnabled!==false ||
        data.variantId!==Number(product.id) || data.productName!==product.name ||
        !Number.isSafeInteger(data.itemPriceCents) ||
        !Number.isSafeInteger(data.estimatedShippingCents) ||
        data.estimatedTotalCents !== data.itemPriceCents+data.estimatedShippingCents ||
        data.includedBasicUSShipping!==true || data.estimatedShippingCents!==0)
        throw new Error(data.error || "Shipping estimate is not available for this option.");
      setShippingPreview(data);
    } catch(err) {
      setShippingPreviewError(err instanceof Error?err.message:"Unable to check shipping.");
    } finally {
      setShippingPreviewLoading(false);
    }
  }
  // Request the all-in price when a customer opens a product so that
  // a shipping-excluded base amount cannot be mistaken for the sale price.
  useEffect(() => {
    if (product.id === "71923") return;
    void checkDraftShipping();
    // A new product selection should trigger its own verified supplier quote.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);
  function displayMoney(cents:number) {
    return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(cents/100);
  }
  const shirtPhoto = shirtPhotos[product.name];
  // The finished-product review uses the same original supplier photo
  // mapping as the catalog and top-of-editor selected product.
  const finalProductPhoto=photoForSelectedProduct(
    product.name,product.option,
    productPhotoGalleries[product.name==="Puzzle"
      ?"Puzzle (110, 252, 520, 1014-piece)":product.name]||[],
    availableProducts.filter(v=>v.name===product.name).map(v=>v.option),
    product.referenceImage||shirtPhoto||""
  );
  const isTote = /tote/i.test(product.name);
  // All eleven approved Baby & Kids garments are wearable fabric even
  // without a preconfigured adult-shirt mockup. Never print a default
  // opaque WHITE rectangle onto a colored shirt or infant bodysuit.
  // The supplier image is still shown as the product reference; this
  // affects only the artwork canvas and its transparency.
  const isVerifiedBabyFabric=BABY_KIDS_SALE_OPTIONS.some(v=>
    v.title===product.name);
  // Anything worn or carried: never print a background box onto the
  // product's own color (only the customer's artwork prints).
  const wearable=/\b(?:t-?shirts?|tees?|shirts?|hoodies?|sweatshirts?|sweaters?|quarter-?zips?|1\/4-?zips?|pullovers?|jackets?|polos?|jerseys?|tanks?|tank tops?|crew ?necks?|v-necks?|raglans?|bodysuits?|onesies?|rompers?|leggings|shorts|joggers|pants|sweatpants|dress(?:es)?|skirts?|caps?|hats?|beanies?|aprons?|bags?|totes?|backpacks?|bandanas?|socks|bibs?|fleece|vests?|cardigans?|scarf|scarves|hip packs?|slings?|duffels?)\b/i.test(product.name);
  const fabricProduct = !!shirtPhoto || isTote || isVerifiedBabyFabric || wearable;
  const shapeText = `${product.name} ${product.option}`.toLowerCase();
  const shape = /heart/.test(shapeText) ? "heart" : /snowflake/.test(shapeText) ? "snowflake" : /stocking/.test(shapeText) ? "stocking" : /tree/.test(shapeText) ? "tree" : /bell/.test(shapeText) ? "bell" : /star/.test(shapeText) ? "star" : /round|circle|keyring tag|soapstone car coaster/.test(shapeText) ? "round" : /oval/.test(shapeText) ? "oval" : "rectangle";
  const ornament = /ornament/i.test(product.name), keyring = /keychain|keyring/i.test(product.name);
  const outline = shape === "star" ? "M50 2 L65 34 L99 39 L74 64 L80 98 L50 82 L20 98 L26 64 L1 39 L35 34 Z" : shape === "heart" ? "M50 96 C40 84 2 56 2 29 C2 2 34 -5 50 20 C66 -5 98 2 98 29 C98 56 60 84 50 96 Z" : shape === "tree" ? "M50 2 L75 33 L65 33 L87 61 L75 61 L98 85 L59 85 L59 99 L41 99 L41 85 L2 85 L25 61 L13 61 L35 33 L25 33 Z" : shape === "bell" ? "M50 3 C25 3 20 25 20 55 L5 83 L95 83 L80 55 C80 25 75 3 50 3 Z M42 86 Q50 105 58 86 Z" : shape === "stocking" ? "M40 2 H91 V61 Q91 98 45 98 H20 Q0 98 3 78 Q5 61 40 60 Z" : shape === "snowflake" ? Array.from({length:12},(_,i)=>{const a=i*Math.PI/6-Math.PI/2,r=i%2?23:49;return `${i?'L':'M'}${50+r*Math.cos(a)} ${50+r*Math.sin(a)}`}).join(' ')+" Z" : shape === "round" || shape === "oval" ? "M50 1 A49 49 0 1 1 49.99 1 Z" : "M1 1 H99 V99 H1 Z";

  const quantityMatch = product.option.match(/(\d+)\s*(?:pcs?|pieces?)/i);
  const included = isMerchandiseVariant ? "One personalized product" : product.id === "71923" ? "One mouse pad" : /puzzle/i.test(product.name) ? `One puzzle (${product.option.split(" ")[0]} pieces)` : /set of 4|corkwood coaster set/i.test(product.name) ? "4 coasters" : quantityMatch ? `${quantityMatch[1]} item(s)` : "Quantity to be confirmed before purchase";
  const displayName = product.name === "Kiss-Cut Stickers" ? "Personalized Stickers" : customerProductName(product.name);
  const defaultTitle="My "+customerProductName(product.name);
  // Only the currently selected product's own approved variants appear in
  // the finished-product review. Switching product/category requires returning
  // to the shop and starting a new product-specific editor session.
  const selectableProducts = availableProducts.some(item => item.id === product.id)
    ? availableProducts : [...availableProducts,product];
  // A registered supplier size/color is valid for free design editing even
  // before its final selling price is approved. Server-side checkout still
  // blocks every unpriced exact SKU. Keep variant selection consistent with
  // the public shop, including 2XL+ sizes.
  const finalOptions = shopEditorOptions(selectableProducts
    .filter(item => item.name === product.name)
    .sort(sortEditorVariants),product.id);
  const currentShirtParts = product.option.split(" / ");
  const hasShirtOptions = /crew neck|v-neck/i.test(product.name) && currentShirtParts.length === 2 &&
    finalOptions.some(item => item.option.includes(" / "));
  const shirtSize = currentShirtParts[0] || "";
  const shirtColor = currentShirtParts[1] || "";
  const shirtSizes = Array.from(new Set(finalOptions.map(item => item.option.split(" / ")[0]))).sort(
    (a,b) => sortEditorVariants({option:a} as typeof catalog[number],{option:b} as typeof catalog[number]));
  const shirtColors = Array.from(new Set(finalOptions
    .filter(item => item.option.startsWith(shirtSize+" / "))
    .map(item => item.option.split(" / ")[1]).filter(Boolean)))
    .sort((a,b) => editorOptionCollator.compare(a,b));
  const [objects, setObjects] = useState<DesignObject[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  // Coloring inside the product tool (owner, 12/21: one tool, not two).
  const [pickingPage, setPickingPage] = useState(false);
  const [showLetters, setShowLetters] = useState(false);
  const [coloring, setColoring] = useState<{objId?: number; lineArt: string; title: string; start?: string; white?: boolean} | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const [draftWarning, setDraftWarning] = useState("");
  const [storedBackground, setBackground] = useState("#ffffff");
  // Owner 12/22: engraving cuts every non-see-through pixel into the metal, so a
  // background box would engrave the whole print area. Only the design is sent.
  const engraved = /engrav/i.test(product.name);
  const background = fabricProduct || engraved ? "transparent" : storedBackground;
  const [approval, setApproval] = useState<{ objects: DesignObject[]; background: string; owner: string | null; blob: Blob } | null>(null);
  const [proof, setProof] = useState<{objects: DesignObject[]; background: string; owner: string | null; blob: Blob; url: string} | null>(null);
  const [proofLoading, setProofLoading] = useState(false);
  useEffect(() => () => { if (proof) URL.revokeObjectURL(proof.url); }, [proof]);
  const hasArtwork = objects.some(obj => obj.type === "photo" ? !!obj.src : !!obj.text?.trim());
  // Owner 12/29: the back counts only when it has something on it.
  const filled = (list: DesignObject[]) => list.some(obj => obj.type === "photo" ? !!obj.src : !!obj.text?.trim());
  const backObjects = side === "back" ? objects : otherSide.objects;
  const frontObjects = side === "front" ? objects : otherSide.objects;
  const duplexActive = !!duplexSize && filled(backObjects);
  function switchSide(to: "front" | "back") {
    if (to === side) return;
    // Owner 12/29: each side keeps its own Personalize boxes (names on the front, details on the back).
    setOtherSide({ objects, background: storedBackground, vals: readyVals });
    setObjects(otherSide.objects); setBackground(otherSide.background); setReadyVals(otherSide.vals ?? {});
    setSelected(null); setSide(to);
  }
  // "Change product": carry this design to any other product, the same way
  // Creative Studio hands artwork to the shop.
  const [switchingProduct,setSwitchingProduct]=useState(false);
  const [switchError,setSwitchError]=useState("");
  async function changeProductKeepingDesign(){
    setSwitchError("");
    if(!hasArtwork){window.location.assign("/creative-studio/products");return;}
    setSwitchingProduct(true);
    try{
      const blob=await generatePrintArtwork(true);
      const src=await new Promise<string>((resolve,reject)=>{
        const r=new FileReader();r.onload=()=>resolve(String(r.result));
        r.onerror=()=>reject(Error("read"));r.readAsDataURL(blob);});
      if(!src.startsWith("data:image/png;base64,")||src.length>4_500_000)
        throw Error("Your design is too large to move. Download a copy or simplify it.");
      // Owner 12/25: carry the separate pieces too (text, photos, coloring
      // page, background), so they stay editable on the next product instead
      // of becoming one flat picture. Falls back to the flat picture if too big.
      const base={src,width:PRINT_WIDTH,height:PRINT_HEIGHT,created:Date.now()};
      const withLayers=JSON.stringify({...base,layers:objects,background:storedBackground});
      try{
        if(withLayers.length>4_500_000)throw Error("big");
        sessionStorage.setItem("novea-studio-product-handoff-v1",withLayers);
      }catch{
        sessionStorage.setItem("novea-studio-product-handoff-v1",JSON.stringify(base));
      }
      window.location.assign("/creative-studio/products?fromStudio=1");
    }catch(e){
      setSwitchError(e instanceof Error&&e.message!=="read"?e.message:"Couldn't move your design. Please try again.");
      setSwitchingProduct(false);
    }
  }
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState("");
  const mousePadCheckout = product.id === "71923" && PRINT_WIDTH === 2925 && PRINT_HEIGHT === 2502;
  const [merchCheckoutEnabled, setMerchCheckoutEnabled] = useState(false);
  const [merchTestCheckoutEnabled, setMerchTestCheckoutEnabled] = useState(false);
  const [testCheckoutNote, setTestCheckoutNote] = useState("");
  useEffect(() => {
    let live = true;
    setMerchCheckoutEnabled(false);
    if (mousePadCheckout) return () => { live = false; };
    fetch("/api/merch-availability?variantId=" + encodeURIComponent(product.id), {
      cache: "no-store"
    }).then(r => r.ok ? r.json() : null).then(data => {
      if (live) setMerchCheckoutEnabled(data?.available === true &&
        data?.variantId === Number(product.id));
    }).catch(() => { if (live) setMerchCheckoutEnabled(false); });
    return () => { live = false; };
  }, [product.id, mousePadCheckout]);
  // A newly activated approved SKU may not exist in the static display-price
  // lookup. Its exact live, shipping-included quote is sufficient for the UI;
  // the checkout endpoint still independently verifies price, supplier and art.
  const canCheckout = mousePadCheckout || (merchCheckoutEnabled &&
    verifiedPreview?.includedBasicUSShipping===true &&
    Number.isSafeInteger(verifiedPreview.itemPriceCents) &&
    verifiedPreview.itemPriceCents>0 && !!verifiedPreview.shippingMethod);
  const [testingCheckout, setTestingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutPaused, setCheckoutPaused] = useState(false);
  const checkoutLock = useRef(false);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setMerchTestCheckoutEnabled(false);
    // Owner 12/25: newer products get their price live (no saved price list),
    // so the owner test box must show for those too.
    if (!accountEmail || mousePadCheckout || (displayPrice === undefined && !verifiedPreview))
      return () => { active = false; };
    supabase.auth.getSession().then(async ({data:{session}}) => {
      if (!session?.access_token || !active) return;
      const response = await fetch("/api/merchandise-test-availability", {
        headers: {Authorization: "Bearer " + session.access_token}, cache:"no-store"
      });
      const result = response.ok ? await response.json() : null;
      if (active) setMerchTestCheckoutEnabled(result?.enabled === true);
      // Owner only (the server sends a note only to the owner): say why the test is off.
      if (active) setTestCheckoutNote(result?.enabled !== true && typeof result?.message === "string" ? result.message : "");
    }).catch(() => { if (active) setMerchTestCheckoutEnabled(false); });
    return () => { active = false; };
  }, [accountEmail, mousePadCheckout, displayPrice, !!verifiedPreview]);
  // A previous product's print proof must never approve a newly selected variant.
  const layoutRef = useRef({id:product.id,width:PRINT_WIDTH,height:PRINT_HEIGHT});
  const proofCurrent = layoutRef.current.id === product.id &&
    proof !== null && proof.objects === objects && proof.background === background && proof.owner === accountEmail;
  const approved = approval !== null && approval.objects === objects && approval.background === background && approval.owner === accountEmail && proofCurrent && approval.blob === proof?.blob;
  useEffect(() => { setApproval(null); }, [objects, background, accountEmail, chosenSpot]);
  useEffect(() => {
    const previous = layoutRef.current;
    if (previous.id === product.id) return;
    layoutRef.current = {id:product.id,width:PRINT_WIDTH,height:PRINT_HEIGHT};
    const oldRatio = previous.width / previous.height;
    const nextRatio = PRINT_WIDTH / PRINT_HEIGHT;
    // Preserve the artwork as editable layers across size, color, shape and even product changes.
    // Resize fitted photos for the new printing proportions; keep manual positions and text.
    setObjects(previousObjects => previousObjects.map(obj => {
      if (obj.type !== "photo") return {...obj};
      const photoAspect = obj.aspect || oldRatio;
      if (obj.fit === "cover" && Math.abs(photoAspect-oldRatio) < .025)
        return {...obj,aspect:nextRatio};
      const oldFit = Math.min(1,photoAspect/oldRatio);
      const newFit = Math.min(1,photoAspect/nextRatio);
      return {...obj,scale:Math.max(3,Math.min(200,obj.scale*newFit/Math.max(oldFit,.001)))};
    }));
    setApproval(null);
    setProof(null);
    setSelected(null);
    setSavedId(null);
    setCheckoutError("");
    setMessage("Your artwork was kept. Review its placement on this option, then confirm again.");
  }, [product.id,PRINT_WIDTH,PRINT_HEIGHT]);
  const [accountReady, setAccountReady] = useState(false);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [savedDesigns, setSavedDesigns] = useState<{id: string; title: string; thumbnail: string | null; product_type: string}[]>([]);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [designTitle, setDesignTitle] = useState(defaultTitle);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  const [designRefresh, setDesignRefresh] = useState(0);
  const openedLink = useRef<string | null>(null);
  const [designsLoading, setDesignsLoading] = useState(false);
  const [designsError, setDesignsError] = useState("");
  const [importing, setImporting] = useState(false);
  const accountRef = useRef<string | null>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      accountRef.current = session?.user.id ?? null;
      setAccountId(accountRef.current);
      setAccountEmail(session?.user.email ?? null);
      setAccountReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Let the whole artwork scroll into view before pinning its bottom edge.
  // A negative sticky offset handles workspaces taller than the viewport;
  // shorter workspaces stay fully visible with a normal top margin.
  const stickyWorkspaceRef = useRef<HTMLElement>(null);
  // "See preview" button: shows only while the preview is scrolled out of view.
  const previewBoxRef = useRef<HTMLDivElement>(null);
  const [previewOffScreen, setPreviewOffScreen] = useState(false);
  useEffect(() => {
    const box = previewBoxRef.current;
    if (!box || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPreviewOffScreen(!e.isIntersecting), { threshold: 0.15 });
    io.observe(box);
    return () => io.disconnect();
  }, []);
  const [stickyWorkspaceTop, setStickyWorkspaceTop] = useState(20);
  useEffect(() => {
    const card = stickyWorkspaceRef.current;
    if (!card) return;
    const updateStickyPosition = () => {
      const cardHeight = card.getBoundingClientRect().height;
      const viewportHeight = window.innerHeight;
      // Owner 12/23: the panel is never taller than the screen (it scrolls
      // inside), so it always pins at the top with the tools in reach.
      void cardHeight; void viewportHeight;
      const nextTop = 12;
      setStickyWorkspaceTop(current =>
        Math.abs(current - nextTop) < 1 ? current : nextTop);
    };
    updateStickyPosition();
    const observer = new ResizeObserver(updateStickyPosition);
    observer.observe(card);
    window.addEventListener("resize", updateStickyPosition);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateStickyPosition);
    };
  }, []);

  const previewRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const drag = useRef<DragState | null>(null);
  // Picture being trimmed by a side tab: the untrimmed image and a small copy for the live view.
  const trim = useRef<{ id: number; img: HTMLImageElement; W: number; H: number; small: HTMLCanvasElement; frame: number; last?: [number, number, number, number] } | null>(null);
  const draggedLayer = useRef<number | null>(null);
  const imageUrls = useRef<string[]>([]);

  // Store a return-after-login backup outside the current tab.
  const draftKey = "novea-keepsake-working-draft-v1";
  // Owner 12/30: a design picked on Originals or the shop must never be replaced by an
  // older unfinished one (her truck and license plate kept coming back).
  const skipDraftRef = useRef(false);
  useEffect(() => {
    try {
      window.localStorage.setItem("novea-return-to-design-v1",
        "/creative-studio/products/editor?variant="+encodeURIComponent(product.id));
    } catch {}
  }, [product.id]);
  const [localBackupChecked,setLocalBackupChecked]=useState(false);
  const [cartBanner,setCartBanner]=useState("");
  useEffect(() => {
    try {
      // Owner 12/29: set when a design was tapped (Originals / shop); read once here.
      const skipDraft = sessionStorage.getItem("novea-skip-draft-v1") === "1";
      skipDraftRef.current = skipDraft;
      sessionStorage.removeItem("novea-skip-draft-v1");
      // Owner 12/25: "Edit design" from the cart brings back that exact design.
      const cartKey = new URLSearchParams(window.location.search).get("cartEdit");
      const fromCart = cartKey ? readCart().find(i => i.productType + "|" + i.artworkHash === cartKey)?.layers : undefined;
      if (cartKey && !fromCart) {
        const inCart = readCart().some(i => i.productType + "|" + i.artworkHash === cartKey);
        setCartBanner(inCart ? "This cart item was added before designs were kept with the cart, so it can't reopen. Remove it from the cart and add it again."
          : "This item isn't in your cart anymore, so its design couldn't be brought back.");
      }
      if (fromCart && Array.isArray(fromCart.objects) && fromCart.objects.length && fromCart.width > 0 && fromCart.height > 0) {
        const factor = Math.min(PRINT_WIDTH / fromCart.width, PRINT_HEIGHT / fromCart.height);
        const layers: DesignObject[] = (fromCart.objects as DesignObject[]).map(o => ({...o,
          x: 50 + (o.x - 50) * fromCart.width * factor / PRINT_WIDTH,
          y: 50 + (o.y - 50) * fromCart.height * factor / PRINT_HEIGHT,
          scale: o.scale * fromCart.width * factor / PRINT_WIDTH,
          aspect: o.aspect || fromCart.width / fromCart.height }));
        setObjects(layers);
        nextId.current = Math.max(0, ...layers.map(o => o.id)) + 1;
        if (validBackground(fromCart.background)) setBackground(fromCart.background);
        // The design is back; don't also reopen the saved copy (it would ask to replace).
        try { const u = new URL(window.location.href); u.searchParams.delete("saved"); window.history.replaceState(null, "", u.toString()); } catch {}
        setCartBanner("Your cart design is back. Make changes, then tap Add to cart to update it.");
        setDraftReady(true);
        return;
      }
      const fromStudio = sessionStorage.getItem("novea-studio-product-handoff-v1");
      if (fromStudio && !new URLSearchParams(window.location.search).has("saved")) {
        const transfer = JSON.parse(fromStudio) as {wordsOnly?:boolean;src?:string;width?:number;height?:number;layers?:DesignObject[];background?:string;place?:{x?:number;y?:number;scale?:number;angle?:number};texts?:Array<{text?:unknown;x?:unknown;y?:unknown;scale?:unknown;angle?:unknown;font?:unknown;color?:unknown}>};
        // Pieces carried from another product (owner 12/25): restore them editable.
        if (Array.isArray(transfer.layers) && transfer.layers.length > 0 && transfer.layers.length <= 60 &&
            typeof transfer.width === "number" && typeof transfer.height === "number" && transfer.width > 0 && transfer.height > 0 &&
            transfer.layers.every(o => o && typeof o === "object" && Number.isFinite(o.id) && (o.type === "photo" || o.type === "text") &&
              Number.isFinite(o.x) && Number.isFinite(o.y) && Number.isFinite(o.scale) &&
              (o.type !== "photo" || (typeof o.src === "string" && (o.src.startsWith("data:image/") || o.src.startsWith("/") || o.src.startsWith("https://")))))) {
          const w = transfer.width, h = transfer.height;
          const factor = Math.min(PRINT_WIDTH / w, PRINT_HEIGHT / h);
          const layers: DesignObject[] = transfer.layers.map(o => ({...o,
            x: 50 + (o.x - 50) * w * factor / PRINT_WIDTH,
            y: 50 + (o.y - 50) * h * factor / PRINT_HEIGHT,
            scale: o.scale * w * factor / PRINT_WIDTH,
            aspect: o.aspect || w / h
          }));
          setObjects(layers);
          nextId.current = Math.max(0, ...layers.map(o => o.id)) + 1;
          setBackground(validBackground(transfer.background) ? transfer.background : "transparent");
          sessionStorage.removeItem("novea-studio-coloring-handoff-v1");
          sessionStorage.removeItem("novea-studio-ready-handoff-v1");
          sessionStorage.removeItem("novea-studio-product-handoff-v1");
          setDraftReady(true);
          return;
        }
        // Owner 12/30: big designs from her Printify products come by link (our own storage).
        const linkedDesign = typeof transfer.src === "string" &&
          /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/novea-option-photos\//.test(transfer.src);
        const wordsOnly = transfer.wordsOnly === true && Array.isArray(transfer.texts) && transfer.texts.length > 0;
        if (!wordsOnly && (typeof transfer.src !== "string" || !(linkedDesign || /^data:image\/png;base64,/.test(transfer.src)) ||
            transfer.src.length > 4_500_000 || typeof transfer.width !== "number" || typeof transfer.height !== "number" ||
            !Number.isFinite(transfer.width) || !Number.isFinite(transfer.height) ||
            transfer.width < 1 || transfer.height < 1 || transfer.width > (linkedDesign ? 20000 : 5000) || transfer.height > (linkedDesign ? 20000 : 5000)))
          throw new Error("Transferred artwork is invalid.");
        const aspect = (transfer.width || 1) / (transfer.height || 1);
        const scale = Math.max(10,Math.min(92,92 * aspect * PRINT_HEIGHT / PRINT_WIDTH));
        const photo:DesignObject = {id:1,type:"photo",src:transfer.src ?? "",x:50,y:50,scale,rotation:0,
          font:"Arial",color:"#222222",bold:false,italic:false,fit:"contain",aspect};
        // Owner 12/30: open her Printify designs in the same spot she put them (mug heart by the handle).
        const pl = transfer.place;
        if (pl && [pl.x, pl.y, pl.scale].every(v => typeof v === "number" && Number.isFinite(v)) &&
            (pl.x as number) >= -0.5 && (pl.x as number) <= 1.5 && (pl.y as number) >= -0.5 && (pl.y as number) <= 1.5 &&
            (pl.scale as number) > 0.02 && (pl.scale as number) <= 4) {
          photo.x = (pl.x as number) * 100; photo.y = (pl.y as number) * 100;
          photo.scale = Math.min(400, (pl.scale as number) * 100);
          photo.rotation = typeof pl.angle === "number" && Number.isFinite(pl.angle) ? pl.angle : 0;
        }
        try { const c = JSON.parse(sessionStorage.getItem("novea-studio-coloring-handoff-v1") || "null") as {lineArt?:string;clearSrc?:string;blankWhite?:boolean}|null;
          if (c && typeof c.lineArt === "string" && /^\/creative-studio\/designs\/v2\/[a-z0-9-]+\.png$/.test(c.lineArt)) {
            photo.lineArt = c.lineArt; photo.blankWhite = c.blankWhite === true;
            // See-through copy: the white one carries it; a see-through pick IS the picture.
            photo.clearSrc = typeof c.clearSrc === "string" && c.clearSrc.startsWith("data:image/png;base64,") ? c.clearSrc : (c.blankWhite ? undefined : transfer.src);
          } } catch {}
        sessionStorage.removeItem("novea-studio-coloring-handoff-v1");
        try { const rd = JSON.parse(sessionStorage.getItem("novea-studio-ready-handoff-v1") || "null") as {readyId?:string}|null;
          if (rd && typeof rd.readyId === "string" && /^[a-z0-9-]{2,60}$/.test(rd.readyId)) photo.readyId = rd.readyId; } catch {}
        sessionStorage.removeItem("novea-studio-ready-handoff-v1");
        // Owner 12/31: her Printify words come over as text she (and shoppers) can edit.
        const words:DesignObject[]=[];
        if (Array.isArray(transfer.texts)) for (const t of transfer.texts.slice(0,12)) {
          const n=(v:unknown,d:number)=>typeof v==="number"&&Number.isFinite(v)?v:d;
          if (typeof t.text!=="string"||!t.text.trim()) continue;
          const lines=t.text.split(/\r?\n/); const longest=Math.max(...lines.map(l=>l.length));
          const widthPct=Math.min(100,Math.max(5,n(t.scale,.5)*100));
          words.push({id:2+words.length,type:"text",text:t.text.slice(0,300),x:Math.min(100,Math.max(0,n(t.x,.5)*100)),y:Math.min(100,Math.max(0,n(t.y,.5)*100)),
            scale:readyTextScale(lines[0]&&longest?"x".repeat(longest):t.text,14,widthPct),rotation:n(t.angle,0),
            font:typeof t.font==="string"&&t.font?t.font:"Arial",color:typeof t.color==="string"&&/^#[0-9a-f]{3,8}$/i.test(t.color)?t.color:"#222222",
            bold:false,italic:false,fit:"contain"});
        }
        setObjects(wordsOnly ? words : [photo,...words]);
        nextId.current = 2 + words.length;
        setBackground("transparent");
        sessionStorage.removeItem("novea-studio-product-handoff-v1");
        setDraftReady(true);
        return;
      }
      const raw = skipDraft ? null : sessionStorage.getItem(draftKey);
      if (raw && !new URLSearchParams(window.location.search).has("saved")) {
        const d = JSON.parse(raw);
        // Only bring back a design that was being made on THIS product.
        if (d.productId === product.id && Array.isArray(d.objects) && d.width > 0 && d.height > 0) {
          const factor = Math.min(PRINT_WIDTH / d.width, PRINT_HEIGHT / d.height);
          const layers: DesignObject[] = d.objects.map((o: DesignObject) => ({...o,
            x: 50 + (o.x - 50) * d.width * factor / PRINT_WIDTH,
            y: 50 + (o.y - 50) * d.height * factor / PRINT_HEIGHT,
            scale: o.scale * d.width * factor / PRINT_WIDTH,
            aspect: o.aspect || d.width / d.height
          }));
          setObjects(layers);
          nextId.current = Math.max(0, ...layers.map(o => o.id)) + 1;
          if (validBackground(d.background)) setBackground(d.background);
          if (d.back && Array.isArray(d.back.objects) && d.back.objects.length) {
            const backLayers: DesignObject[] = d.back.objects.map((o: DesignObject) => ({...o,
              x: 50 + (o.x - 50) * d.width * factor / PRINT_WIDTH, y: 50 + (o.y - 50) * d.height * factor / PRINT_HEIGHT,
              scale: o.scale * d.width * factor / PRINT_WIDTH, aspect: o.aspect || d.width / d.height }));
            setOtherSide({ objects: backLayers, background: validBackground(d.back.background) ? d.back.background : "transparent" });
            nextId.current = Math.max(nextId.current, ...backLayers.map(o => o.id + 1));
          }
        }
      }
    } catch { setDraftWarning("Unable to restore your working design."); }
    setDraftReady(true);
  }, []);
  useEffect(() => {
    if (!draftReady) return;
    try {
      // Owner 12/29: keep both sides of a Front & back card.
      const strip = (l: DesignObject[]) => l.map(o => ({...o, clearSrc: undefined, fullSrc: undefined}));
      const frontBg = side === "front" ? storedBackground : otherSide.background, backBg = side === "back" ? storedBackground : otherSide.background;
      sessionStorage.setItem(draftKey, JSON.stringify({productId: product.id, objects: strip(frontObjects), background: frontBg,
        ...(backObjects.length ? {back: {objects: strip(backObjects), background: backBg}} : {}), width: PRINT_WIDTH, height: PRINT_HEIGHT}));
      setDraftWarning("");
    } catch { try { sessionStorage.removeItem(draftKey); } catch {} setDraftWarning("Your working design is too large or browser storage is unavailable. Save your design before switching products or refreshing."); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftReady, objects, storedBackground, PRINT_WIDTH, PRINT_HEIGHT, side, otherSide]);

  useEffect(()=>{
    if(!draftReady)return;
    let active=true;
    const saved=new URLSearchParams(window.location.search).has("saved");
    if(saved||skipDraftRef.current){setLocalBackupChecked(true);return;}
    void (async()=>{
      try{
        // The existing tab draft restores first. If that tab was closed or
        // the user signed in elsewhere, fall back to persistent local storage.
        if(objects.length===0){
          const d=await readLocalDesign<{
            productId?:string;objects:DesignObject[];background:string;width:number;height:number
          }>(draftKey);
          if(active&&d&&d.productId===product.id&&Array.isArray(d.objects)&&d.objects.length>0&&
             d.width>0&&d.height>0){
            const factor=Math.min(PRINT_WIDTH/d.width,PRINT_HEIGHT/d.height);
            const layers=d.objects.map(o=>({...o,
              x:50+(o.x-50)*d.width*factor/PRINT_WIDTH,
              y:50+(o.y-50)*d.height*factor/PRINT_HEIGHT,
              scale:o.scale*d.width*factor/PRINT_WIDTH,
              aspect:o.aspect||d.width/d.height
            }));
            setObjects(layers);
            nextId.current=Math.max(0,...layers.map(o=>o.id))+1;
            if(validBackground(d.background))
              setBackground(d.background);
            setDraftWarning("");
            setMessage("Your previous working design was restored. Review it before checkout.");
          }
        }
      }catch{}
      finally{if(active)setLocalBackupChecked(true);}
    })();
    return()=>{active=false;};
  },[draftReady]);
  useEffect(()=>{
    if(!localBackupChecked||new URLSearchParams(window.location.search).has("saved"))return;
    const state={productId:product.id,objects,background:storedBackground,width:PRINT_WIDTH,height:PRINT_HEIGHT};
    const timer=window.setTimeout(()=>{
      void writeLocalDesign(draftKey,state).then(()=>setDraftWarning("")).catch(()=>{
        setDraftWarning("Browser backup is unavailable. Download your design before leaving.");
      });
    },350);
    return()=>window.clearTimeout(timer);
  },[localBackupChecked,objects,storedBackground,PRINT_WIDTH,PRINT_HEIGHT]);

  const active = objects.find(
    (obj) => obj.id === selected
  );
  // Owner 12/25: picking or unpicking something opens/closes the tool panel
  // above the design, which made the design jump under the pointer. Keep it
  // in the same spot on screen by scrolling by the same amount.
  const anchorTop = useRef<number | null>(null);
  const toolsRef = useRef<HTMLDivElement | null>(null);
  const [toolsMinH, setToolsMinH] = useState(0);
  useLayoutEffect(() => {
    const h = toolsRef.current?.scrollHeight ?? 0;
    if (h > toolsMinH) setToolsMinH(h);
  });
  useLayoutEffect(() => {
    const was = anchorTop.current; anchorTop.current = null;
    const el = previewRef.current;
    if (was === null || !el) return;
    const shift = el.getBoundingClientRect().top - was;
    if (Math.abs(shift) < 2) return;
    const box = stickyWorkspaceRef.current;
    if (box && box.scrollHeight > box.clientHeight + 2 && getComputedStyle(box).overflowY !== "visible") box.scrollTop += shift;
    else window.scrollBy(0, shift);
  }, [selected, active?.type]);

  const activeIndex = objects.findIndex(
    (obj) => obj.id === selected
  );

  useEffect(() => {
    return () => {
      imageUrls.current.forEach((url) =>
        URL.revokeObjectURL(url)
      );
    };
  }, []);

  // Owner 12/27: blank text boxes left behind (from tapping Add text) are
  // cleared when something else is picked, so the layer list stays tidy.
  useEffect(() => {
    setObjects(prev => prev.some(o => o.type === "text" && !o.text?.trim() && o.id !== selected)
      ? prev.filter(o => !(o.type === "text" && !o.text?.trim() && o.id !== selected)) : prev);
  }, [selected]);
  function selectObject(id: number) {
    setSelected(id);
    previewRef.current?.focus({
      preventScroll: true,
    });
  }

  function updateObject(
    id: number,
    changes: Partial<DesignObject>
  ) {
    setObjects((previous) =>
      previous.map((obj) =>
        obj.id === id
          ? { ...obj, ...changes }
          : obj
      )
    );
    setMessage("");
  }

  // One photo placement action for the workspace and finished-product preview.
  // Prefer the selected photo, otherwise use the topmost photo in the design.
  const placementPhoto = active?.type === "photo" ? active :
    [...objects].reverse().find(obj => obj.type === "photo");
  async function applyPhotoPlacement(mode: "cover" | "contain") {
    const target = placementPhoto;
    if (!target?.src || checkoutLock.current || importing || testingCheckout) return;
    if (mode === "cover") {
      updateObject(target.id, {
        fit: "cover", aspect: RATIO, scale: 100, x: 50, y: 50, rotation: 0
      });
      setSelected(target.id);
      return;
    }
    try {
      const image = await loadImage(target.src);
      const imageAspect = image.naturalWidth / image.naturalHeight;
      updateObject(target.id, {
        fit: "contain", aspect: imageAspect,
        scale: 92 * Math.min(1, imageAspect / RATIO),
        x: 50, y: 50, rotation: 0
      });
      setSelected(target.id);
    } catch {
      setError("Unable to fit this photo. Please upload it again.");
    }
  }

  function deleteObject(id: number) {
    setObjects((previous) =>
      previous.filter((obj) => obj.id !== id)
    );

    setSelected((previous) =>
      previous === id ? null : previous
    );

    setMessage("");

    if (fileRef.current) {
      fileRef.current.value = "";
    }

    previewRef.current?.focus({
      preventScroll: true,
    });
  }

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (checkoutLock.current || saveLock.current) return;
      const target = e.target as HTMLElement | null;

      if (
        target?.closest(
          "input, textarea, select, [contenteditable='true']"
        )
      ) {
        return;
      }

      if (
        selected !== null &&
        (e.key === "Delete" || e.key === "Backspace")
      ) {
        e.preventDefault();

        setObjects((previous) =>
          previous.filter(
            (obj) => obj.id !== selected
          )
        );

        setSelected(null);
        setMessage("");

        if (fileRef.current) {
          fileRef.current.value = "";
        }
      }

      if (e.key === "Escape") {
        setSelected(null);
      }
    }

    window.addEventListener("keydown", handleKey);

    return () =>
      window.removeEventListener("keydown", handleKey);
  }, [selected]);

  useEffect(() => {
    let cancelled = false;
    setSavedDesigns([]);
    setDesignsError("");
    setDesignsLoading(!!accountId);
    if (accountId) {
      void (async () => {
        try {
          const { data, error } = await supabase.from("saved_designs")
            .select("id,title,product_type,thumbnail:design_data->>thumbnail")
            // Owner 12/27: show designs saved on ANY product, so one made on a tumbler can go on this item too.
            .eq("user_id", accountId).or("product_type.eq.creative-studio,product_type.like.keepsake-%")
            .order("updated_at", { ascending: false });
          if (error) throw error;
          if (!cancelled) setSavedDesigns(data ?? []);
        } catch {
          if (!cancelled) setDesignsError("Unable to load saved designs. Refresh to try again.");
        } finally {
          if (!cancelled) setDesignsLoading(false);
        }
      })();
    }
    return () => { cancelled = true; };
  }, [accountId, designRefresh]);

  useEffect(() => {
    setSavedId(null);
    setDesignTitle(defaultTitle);
    openedLink.current = null;
  }, [accountId]);

  useEffect(() => {
    if (!accountId || designsLoading) return;
    const id = new URLSearchParams(window.location.search).get("saved");
    if (id && openedLink.current !== id && savedDesigns.some(d => d.id === id && d.product_type === productType)) {
      openedLink.current = id;
      void importSavedDesign(id);
    } else if (id && openedLink.current !== id && !designsError) {
      openedLink.current = id;
      setError("We couldn't find this saved design on this product. Check My Designs.");
    }
  }, [accountId, designsLoading, savedDesigns]);

  async function saveProductDesign(asNew: boolean) {
    if (saveLock.current || checkoutLock.current || importing || !accountId || !hasArtwork) return;
    const owner = accountId;
    const title = designTitle.trim() || defaultTitle;
    saveLock.current = true;
    setSaving(true); setError(""); setMessage("");
    try {
      // Owner 12/29: a Front & back card saves both sides (front first).
      const savable = (list: DesignObject[]) => Promise.all(list.map(async obj => {
        if (obj.type !== "photo" || !obj.src || !obj.src.startsWith("blob:")) return {...obj, clearSrc: undefined, fullSrc: undefined};
        const b = await (await fetch(obj.src)).blob();
        const src = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = () => reject(new Error("Unable to save photo.")); r.readAsDataURL(b); });
        return {...obj, src, fullSrc: undefined};
      }));
      const backSave = duplexSize && filled(backObjects) ? { objects: await savable(backObjects), background: side === "back" ? storedBackground : otherSide.background } : null;
      const frontBackground = side === "front" ? background : otherSide.background;
      const layers = await Promise.all(frontObjects.map(async obj => {
        if (obj.type !== "photo" || !obj.src || !obj.src.startsWith("blob:")) return {...obj, clearSrc: undefined, fullSrc: undefined};
        const blob = await (await fetch(obj.src)).blob();
        const src = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Unable to save photo."));
          reader.readAsDataURL(blob);
        });
        return {...obj, src, fullSrc: undefined};
      }));
      const blob = await generatePrintArtwork();
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = 360; canvas.height = Math.round(360 / RATIO);
      const ctx = canvas.getContext("2d");
      if (!ctx) { bitmap.close(); throw new Error("Unable to create thumbnail."); }
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      const design_data = {version: 1, format: "keepsake-layers", background: frontBackground, objects: layers, ...(backSave ? {back: backSave} : {}), thumbnail: canvas.toDataURL("image/jpeg", .8), ...(expansionBlueprintId ? {blueprintId: expansionBlueprintId} : {})};
      if (new Blob([JSON.stringify(design_data)]).size > 8 * 1024 * 1024) throw new Error("Design is too large to save. Try smaller photos.");
      if (accountRef.current !== owner) throw new Error("Account changed. Please try again.");
      const values = {title, design_data, updated_at: new Date().toISOString()};
      const query = !asNew && savedId
        ? supabase.from("saved_designs").update(values).eq("id", savedId).eq("user_id", owner).eq("product_type", productType)
        : supabase.from("saved_designs").insert({...values, user_id: owner, product_type: productType});
      const {data, error} = await query.select("id").single();
      if (error || !data) throw new Error("Unable to save design. Please try again.");
      if (accountRef.current !== owner) return;
      setSavedId(data.id); setDesignTitle(title); setDesignRefresh(n => n + 1);
      trackStudioActivity("design-saved");
      setMessage("Product design saved. Your original artwork is unchanged.");
    } catch (err) {
      if (accountRef.current === owner) setError(err instanceof Error ? err.message : "Unable to save design.");
    } finally { saveLock.current = false; setSaving(false); }
  }

  async function deleteSavedDesign(id: string, title: string) {
    if (!accountId || !window.confirm(`Delete "${title || "Untitled Design"}" for good? This can't be undone.`)) return;
    const { error } = await supabase.from("saved_designs").delete().eq("id", id).eq("user_id", accountId);
    if (error) { setDesignsError("Couldn't delete that design. Please try again."); return; }
    setSavedDesigns(prev => prev.filter(d => d.id !== id));
    if (savedId === id) setSavedId(null);
  }

  async function importSavedDesign(id: string) {
    if (importing || saveLock.current || checkoutLock.current || !accountId) return;
    const owner = accountId;
    setImporting(true);
    setDesignsError("");
    try {
      const { data, error } = await supabase.from("saved_designs")
        .select("design_data,title,product_type").eq("id", id).eq("user_id", owner)
        .or("product_type.eq.creative-studio,product_type.like.keepsake-%").single();
      if (error || !data) throw new Error("Unable to open this design.");
      const d = data.design_data;
      const sameProduct = data.product_type === productType;
      if (sameProduct || /^keepsake-/.test(data.product_type)) {
        if (!d || d.version !== 1 || d.format !== "keepsake-layers" || !Array.isArray(d.objects) || !validBackground(d.background)) throw new Error("Unsupported product design.");
        const layers: DesignObject[] = d.objects.map((obj: DesignObject) => {
          if (!obj || !["photo", "text"].includes(obj.type) || ![obj.x,obj.y,obj.scale,obj.rotation].every(Number.isFinite) || obj.scale <= 0 || (obj.type === "photo" && !/^(data:image\/(png|jpeg|webp);base64,|\/(clipart|ready)\/[a-z0-9-]+\.(png|webp)$|https:\/\/[a-z0-9.-]+\.supabase\.co\/storage\/v1\/object\/public\/novea-option-photos\/)/i.test(obj.src || ""))) throw new Error("Invalid saved layer.");
          return {...obj, id: nextId.current++};
        });
        if (accountRef.current !== owner) return;
        if (objects.length && !window.confirm("Replace the current product design?")) return;
        setObjects(layers); setBackground(d.background); setSelected(null); setSide("front");
        const backIn = d.back && Array.isArray(d.back.objects) ? (d.back.objects as DesignObject[]).filter(o => o && ["photo","text"].includes(o.type) && [o.x,o.y,o.scale,o.rotation].every(Number.isFinite) && o.scale > 0 &&
          (o.type !== "photo" || (typeof o.src === "string" && /^(data:image\/(png|jpeg|webp);base64,|\/)/.test(o.src)))).map(o => ({...o, id: nextId.current++})) : [];
        setOtherSide({ objects: backIn, background: d.back && validBackground(d.back.background) ? d.back.background : "transparent" });
        // A design from another product is copied; saving makes a new one for this product.
        setSavedId(sameProduct ? id : null); setDesignTitle(data.title || defaultTitle);
        setError(""); setMessage(sameProduct ? "Product design reopened for editing." : "Design copied from your other product. Check the placement, then save.");
        return;
      }
      if (!d || d.version !== 1 || !Array.isArray(d.items) || !Number.isInteger(d.w) || !Number.isInteger(d.h) || d.w < 1 || d.h < 1 || d.w > 1200 || d.h > 1200 || typeof d.ink !== "string") throw new Error("Unsupported saved design.");
      await document.fonts.ready;
      const factor = Math.max(PRINT_WIDTH / d.w, PRINT_HEIGHT / d.h);
      const layers: DesignObject[] = [];
      function photo(src: string, x: number, y: number, w: number, h: number, rotation = 0, flipX = false, flipY = false) {
        layers.push({ id: nextId.current++, type: "photo", src,
          x: 50 + (x-d.w/2)*factor/PRINT_WIDTH*100,
          y: 50 + (y-d.h/2)*factor/PRINT_HEIGHT*100,
          scale: w*factor/PRINT_WIDTH*100, aspect: w/h, rotation,
          font: "Arial", color: "#222222", bold: false, italic: false, fit: "cover", flipX, flipY });
      }
      if (d.backImage) {
        const im = await loadImage(d.backImage);
        const k = Math.max(d.w/im.width, d.h/im.height);
        photo(d.backImage, d.w/2, d.h/2, im.width*k, im.height*k);
      }
      const ink = await loadImage(d.ink);
      const inkCanvas = document.createElement("canvas");
      inkCanvas.width = d.w; inkCanvas.height = d.h;
      const inkCtx = inkCanvas.getContext("2d");
      if (!inkCtx) throw new Error("Unable to read drawing.");
      inkCtx.drawImage(ink, 0, 0);
      const pixels = inkCtx.getImageData(0, 0, d.w, d.h).data;
      let hasInk = false;
      let solidInk = pixels[3] === 255;
      for (let j=0; j<pixels.length; j+=4) {
        if (pixels[j+3]) hasInk = true;
        if (pixels[j] !== pixels[0] || pixels[j+1] !== pixels[1] || pixels[j+2] !== pixels[2] || pixels[j+3] !== 255) solidInk = false;
      }
      // A completely uniform opaque drawing on a blank studio canvas is a fill,
      // not a photograph. Import it as the editable product background.
      const useInkAsBackground = solidInk && !d.backImage && !d.items.some((i: {kind: string}) => i.kind === "photo");
      const inkBackground = "#" + Array.from(pixels.slice(0, 3)).map(v => v.toString(16).padStart(2, "0")).join("");
      let drawn = false;
      function addInk() { if (!drawn && hasInk && !useInkAsBackground) photo(d.ink, d.w/2, d.h/2, d.w, d.h); drawn = true; }
      for (const i of d.items) {
        if (!i.background) addInk();
        if (i.kind === "photo") {
          await loadImage(i.src);
          photo(i.src, i.x, i.y, i.w, i.h, i.angle, !!i.flipX, !!i.flipY);
        } else if (i.kind === "text") {
          layers.push({ id: nextId.current++, type: "text", text: i.text,
            x: 50+(i.x-d.w/2)*factor/PRINT_WIDTH*100,
            y: 50+(i.y-d.h/2)*factor/PRINT_HEIGHT*100,
            scale: i.h*.8*factor/PRINT_WIDTH*100, rotation: i.angle,
            font: i.font, color: i.color, bold: !!i.bold, italic: !!i.italic,
            fit: "contain", textWidthRatio: i.w/(i.h*.8), align: i.align || "center", outline: !!i.outline, shadow: !!i.shadow });
        }
      }
      addInk();
      if (accountRef.current !== owner) return;
      if (objects.length && !window.confirm("Replace the current product design with this saved design?")) return;
      setBackground(useInkAsBackground ? inkBackground : !d.transparent && /^#[0-9a-f]{6}$/i.test(d.bg) ? d.bg : "#ffffff");
      setObjects(layers);
      setSavedId(null); setDesignTitle(`${data.title || "My Design"} - ${product.name}`.slice(0, 100));
      setSelected(null);
      setError(""); setMessage("Saved design imported as editable layers.");
    } catch (err) {
      if (accountRef.current === owner) {
        setDesignsError(err instanceof Error ? err.message : "Unable to import artwork.");
        // Opened from a link (the cart or My Designs): say so where the shopper is looking.
        if (new URLSearchParams(window.location.search).get("saved") === id)
          setError("We couldn't reopen this design: " + (err instanceof Error ? err.message : "please try again") + " It's still in My Designs.");
      }
    } finally { setImporting(false); }
  }

  async function uploadArtwork(file?: File) {
    if (!file) return;
    if (fileRef.current) fileRef.current.value = "";
    setError(""); setMessage("");
    if (!/^(image\/(png|jpeg|webp))$/.test(file.type) && !(file.type === "" && /\.(png|jpe?g|webp)$/i.test(file.name))) {
      setError("Please select a PNG, JPG or WebP image."); return;
    }
    try {
      const src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Unable to read image"));
        reader.readAsDataURL(file);
      });
      const image = await loadImage(src);
      const imageAspect = image.naturalWidth / image.naturalHeight;
      // Preserve the complete uploaded image inside the printable area on first placement.
      const fitScale = 92 * Math.min(1, imageAspect / RATIO);
      const id = nextId.current++;
      const photo: DesignObject = {id, type: "photo", src, x: 50, y: 50, scale: fitScale, rotation: 0, font: "Arial", color: "#222222", bold: false, italic: false, fit: "contain", aspect: imageAspect};
      setObjects(previous => [...previous, photo]);
      selectObject(id);
      setMessage("Whole photo added without cropping. Choose Fill Product to cover the entire print area (edges may crop), or drag the corners to resize.");
    } catch {
      setError("Unable to open this photo. Try another PNG, JPG or WebP image.");
    }
  }

  useEffect(() => {
    function pasteArtwork(e: ClipboardEvent) {
      if (checkoutLock.current || saveLock.current || importing) return;
      const target = e.target;
      if (target instanceof HTMLElement &&
          target.closest('input, textarea, select, [contenteditable], [role="textbox"]')) return;
      for (const item of Array.from(e.clipboardData?.items ?? [])) {
        if (!/^image\/(png|jpeg|webp)$/.test(item.type)) continue;
        const image = item.getAsFile();
        if (!image) continue;
        e.preventDefault();
        void uploadArtwork(image);
        return;
      }
    }
    window.addEventListener("paste", pasteArtwork);
    return () => window.removeEventListener("paste", pasteArtwork);
  });

  function finishColoring(r: ColorResult) {
    const job = coloring; if (!job) return;
    const aspect = r.width / r.height;
    if (job.objId !== undefined) {
      setObjects(prev => prev.map(o => o.id === job.objId ? {...o, src: r.src, aspect, lineArt: job.lineArt, clearSrc: r.clearSrc, blankWhite: r.blankWhite, fullSrc: undefined, crop: undefined} : o));
      setSelected(job.objId);
    } else {
      const id = nextId.current++;
      const scale = Math.max(10, Math.min(92, 92 * aspect * PRINT_HEIGHT / PRINT_WIDTH));
      const photo: DesignObject = {id, type: "photo", src: r.src, x: 50, y: 50, scale, rotation: 0, font: "Arial", color: "#222222",
        bold: false, italic: false, fit: "contain", aspect, lineArt: job.lineArt, clearSrc: r.clearSrc, blankWhite: r.blankWhite};
      setObjects(prev => [...prev, photo]); setSelected(id);
      if (background === "#ffffff") setBackground("transparent");
    }
    setColoring(null);
    trackStudioActivity("coloring-started", true);
  }
  // Owner 12/26: little pictures (tree, heart, teddy bear…) to add to a design.
  const [pickingClip, setPickingClip] = useState(false);
  function addClipArt(src: string) {
    const id = nextId.current++;
    const scale = Math.max(10, Math.min(40, 28 * PRINT_HEIGHT / PRINT_WIDTH));
    // Each new one lands a little to the side so they don't hide each other.
    const n = objects.filter(o => o.src?.startsWith("/clipart/")).length % 5;
    const pic: DesignObject = {id, type: "photo", src, x: 50 + [0, -18, 18, -18, 18][n], y: 50 + [0, -18, -18, 18, 18][n], scale, rotation: 0, font: "Arial", color: "#222222",
      bold: false, italic: false, fit: "contain", aspect: 1};
    setObjects(prev => [...prev, pic]); setSelected(id); setPickingClip(false);
  }
  const [pickingShape, setPickingShape] = useState(false);
  const [bgBusy, setBgBusy] = useState(false);
  const [shapeColor, setShapeColor] = useState("#652c46");
  function addShape(kind: string) {
    const def = SHAPES.find(x => x.kind === kind); if (!def) return;
    const src = shapePng(kind, shapeColor); if (!src) return;
    const id = nextId.current++;
    const big = def.group === "Frames";
    const scale = def.group === "Lines" ? 70 : big ? Math.max(20, Math.min(80, 70 * def.aspect * PRINT_HEIGHT / PRINT_WIDTH)) : 35;
    const strokePct = scale * Math.max(6, Math.round(Math.min(1200, 1200 / def.aspect) * 0.035)) / 1200;
    const pic: DesignObject = {id, type: "photo", src, x: 50, y: 50, scale, rotation: 0, font: "Arial", color: shapeColor,
      bold: false, italic: false, fit: "contain", aspect: def.aspect, shape: kind, strokePct};
    // Frames, lines and boxes go to the back, so words and photos stay on top and easy to tap.
    setObjects(prev => [pic, ...prev]); setSelected(id); setPickingShape(false);
  }
  const [readyVals, setReadyVals] = useState<Record<string, string>>({});
  const [pickingReady, setPickingReady] = useState(false);
  // Owner 12/28: "Add handwriting" (photo of handwriting → ink only, pick a color).
  const handRef = useRef<HTMLInputElement>(null);
  const [hand, setHand] = useState<{ mask: string; aspect: number; color: string; preview: string; src?: string } | null>(null);
  // Owner 12/28 "we should be able to crop this": pick the part of the photo to use.
  const [handCrop, setHandCrop] = useState<[number, number, number, number]>([0, 0, 0, 0]); // left, top, right, bottom (% cut)
  const [cropping, setCropping] = useState(false);
  async function applyHandCrop() {
    if (!hand?.src) return;
    setHandBusy(true);
    try {
      const img = await loadImage(hand.src);
      const [l, t, r, b] = handCrop, W = img.naturalWidth, H = img.naturalHeight;
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(W * (1 - (l + r) / 100))); cv.height = Math.max(1, Math.round(H * (1 - (t + b) / 100)));
      const cg = cv.getContext("2d"); if (!cg) return;
      cg.drawImage(img, W * l / 100, H * t / 100, cv.width, cv.height, 0, 0, cv.width, cv.height);
      const m = await handwritingMask(cv.toDataURL("image/jpeg", .95));
      if (!m) { setError("No writing found in that part. Make the box bigger."); return; }
      setHand({ ...hand, ...m, preview: await inkColor(m.mask, hand.color) }); setCropping(false);
    } finally { setHandBusy(false); }
  }
  const [handBusy, setHandBusy] = useState(false);
  async function readHandwriting(file?: File) {
    if (handRef.current) handRef.current.value = "";
    if (!file) return;
    setError(""); setMessage(""); setHandBusy(true);
    try {
      const src = await new Promise<string>((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => bad(new Error("read")); r.readAsDataURL(file); });
      const m = await handwritingMask(src);
      if (!m) { setError("We couldn't find writing in that photo. Try a closer photo of dark ink on light paper."); return; }
      setHandCrop([0, 0, 0, 0]); setCropping(true);
      setHand({ ...m, src, color: INKS[0][1], preview: await inkColor(m.mask, INKS[0][1]) });
    } catch { setError("Unable to open this photo. Try another PNG, JPG or WebP image."); }
    finally { setHandBusy(false); }
  }
  async function pickInk(color: string) {
    if (!hand) return;
    setHand({ ...hand, color, preview: await inkColor(hand.mask, color) });
  }
  function addHandwriting() {
    if (!hand) return;
    const id = nextId.current++;
    const fitScale = 80 * Math.min(1, hand.aspect / RATIO);
    const photo: DesignObject = { id, type: "photo", src: hand.preview, x: 50, y: 50, scale: fitScale, rotation: 0, font: "Arial",
      color: hand.color, bold: false, italic: false, fit: "contain", aspect: hand.aspect, hand: true };
    setObjects(previous => [...previous, photo]); selectObject(id); setHand(null);
    setMessage("Handwriting added. Drag it to move, or use the corners to resize.");
  }
  // Owner 12/27: after a big picker (Ready designs, pictures, frames) closes, let the space shrink back.
  const anyPicker = pickingReady || pickingClip || pickingShape;
  useEffect(() => { if (!anyPicker) setToolsMinH(0); }, [anyPicker]);
  // Owner 12/27: a shirt with no placement guide shows Printify's real mockup instead of "not available".
  const [shirtGuideMissing, setShirtGuideMissing] = useState(false);
  useEffect(() => { setShirtGuideMissing(false); }, [product.id]);
  // Designs the owner pulled in from Printify (owner 12/27).
  const [pulled, setPulled] = useState<PulledDesign[]>([]);
  useEffect(() => { void loadPulledDesigns().then(async list => {
    // Owner 12/27: the same design pulled from several products shows once. Older entries have no
    // saved fingerprint, so compare a tiny copy of each picture here.
    // Owner 1/1: now for every entry: the same picture saved twice at different sizes has two fingerprints.
    const tiny = (im: HTMLImageElement): ArrayLike<number> => { try {
      let c = document.createElement("canvas"); c.width = 384; c.height = 384;
      c.getContext("2d")!.drawImage(im, 0, 0, 384, 384);
      for (let n = 192; n >= 24; n /= 2) { const k = document.createElement("canvas"); k.width = n; k.height = n; k.getContext("2d")!.drawImage(c, 0, 0, n, n); c = k; }
      return c.getContext("2d")!.getImageData(0, 0, 24, 24).data; } catch { return []; } };
    // Owner 12/29: a design that opens as a name-box design is listed there instead.
    // The real picture shape decides its size, so it always fits inside the dashed line.
    const marked = await Promise.all(list.filter(d => d.design && !d.readyId && d.inReady !== false).map(async d => {
      try { const im = await loadImage(d.design); return { d: { ...d, aspect: im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : d.aspect }, look: tiny(im) }; }
      catch { return { d, look: [] as ArrayLike<number> }; }
    }));
    const once: typeof marked = [];
    for (const m of marked) {
      const k = once.findIndex(o => !(o.d.designName && m.d.designName && o.d.designName !== m.d.designName) && ((!!m.d.designHash && o.d.designHash === m.d.designHash) ||
        (Math.abs(o.d.aspect / m.d.aspect - 1) < .03 && samePicture(o.look, m.look))));
      if (k < 0) once.push(m); else once[k] = { ...once[k], d: betterNamed(once[k].d, m.d) };
    }
    setPulled(once.map(m => m.d).sort((x, y) => DESIGN_GROUPS.indexOf(designGroup(x)) - DESIGN_GROUPS.indexOf(designGroup(y))));
  }); }, []);
  const pulledReady: ReadyDef[] = pulled.map(d => ({ id: "p-" + d.id,
    // Name the design, not the product it was made on.
    label: designLabel(d), icon: "", name: "",
    group: designGroup(d), thumb: d.design, pieces: [{ kind: "art" as const, src: d.design, aspect: d.aspect, slots: [] }] }));
  // Owner 1/1: her own wedding designs and cards sit right after the built-in wedding ones in Occasions.
  const lastWedding = READY_DESIGNS.reduce((n, r, i) => r.id.startsWith("wedding") ? i : n, -1) + 1;
  const allReady: ReadyDef[] = [...READY_DESIGNS.slice(0, lastWedding), ...pulledReady.filter(r => r.group === "Occasions"),
    ...READY_DESIGNS.slice(lastWedding), ...pulledReady.filter(r => r.group !== "Occasions")];
  // Owner 12/29: cards with a matching back fill both sides.
  const READY_PAIR: Record<string, string> = { "engaged-front": "engaged-back", "wedding-lantern": "wedding-lantern-back",
    "wedding-hydrangea": "wedding-hydrangea-back", "engaged-back": "engaged-front", "wedding-lantern-back": "wedding-lantern",
    "wedding-hydrangea-back": "wedding-hydrangea" };
  const [pairPending, setPairPending] = useState<string | null>(null);
  useEffect(() => {
    if (!pairPending || !duplexSize) return;
    const t = allReady.find(r => r.id === pairPending); setPairPending(null);
    if (!t || filled(otherSide.objects)) return;
    const b = buildReady(t);
    setOtherSide({ objects: b.list, background: "transparent", vals: b.vals });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pairPending, duplexSize]);
  function applyReady(id: string) {
    const t = allReady.find(r => r.id === id); if (!t) return;
    setPickingReady(false);
    if (objects.length && !window.confirm("Replace your current design with this ready-made one?")) return;
    const { list, vals } = buildReady(t);
    const pair = READY_PAIR[t.id];
    if (pair && !filled(otherSide.objects)) setPairPending(pair);
    const handObj = list.find(o => o.hand);
    setObjects(list); setSelected(handObj ? handObj.id : null); setReadyVals(vals);
    setMessage(handObj ? "Pick an ink color above the design, or drag and resize it. You can add text too."
      : pair && duplexSize ? "Use the Personalize box under the ready-made designs. The other side is filled in too: tap " + (side === "front" ? "Back" : "Front") + " at the top to change it."
      : "Use the Personalize box under the ready-made designs. You can still move or change anything.");
  }
  function buildReady(t: ReadyDef): { list: DesignObject[]; vals: Record<string, string> } {
    const R = PRINT_HEIGHT / PRINT_WIDTH, plum = "#652c46", name = t.name || "Johnson", list: DesignObject[] = [];
    const vals: Record<string, string> = {};
    // Fit inside the dashed safe line (1/4 inch in, at most 20% per side), on any product shape.
    const fitW = 100 - 2 * Math.min(20, 75 / PRINT_WIDTH * 100) - 3, fitH = 100 - 2 * Math.min(20, 75 / PRINT_HEIGHT * 100) - 3;
    const ky = fitH / 100, inY = (y: number) => 50 + (y - 50) * ky;
    for (const p of t.pieces) {
      const oid = nextId.current++;
      if (p.kind === "clip") {
        const ar = 900 / 640;
        list.push({ id: oid, type: "photo", src: p.src, x: 50 + (p.x - 50) * fitW / 100, y: inY(p.y), scale: Math.max(4, Math.min(fitW * .6, p.h * ky * 100 * R * ar)),
          rotation: 0, font: "Arial", color: "#222222", bold: false, italic: false, fit: "contain", aspect: ar });
      } else if (p.kind === "art") {
        // Fit the picture inside the safe line, then put the name on its name spot.
        const scale = Math.min(fitW, fitH * p.aspect * R), artH = scale / (p.aspect * R);
        list.push({ id: oid, type: "photo", src: p.src, x: 50, y: 50, scale, rotation: 0, font: "Arial", color: p.hand ? "#1f2f5c" : "#222222",
          bold: false, italic: false, fit: "contain", aspect: p.aspect, ...(p.hand ? { hand: true } : {}) });
        for (const n of p.slots) {
          const nameMax = n.h * scale / p.aspect, nameW = n.w * scale;
          vals[n.key] = n.def;
          list.push({ id: nextId.current++, type: "text", text: n.def, x: 50 + (n.x - .5) * scale, y: 50 + (n.y - .5) * artH,
            scale: readyTextScale(n.def, nameMax, nameW), rotation: 0, font: n.font, color: n.color, bold: false, italic: false,
            fit: "contain", nameTpl: "{name}", nameMax, nameW, nameKey: n.key, nameLabel: n.label });
        }
      } else if (p.kind === "frame") {
        const aspect = (p.w * fitW / 100) / (p.hh * ky * R), scale = p.w * fitW;
        const strokePct = scale * Math.max(6, Math.round(Math.min(1200, 1200 / aspect) * 0.035)) / 1200;
        const color = p.color ?? plum, src = shapePng(p.shape, color, 1200, aspect, strokePct / scale);
        if (src) list.unshift({ id: oid, type: "photo", src, x: 50, y: 50, scale, rotation: 0, font: "Arial", color,
          bold: false, italic: false, fit: "contain", aspect, shape: p.shape, strokePct });
      } else {
        const tpl = p.key && p.text.includes("{name}") ? p.text : p.key ? "{name}" : "";
        const keyVal = p.key ? (p.def ?? p.text) : "";
        const text = p.key ? tpl.replace("{name}", keyVal) : p.text.replace("{name}", name);
        if (p.key) vals[p.key] = keyVal;
        const maxS = p.h * ky * 100 * R, wide = (p.w ?? 1) * fitW - 2;
        list.push({ id: oid, type: "text", text, x: 50, y: inY(p.y), scale: readyTextScale(text, maxS, wide), rotation: 0,
          font: p.font ?? "Georgia", color: p.color ?? plum, bold: p.bold ?? !p.key, italic: !!p.italic, fit: "contain",
          ...(p.shadow ? { shadow: true } : {}),
          ...(p.key ? { nameTpl: tpl, nameMax: maxS, nameW: wide, nameKey: p.key, nameLabel: p.label ?? "Words" } : {}),
          ...(p.curve ? { curve: p.curve } : {}), ...(!p.key && p.text.includes("{name}") ? { nameTpl: p.text, nameMax: maxS, nameW: wide, nameKey: "name", nameLabel: "Family name" } : {}) });
      }
    }
    if (list.some(o => o.nameKey === "name" && o.nameLabel === "Family name")) vals.name = name;
    return { list, vals };
  }
  function changeReadyName(key: string, v: string) {
    setReadyVals(prev => ({ ...prev, [key]: v }));
    const name = v.trim() || " ";
    setObjects(prev => prev.map(o => o.nameTpl && (o.nameKey ?? "name") === key ? { ...o, text: o.nameTpl.replace("{name}", name),
      scale: readyTextScale(o.nameTpl.replace("{name}", name), o.nameMax ?? 10, o.nameW ?? 86) } : o));
  }
  function addText() {
    const id = nextId.current++;

    const textObject: DesignObject = {
      id,
      type: "text",
      text: "",
      x: 50,
      y: 50,
      scale: 7,
      rotation: 0,
      font: "Arial",
      color: "#222222",
      bold: false,
      italic: false,
      fit: "contain",
    };

    setObjects((previous) => [
      ...previous,
      textObject,
    ]);

    setSelected(id);
    setMessage("");

    requestAnimationFrame(() => {
      const field = (document.getElementById(`text-quick-${id}`) ||
        document.getElementById(`text-input-${id}`)) as HTMLTextAreaElement | null;

      field?.focus();
    });
  }

  function startDrag(
    e: PointerEvent<HTMLElement>,
    obj: DesignObject,
    mode: "move" | "resize" | "rotate" | "stretchX" | "stretchY"
  ) {
    e.preventDefault();
    e.stopPropagation();

    if (!previewRef.current) return;

    selectObject(obj.id);

    const bounds =
      previewRef.current.getBoundingClientRect();

    const centerX =
      bounds.left + (obj.x / 100) * bounds.width;

    const centerY =
      bounds.top + (obj.y / 100) * bounds.height;

    const dx = e.clientX - centerX;
    const dy = e.clientY - centerY;

    drag.current = {
      id: obj.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      centerX,
      centerY,
      distance: Math.max(1, Math.hypot(dx, dy)),
      angle: Math.atan2(dy, dx),
      original: { ...obj },
      // Text box width at the start, in em (for the side tabs on text).
      startWidthEm: (() => { const box = (e.currentTarget as HTMLElement).closest(".text-object") as HTMLElement | null;
        if (!box) return undefined; const fs = parseFloat(getComputedStyle(box).fontSize) || 1;
        return box.getBoundingClientRect().width / fs; })(),
    };

    e.currentTarget.setPointerCapture(e.pointerId);
    trim.current = null;
    if ((mode === "stretchX" || mode === "stretchY") && obj.type === "photo" && !obj.shape && obj.src) {
      const img = new Image();
      img.onload = () => {
        if (drag.current?.id !== obj.id) return;
        const W = img.naturalWidth, H = img.naturalHeight, k = Math.min(1, 900 / Math.max(W, H));
        const small = document.createElement("canvas");
        small.width = Math.max(1, Math.round(W * k)); small.height = Math.max(1, Math.round(H * k));
        small.getContext("2d")?.drawImage(img, 0, 0, small.width, small.height);
        trim.current = { id: obj.id, img, W, H, small, frame: 0 };
      };
      // A picture saved on the web (cart, saved designs) has to be copied
      // into the page first, or the browser won't let us cut it.
      const from = obj.fullSrc || obj.src;
      img.onerror = () => setMessage("This picture couldn't be trimmed. Try uploading it again.");
      if (/^https?:/i.test(from)) {
        fetch(from).then(r => { if (!r.ok) throw Error(); return r.blob(); })
          .then(bl => { img.src = URL.createObjectURL(bl); })
          .catch(() => { img.crossOrigin = "anonymous"; img.src = from; });
      } else img.src = from;
    }
  }

  function moveDrag(e: PointerEvent<HTMLElement>) {
    if (!drag.current || !previewRef.current) return;

    const d = drag.current;

    const bounds =
      previewRef.current.getBoundingClientRect();

    if (d.mode === "move") {
      const nx = d.original.x + ((e.clientX - d.startX) / bounds.width) * 100;
      const ny = d.original.y + ((e.clientY - d.startY) / bounds.height) * 100;
      // Owner 12/25: keep pictures inside the print area. A picture that fits
      // stays fully inside; one bigger than the area must still cover it.
      let halfW = 0, halfH = 0;
      if (d.original.type === "photo") {
        const wPx = (d.original.scale / 100) * PRINT_WIDTH, hPx = wPx / (d.original.aspect || RATIO);
        const a = (d.original.rotation * Math.PI) / 180;
        halfW = (Math.abs(wPx * Math.cos(a)) + Math.abs(hPx * Math.sin(a))) / 2 / PRINT_WIDTH * 100;
        halfH = (Math.abs(wPx * Math.sin(a)) + Math.abs(hPx * Math.cos(a))) / 2 / PRINT_HEIGHT * 100;
      }
      const clamp = (v: number, half: number) => half <= 0 ? Math.max(2, Math.min(98, v))
        : half <= 50 ? Math.max(half, Math.min(100 - half, v)) : Math.max(100 - half, Math.min(half, v));
      updateObject(d.id, { x: clamp(nx, halfW), y: clamp(ny, halfH) });
    }

    if (d.mode === "resize") {
      const distance = Math.hypot(
        e.clientX - d.centerX,
        e.clientY - d.centerY
      );

      const scale =
        d.original.scale * (distance / d.distance);

      const nextScale = Math.max(
          d.original.type === "text" ? 1 : 5,
          Math.min(
            d.original.type === "text" ? 40 : 300,
            scale
          )
        );
      updateObject(d.id, {
        scale: nextScale,
        // A frame resized by its corners gets thicker or thinner with it.
        ...(d.original.strokePct ? { strokePct: d.original.strokePct * nextScale / d.original.scale } : {}),
      });
    }

    // Owner 12/27: frames, lines and boxes stretch sideways or up/down only.
    if (d.mode === "stretchX" && d.original.type === "text") {
      const a = (d.original.rotation * Math.PI) / 180;
      const lx = (cx: number, cy: number) => (cx - d.centerX) * Math.cos(a) + (cy - d.centerY) * Math.sin(a);
      const ratio = Math.abs(lx(e.clientX, e.clientY)) / Math.max(1, Math.abs(lx(d.startX, d.startY)));
      if (isCurved(d.original)) {
        // Wider = gentler curve; narrower = more curved.
        const c = d.original.curve as number, mag = Math.max(3, Math.min(100, Math.abs(c) / Math.max(.2, ratio)));
        updateObject(d.id, { curve: Math.sign(c) * mag });
      } else if (d.startWidthEm) {
        // Never narrower than the longest word, so words don't break apart.
        const o = d.original, longest = Math.max(1, ...(o.text ?? "").split(/\s+/).filter(Boolean)
          .map(w => letterWidths(Array.from(w), o.font, o.bold, o.italic).reduce((x, y) => x + y, 0)));
        const side = lx(d.startX, d.startY) >= 0 ? 1 : -1;
        const emPx = Math.max(1, (o.scale / 100) * bounds.width);
        const wrapEm = Math.max(longest * 1.04 + .1, d.startWidthEm + side * (lx(e.clientX, e.clientY) - lx(d.startX, d.startY)) / emPx);
        const shift = side * (wrapEm - d.startWidthEm) * emPx / 2; // screen px along the text
        updateObject(d.id, { wrapEm,
          x: o.x + shift * Math.cos(a) / bounds.width * 100, y: o.y + shift * Math.sin(a) / bounds.height * 100 });
      }
    }
    if ((d.mode === "stretchX" || d.mode === "stretchY") && d.original.type === "photo" && !d.original.shape) {
      // Owner 12/27: side tabs trim a picture (or bring a trimmed part back); the other side stays put.
      const t = trim.current;
      if (t && t.id === d.id) {
        const o = d.original, c0 = o.crop ?? [0, 0, 0, 0];
        const a = (o.rotation * Math.PI) / 180;
        const local = (cx: number, cy: number) => {
          const dx = cx - d.centerX, dy = cy - d.centerY;
          return { x: dx * Math.cos(a) + dy * Math.sin(a), y: -dx * Math.sin(a) + dy * Math.cos(a) };
        };
        const now = local(e.clientX, e.clientY), was = local(d.startX, d.startY);
        const k = PRINT_WIDTH / bounds.width;
        const wPx = (o.scale / 100) * PRINT_WIDTH, hPx = wPx / (o.aspect || 1);
        const visW = t.W * (1 - c0[0] - c0[2]), visH = t.H * (1 - c0[1] - c0[3]);
        const kx = wPx / visW, ky = hPx / visH; // print px per picture px, each way
        const c: [number, number, number, number] = [...c0];
        let newW = wPx, newH = hPx, shiftX = 0, shiftY = 0;
        // Owner 12/27 "both": drag in = un-stretch first, then trim; drag out = bring trimmed part back, then stretch.
        const axis = (horiz: boolean) => {
          const side = (horiz ? was.x : was.y) >= 0 ? 1 : -1;
          let g = side * ((horiz ? now.x - was.x : now.y - was.y)) * k;
          const flip = horiz ? !!o.flipX : !!o.flipY;
          const i = horiz ? ((side > 0) !== flip ? 2 : 0) : ((side > 0) !== flip ? 3 : 1);
          const j = horiz ? 2 - i : 4 - i, span = horiz ? t.W : t.H;
          const size = horiz ? wPx : hPx, myK = horiz ? kx : ky, otherK = horiz ? ky : kx, vis = horiz ? visW : visH;
          let out = size;
          if (g > 0) {
            const use = Math.min(g, c0[i] * span * myK);
            c[i] = c0[i] - use / (myK * span); g -= use; out = size + use + g;
          } else {
            g = -g;
            const extra = Math.max(0, size - vis * otherK), use = Math.min(g, extra);
            g -= use;
            c[i] = Math.min(1 - c[j] - .05, c0[i] + g / (otherK * span));
            out = size - use - (c[i] - c0[i]) * otherK * span;
          }
          out = Math.max((horiz ? PRINT_WIDTH : PRINT_HEIGHT) * .03, out);
          if (horiz) { newW = out; shiftX = side * (out - size) / 2; } else { newH = out; shiftY = side * (out - size) / 2; }
        };
        axis(d.mode === "stretchX");
        const stretched = Math.abs((newW / (t.W * (1 - c[0] - c[2]))) / (newH / (t.H * (1 - c[1] - c[3]))) - 1) > .01;
        const gx = shiftX * Math.cos(a) - shiftY * Math.sin(a), gy = shiftX * Math.sin(a) + shiftY * Math.cos(a);
        t.last = c;
        cancelAnimationFrame(t.frame);
        t.frame = requestAnimationFrame(() => {
          let src = "";
          try { src = cropPicture(t.small, t.small.width, t.small.height, c, 0, false); }
          catch { trim.current = null; setMessage("This picture couldn't be trimmed. Try uploading it again."); return; }
          if (src) updateObject(d.id, { fullSrc: o.fullSrc || o.src, crop: c, src,
            scale: Math.max(3, Math.min(300, newW / PRINT_WIDTH * 100)), aspect: newW / newH, fit: stretched ? "fill" : "contain",
            x: o.x + gx / PRINT_WIDTH * 100, y: o.y + gy / PRINT_HEIGHT * 100 });
        });
      }
    }
    if ((d.mode === "stretchX" || d.mode === "stretchY") && d.original.shape) {
      // Owner 12/27: only the side you drag moves; the other side stays put.
      const a = (d.original.rotation * Math.PI) / 180;
      const local = (cx: number, cy: number) => {
        const dx = cx - d.centerX, dy = cy - d.centerY;
        return { x: dx * Math.cos(a) + dy * Math.sin(a), y: -dx * Math.sin(a) + dy * Math.cos(a) };
      };
      const now = local(e.clientX, e.clientY), was = local(d.startX, d.startY);
      const k = PRINT_WIDTH / bounds.width; // print pixels per screen pixel
      const wPx = (d.original.scale / 100) * PRINT_WIDTH, hPx = wPx / (d.original.aspect || 1);
      let newW = wPx, newH = hPx, shiftX = 0, shiftY = 0;
      if (d.mode === "stretchX") {
        const side = was.x >= 0 ? 1 : -1;
        newW = Math.max(PRINT_WIDTH * .03, wPx + side * (now.x - was.x) * k);
        shiftX = side * (newW - wPx) / 2;
      } else {
        const side = was.y >= 0 ? 1 : -1;
        newH = Math.max(PRINT_HEIGHT * .02, hPx + side * (now.y - was.y) * k);
        shiftY = side * (newH - hPx) / 2;
      }
      const scale = Math.max(3, Math.min(300, newW / PRINT_WIDTH * 100));
      const aspect = Math.max(.05, Math.min(40, (scale / 100 * PRINT_WIDTH) / newH));
      const gx = shiftX * Math.cos(a) - shiftY * Math.sin(a), gy = shiftX * Math.sin(a) + shiftY * Math.cos(a);
      const src = shapePng(d.original.shape, d.original.color, 900, aspect, d.original.strokePct ? d.original.strokePct / scale : undefined, d.original.thickness ?? 1);
      if (src) updateObject(d.id, { scale, aspect, src,
        x: d.original.x + gx / PRINT_WIDTH * 100, y: d.original.y + gy / PRINT_HEIGHT * 100 });
    }

    if (d.mode === "rotate") {
      const angle = Math.atan2(
        e.clientY - d.centerY,
        e.clientX - d.centerX
      );

      updateObject(d.id, {
        rotation:
          // Snap to straight when within 6 degrees (owner 12/25: pictures went crooked by accident).
          ((r: number) => { const n = ((r % 360) + 540) % 360 - 180; for (const t of [-180, -90, 0, 90, 180]) if (Math.abs(n - t) < 6) return t; return n; })(
            d.original.rotation + ((angle - d.angle) * 180) / Math.PI),
      });
    }
  }

  function stopDrag() {
    const d = drag.current;
    drag.current = null;
    const t = trim.current;
    trim.current = null;
    if (d && t && t.last && t.id === d.id) {
      const c = t.last;
      cancelAnimationFrame(t.frame);
      requestAnimationFrame(() => {
        const untrimmed = !c.some(v => v > 0);
        let src: string | undefined = "";
        try { src = untrimmed ? (d.original.fullSrc || d.original.src) : cropPicture(t.img, t.W, t.H, c, 4000); } catch { src = ""; }
        if (src) setObjects(prev => prev.map(o => o.id === d.id ? { ...o, src,
          ...(untrimmed ? { fullSrc: undefined, crop: undefined } : {}) } : o));
      });
    }
    // Redraw a stretched shape once more at full sharpness.
    if (d && (d.mode === "stretchX" || d.mode === "stretchY") && d.original.shape) {
      setObjects(prev => prev.map(o => o.id === d.id && o.shape ? { ...o, src: shapePng(o.shape, o.color, 1200, o.aspect, o.strokePct ? o.strokePct / o.scale : undefined, o.thickness ?? 1) || o.src } : o));
    }
  }

  function editText(id: number) {
    setSelected(id);

    requestAnimationFrame(() => {
      const field = (document.getElementById(`text-quick-${id}`) ||
        document.getElementById(`text-input-${id}`)) as HTMLTextAreaElement | null;

      field?.focus();
      field?.select();
    });
  }

  function moveLayer(id: number, direction: number) {
    setObjects((previous) => {
      const result = [...previous];

      const index = result.findIndex(
        (obj) => obj.id === id
      );

      const next = index + direction;

      if (
        index < 0 ||
        next < 0 ||
        next >= result.length
      ) {
        return previous;
      }

      const [item] = result.splice(index, 1);
      result.splice(next, 0, item);

      return result;
    });

    setMessage("");

    previewRef.current?.focus({
      preventScroll: true,
    });
  }

  // Owner 12/29 "the drag buttons are behind the scenes": when a picture is bigger
  // than the print area, its corner squares sit at the visible edge instead.
  function cornerInside(obj: DesignObject, corner: string): React.CSSProperties | undefined {
    if (obj.type !== "photo" || Math.abs(((obj.rotation % 360) + 360) % 360) > 0.5) return undefined;
    const w = obj.scale, h = obj.scale * RATIO / (obj.aspect || RATIO);
    if (!(w > 0 && h > 0)) return undefined;
    const over = (edge: number, size: number) => edge < 0 ? (-edge / size) * 100 : 0;
    const left = over(obj.x - w / 2, w), right = over(100 - (obj.x + w / 2), w);
    const top = over(obj.y - h / 2, h), bottom = over(100 - (obj.y + h / 2), h);
    const st: React.CSSProperties = {};
    if (corner[0] === "t" && top) st.top = `calc(${top}% + 2px)`;
    if (corner[0] === "b" && bottom) st.bottom = `calc(${bottom}% + 2px)`;
    if (corner[1] === "l" && left) st.left = `calc(${left}% + 2px)`;
    if (corner[1] === "r" && right) st.right = `calc(${right}% + 2px)`;
    return Object.keys(st).length ? st : undefined;
  }

  async function renderArtwork(preview: boolean, objs: DesignObject[], bg: string): Promise<Blob> {
    const canvas = document.createElement("canvas");

    const renderScale = preview ? Math.min(1, 480 / Math.max(PRINT_WIDTH, PRINT_HEIGHT)) : 1;
    canvas.width = Math.max(1, Math.round(PRINT_WIDTH * renderScale));
    canvas.height = Math.max(1, Math.round(PRINT_HEIGHT * renderScale));

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      throw new Error("Unable to create print artwork.");
    }

    ctx.scale(canvas.width / PRINT_WIDTH, canvas.height / PRINT_HEIGHT);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    paintBackground(ctx, bg, PRINT_WIDTH, PRINT_HEIGHT);

    await document.fonts.ready;

    for (const obj of objs) {
      const x = (obj.x / 100) * PRINT_WIDTH;
      const y = (obj.y / 100) * PRINT_HEIGHT;

      ctx.save();

      ctx.translate(x, y);
      ctx.rotate((obj.rotation * Math.PI) / 180);

      if (obj.type === "photo" && obj.src) {
        const image = await loadImage(obj.src);

        const boxWidth =
          (obj.scale / 100) * PRINT_WIDTH;

        const boxHeight = boxWidth / (obj.aspect || RATIO);

        const imageRatio =
          obj.fit === "cover"
            ? Math.max(
                boxWidth / image.naturalWidth,
                boxHeight / image.naturalHeight
              )
            : Math.min(
                boxWidth / image.naturalWidth,
                boxHeight / image.naturalHeight
              );

        // A stretched picture fills its box exactly.
        const imageWidth =
          obj.fit === "fill" ? boxWidth : image.naturalWidth * imageRatio;

        const imageHeight =
          obj.fit === "fill" ? boxHeight : image.naturalHeight * imageRatio;

        ctx.beginPath();

        ctx.rect(
          -boxWidth / 2,
          -boxHeight / 2,
          boxWidth,
          boxHeight
        );

        ctx.clip();

        ctx.scale(obj.flipX ? -1 : 1, obj.flipY ? -1 : 1);
        ctx.drawImage(
          image,
          -imageWidth / 2,
          -imageHeight / 2,
          imageWidth,
          imageHeight
        );
      }

      if (obj.type === "text" && obj.text) {
        const fontSize =
          (obj.scale / 100) * PRINT_WIDTH;

        ctx.font =
          `${obj.italic ? "italic " : ""}` +
          `${obj.bold ? "bold " : ""}` +
          `${fontSize}px "${obj.font}"`;

        ctx.fillStyle = obj.color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if (isCurved(obj)) {
          const chars = Array.from(obj.text);
          const lay = curveLayout(letterWidths(chars, obj.font, obj.bold, obj.italic), obj.curve as number);
          if (!engraved && obj.textBackground && obj.textBackground !== "transparent") {
            ctx.fillStyle = obj.textBackground;
            ctx.fillRect(-lay.width*fontSize/2, -lay.height*fontSize/2, lay.width*fontSize, lay.height*fontSize);
            ctx.fillStyle = obj.color;
          }
          if (obj.shadow) { ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = fontSize*.08; ctx.shadowOffsetX = fontSize*.06; ctx.shadowOffsetY = fontSize*.06; }
          chars.forEach((ch, k) => {
            const p = lay.pts[k];
            ctx.save(); ctx.translate(p.x*fontSize, p.y*fontSize); ctx.rotate(p.r);
            if (obj.outline) { ctx.strokeStyle = obj.color.toLowerCase() === "#000000" ? "white" : "black"; ctx.lineWidth = fontSize*.05; ctx.strokeText(ch, 0, 0); }
            ctx.fillText(ch, 0, 0);
            ctx.restore();
          });
          ctx.restore();
          continue;
        }

        if (obj.textWidthRatio) {
          const width = fontSize * obj.textWidthRatio;
          ctx.textAlign = obj.align || "center";
          const tx = obj.align === "left" ? -width/2 : obj.align === "right" ? width/2 : 0;
          if (!engraved && obj.textBackground && obj.textBackground !== "transparent") {
            ctx.fillStyle = obj.textBackground;
            ctx.fillRect(-width/2, -fontSize*.6, width, fontSize*1.2);
            ctx.fillStyle = obj.color;
          }
          if (obj.shadow) { ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = fontSize*.08; ctx.shadowOffsetX = fontSize*.06; ctx.shadowOffsetY = fontSize*.06; }
          if (obj.outline) { ctx.strokeStyle = obj.color.toLowerCase() === "#000000" ? "white" : "black"; ctx.lineWidth = fontSize*.05; ctx.strokeText(obj.text, tx, 0, width); }
          ctx.fillText(obj.text, tx, 0, width);
          ctx.restore();
          continue;
        }
        const lines = wrapText(
          ctx,
          obj.text,
          obj.wrapEm ? Math.min(PRINT_WIDTH * 0.95, fontSize * obj.wrapEm) : PRINT_WIDTH * 0.95
        );

        const lineHeight = fontSize * 1.2;

        const startY =
          -((lines.length - 1) * lineHeight) / 2;

        if (!engraved && obj.textBackground && obj.textBackground !== "transparent") {
          const width = Math.max(...lines.map(line => ctx.measureText(line).width));
          ctx.fillStyle = obj.textBackground;
          ctx.fillRect(-width/2, -lines.length*lineHeight/2, width, lines.length*lineHeight);
          ctx.fillStyle = obj.color;
        }
        lines.forEach((line, index) => {
          ctx.fillText(
            line,
            0,
            startY + index * lineHeight
          );
        });
      }

      ctx.restore();
    }

    // Folded strip (bottle sleeve): front = panel upright on top; if chosen,
    // back = the same panel turned upside down on the bottom.
    let output = canvas;
    if (foldedPanel) {
      output = document.createElement("canvas");
      output.width = canvas.width;
      output.height = Math.max(1, Math.round(OUTPUT_HEIGHT * renderScale));
      const o = output.getContext("2d");
      if (!o) throw new Error("Unable to create print artwork.");
      // The round base in the middle gets the background color, if any.
      paintBackground(o, bg, output.width, output.height);
      o.drawImage(canvas, 0, 0);
      if (sleeveBack) {
        o.save();
        o.translate(output.width, output.height);
        o.rotate(Math.PI);
        o.drawImage(canvas, 0, 0);
        o.restore();
      }
    }

    return new Promise<Blob>((resolve, reject) => {
      output.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(
            new Error("Unable to export your design.")
          );
        }
      }, "image/png");
    });
  }
  // Owner 12/29 Front & back: the print file is both sides stacked, front on top.
  async function generatePrintArtwork(preview = false): Promise<Blob> {
    if (preview || !duplexActive) return renderArtwork(preview, objects, background);
    const front = side === "front" ? { o: objects, b: background } : { o: otherSide.objects, b: otherSide.background };
    const back = side === "back" ? { o: objects, b: background } : { o: otherSide.objects, b: otherSide.background };
    const [fb, bb] = await Promise.all([renderArtwork(false, front.o, front.b), renderArtwork(false, back.o, back.b)]);
    const [fi, bi] = await Promise.all([createImageBitmap(fb), createImageBitmap(bb)]);
    const c = document.createElement("canvas"); c.width = fi.width; c.height = fi.height * 2;
    const g = c.getContext("2d"); if (!g) { fi.close(); bi.close(); throw new Error("Unable to create print artwork."); }
    g.drawImage(fi, 0, 0); g.drawImage(bi, 0, fi.height, fi.width, fi.height); fi.close(); bi.close();
    return await new Promise<Blob>((ok, bad) => c.toBlob(b => b ? ok(b) : bad(new Error("Unable to create print artwork.")), "image/png"));
  }


  const [livePreview, setLivePreview] = useState<string | null>(null);
  const [liveError, setLiveError] = useState(false);
  // Keep the last valid shirt image visible during drag/resize. Clearing it
  // on every pointer movement made the preview flicker back to a blank
  // supplier shirt and seem broken until the user stopped editing.
  useEffect(() => {
    setLivePreview(null);
    setLiveError(false);
  }, [product.id]);
  useEffect(() => {
    let cancelled = false;
    if (!hasArtwork) {
      setLivePreview(null);
      setLiveError(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const blob = await generatePrintArtwork(true);
        const reader = new FileReader();
        reader.onload = () => { if (!cancelled) { setLivePreview(String(reader.result)); setLiveError(false); } };
        reader.onerror = () => { if (!cancelled) setLiveError(true); };
        reader.readAsDataURL(blob);
      } catch { if (!cancelled) setLiveError(true); }
    }, 60);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [objects, background, PRINT_WIDTH, PRINT_HEIGHT, product.id, sleeveBack]);

  // Owner 12/29: Front & back items show the front as view 1 and the back as view 2.
  const [liveOther, setLiveOther] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (!duplexSize || !filled(otherSide.objects)) { setLiveOther(null); return; }
    const timer = window.setTimeout(async () => {
      try {
        const blob = await renderArtwork(true, otherSide.objects, otherSide.background);
        const reader = new FileReader();
        reader.onload = () => { if (!cancelled) setLiveOther(String(reader.result)); };
        reader.readAsDataURL(blob);
      } catch { /* the side being edited still shows */ }
    }, 60);
    return () => { cancelled = true; window.clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherSide, duplexSize, PRINT_WIDTH, PRINT_HEIGHT, product.id]);
  const thisSideArt = hasArtwork ? livePreview : null;
  const frontArt = !duplexSize ? thisSideArt : side === "front" ? thisSideArt : liveOther;
  const backArt = duplexSize ? (side === "back" ? thisSideArt : liveOther) : null;

  // A single confirmation click also prepares the full-resolution print file.
  // Checkout still requires an approved blob matching the unchanged design.
  async function confirmDesign(checked: boolean) {
    if (!checked) { setApproval(null); return; }
    if (proofLoading || checkoutLock.current || importing || testingCheckout || !hasArtwork) return;
    setCheckoutError("");
    if (proofCurrent && proof) {
      setApproval({ objects, background, owner: accountEmail, blob: proof.blob });
      return;
    }
    setApproval(null);
    setProofLoading(true);
    const confirmedObjects = objects;
    const confirmedBackground = background;
    const confirmedOwner = accountEmail;
    try {
      const blob = await generatePrintArtwork();
      if (blob.size > LARGE_ARTWORK_LIMIT)
        throw new Error("This artwork is larger than 35 MB. Please choose a smaller photo.");
      setProof({objects: confirmedObjects, background: confirmedBackground, owner: confirmedOwner, blob, url: URL.createObjectURL(blob)});
      setApproval({objects: confirmedObjects, background: confirmedBackground, owner: confirmedOwner, blob});
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Unable to prepare your artwork for printing.");
    } finally { setProofLoading(false); }
  }

  async function startCheckout(testCheckout = false) {
    if ((!canCheckout && !testCheckout) ||
        (testCheckout && !merchTestCheckoutEnabled) || testingCheckout ||
        checkoutLock.current || saveLock.current || importing) return;
    if (!approved || !approval || !proofCurrent) { setCheckoutError("Please confirm your finished design first."); return; }
    if (!filled(frontObjects) && !filled(backObjects)) {
      setCheckoutError("Please add artwork or text before checkout.");
      return;
    }
    if (!accountEmail) {
      setCheckoutError("Please sign in through My Designs before checkout.");
      return;
    }
    checkoutLock.current = true;
    setTestingCheckout(true);
    setCheckoutError("");
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token || session.user.id !== accountId || session.user.email !== accountEmail) {
        throw new Error("Please sign in through My Designs and try again.");
      }
      const authorization = `Bearer ${session.access_token}`;
      const blob = approval.blob;
      const checkoutType = mousePadCheckout ? "mouse-pad" : "merch-" + product.id + (duplexActive ? "-duplex" : pickedSpot ? "-" + pickedSpot.position : "");
      const saved = await uploadApprovedPrintArtwork(
        blob,checkoutType,product.id,session.access_token,testCheckout
      );
      if (saved.success !== true || saved.productType !== checkoutType || typeof saved.testMode !== "boolean" || typeof saved.artworkId !== "string" || typeof saved.artworkHash !== "string" || !/^[0-9a-f]{64}$/.test(saved.artworkHash)) {
        throw new Error("Unable to verify the approved print artwork.");
      }
      // Artist sales tracking (owner 12/21): note which coloring pages are in
      // this design. Best effort only: it can never block or change checkout.
      try {
        const designs=[...new Set(objects.flatMap(o=>{const m=o.lineArt?.match(/\/designs\/v2\/([a-z0-9-]+)\.png$/);return [...(m?[m[1]]:[]),...(o.readyId?["ready:"+o.readyId]:[])];}))];
        if(designs.length)await fetch("/api/artwork-designs",{method:"POST",headers:{"Content-Type":"application/json",Authorization:authorization},
          body:JSON.stringify({artworkId:saved.artworkId,productType:checkoutType,designs,priceCents:displayPrice,testMode:saved.testMode}),
          signal:AbortSignal.timeout(6000)}).catch(()=>null);
      } catch { /* never block checkout */ }
      const checkoutBody={
        variantId:product.id,productType:checkoutType,quantity:1,
        shippingMethod:mousePadCheckout?"economy":shippingPreview?.shippingMethod,
        artworkId:saved.artworkId,artworkHash:saved.artworkHash,
        designApproved:true,approvalVersion:"1",testCheckout
      };
      const endpoint=mousePadCheckout?"/api/keepsake-checkout":"/api/merchandise-checkout";
      const headers={"Content-Type":"application/json",Authorization:authorization};
      let response=await fetch(endpoint,{
        method:"POST",headers,body:JSON.stringify(checkoutBody),cache:"no-store"
      });
      let data=await response.json();
      if(!testCheckout&&response.status===409&&
         data?.code==="REPEAT_PURCHASE_CONFIRMATION_REQUIRED"){
        const proceed=window.confirm(
          "You bought this exact design on this product in the last 7 days."+
          "\n\nWant another one? You're only charged if you finish checkout."
        );
        if(!proceed){
          setCheckoutError("No new payment started. Review My Orders before trying again.");
          return;
        }
        response=await fetch(endpoint,{
          method:"POST",headers,
          body:JSON.stringify({...checkoutBody,confirmRepeatPurchase:true}),
          cache:"no-store"
        });
        data=await response.json();
      }
      setCheckoutPaused(data?.code==="SUPPLIER_BUSY"||data?.code==="SUPPLIER_PAUSED");
      if (!response.ok || data.success !== true || data.testMode !== saved.testMode || typeof data.url !== "string") {
        throw new Error(data.error || "Checkout failed.");
      }
      const url = new URL(data.url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com") {
        throw new Error("Unexpected checkout URL.");
      }
      window.location.assign(url.href);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Checkout failed.");
    } finally {
      checkoutLock.current = false;
      setTestingCheckout(false);
    }
  }

  // Owner 12/25: save the approved design and put it in the cart instead of
  // paying now. Same checks as checkout run again on the cart page.
  const [cartNote, setCartNote] = useState("");
  // Google Merchant Center (12/26, "User cannot complete purchase"): the buy
  // buttons are always visible and tappable. A missing step is explained and
  // the shopper is taken to it, instead of a greyed-out button. The same
  // checks still run before any payment.
  const [buyHelp, setBuyHelp] = useState("");
  // Owner 12/29: Originals can open straight into a personalizable design (?ready=).
  const readyParamDone = useRef(false);
  useEffect(() => {
    if (readyParamDone.current || !draftReady) return;
    readyParamDone.current = true;
    let r = new URLSearchParams(window.location.search).get("ready");
    try { const k = sessionStorage.getItem("novea-open-ready-v1"); if (k) { r = r || k; sessionStorage.removeItem("novea-open-ready-v1"); } } catch { /* ignore */ }
    if (r && READY_DESIGNS.some(d => d.id === r)) applyReady(r);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftReady]);
  // Owner 12/29 (option A): arrived from "Add to cart" in the gift picker.
  const quickDone = useRef(false);
  useEffect(() => {
    if (quickDone.current || !draftReady || !objects.length) return;
    if (new URLSearchParams(window.location.search).get("quick") !== "1") return;
    quickDone.current = true;
    setBuyHelp("Your picture is on it! Pick your size and color, check the box to confirm, then tap Add to cart.");
    const t = setTimeout(() => document.getElementById("novea-confirm-design")?.scrollIntoView({ behavior: "smooth", block: "start" }), 900);
    return () => clearTimeout(t);
  }, [draftReady, objects.length]);
  // Owner 12/26: buy more than one of the same design (1–9; 10+ = bulk quote).
  const [qty, setQty] = useState(1);
  function buyStepMissing(): boolean {
    const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!hasArtwork) { setBuyHelp("First add your photo, text or a design."); window.scrollTo({ top: 0, behavior: "smooth" }); return true; }
    if (!approved) { setBuyHelp("Almost there: check the design confirmation box."); go("novea-confirm-design"); return true; }
    if (!accountReady) { setBuyHelp("Checking your account… try again in a moment."); return true; }
    if (!accountEmail) { setBuyHelp("Sign in or create a free account to order. Your design stays on this page."); return true; }
    if (!mousePadCheckout && (!shippingPreview || shippingPreview.variantId !== Number(product.id))) {
      setBuyHelp("We're checking today's price. Try again in a few seconds."); return true; }
    setBuyHelp(""); return false;
  }
  useEffect(() => { setBuyHelp(""); }, [hasArtwork, approved, accountEmail]);
  function buyNow() {
    if (buyStepMissing()) return;
    // More than one: they go in the cart and check out together there.
    if (qty > 1 && cartAllowed) void addThisToCart(false, true); else startCheckout(false);
  }
  const [cartCountNow, setCartCountNow] = useState(0);
  useEffect(() => {
    const update = () => setCartCountNow(cartCount(readCart()));
    update(); window.addEventListener(CART_EVENT, update); window.addEventListener("storage", update);
    return () => { window.removeEventListener(CART_EVENT, update); window.removeEventListener("storage", update); };
  }, []);
  // The print partner's picture of this exact design on the product, once made.
  const [mockupUrl, setMockupUrl] = useState<string | null>(null);
  // The price the shopper sees on this page (same one checkout re-checks).
  const cartPriceCents = verifiedPreview?.includedBasicUSShipping === true && Number.isSafeInteger(verifiedPreview.itemPriceCents)
    ? verifiedPreview.itemPriceCents : displayPrice;
  const cartAllowed = !mousePadCheckout && canCheckout && verifiedPreview?.paidShippingCents === undefined &&
    cartPriceCents !== undefined;
  // Owner 12/25: tapping a cart item reopens its design, so each cart add also
  // saves a copy to My Designs (best effort; the cart still works without it).
  const cartLayers = useRef<{objects: unknown[]; background: string; width: number; height: number} | null>(null);
  async function saveCartCopy(): Promise<string | null> {
    cartLayers.current = null;
    try {
      const layers = await Promise.all(objects.map(async obj => {
        if (obj.type !== "photo" || !obj.src || !obj.src.startsWith("blob:")) return {...obj, clearSrc: undefined};
        const blob = await (await fetch(obj.src)).blob();
        const src = await new Promise<string>((resolve, reject) => { const r = new FileReader();
          r.onload = () => resolve(String(r.result)); r.onerror = () => reject(new Error("read")); r.readAsDataURL(blob); });
        return {...obj, src, clearSrc: undefined};
      }));
      // Keep the pieces with the cart item first (if small enough), before anything else can fail.
      if (JSON.stringify(layers).length < 1_500_000) cartLayers.current = {objects: layers, background, width: PRINT_WIDTH, height: PRINT_HEIGHT};
      const bitmap = await createImageBitmap(await generatePrintArtwork(true));
      const c = document.createElement("canvas"); c.width = 360; c.height = Math.round(360 / (bitmap.width / bitmap.height));
      c.getContext("2d")?.drawImage(bitmap, 0, 0, c.width, c.height); bitmap.close();
      const design_data = {version: 1, format: "keepsake-layers", background, objects: layers, thumbnail: c.toDataURL("image/jpeg", .8), ...(expansionBlueprintId ? {blueprintId: expansionBlueprintId} : {})};
      if (new Blob([JSON.stringify(design_data)]).size > 8 * 1024 * 1024) return null;
      const title = (designTitle.trim() || defaultTitle) + " (in cart " + new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + ")";
      if (!accountId) return null;
      const { data, error } = await supabase.from("saved_designs")
        .insert({ title, design_data, updated_at: new Date().toISOString(), user_id: accountId, product_type: productType })
        .select("id").single();
      return error || !data ? null : String(data.id);
    } catch { return null; }
  }
  async function addThisToCart(test = false, goToCart = false) {
    if (!cartAllowed || (test && !merchTestCheckoutEnabled) || checkoutLock.current || saveLock.current || importing || testingCheckout) return;
    if (!approved || !approval || !proofCurrent) { setCheckoutError("Please confirm your finished design first."); return; }
    if (!filled(frontObjects) && !filled(backObjects)) {
      setCheckoutError("Please add artwork or text first.");
      return;
    }
    if (!accountEmail) { setCheckoutError("Please sign in through My Designs first."); return; }
    checkoutLock.current = true;
    setTestingCheckout(true);
    setCheckoutError("");
    setCartNote("");
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token || session.user.id !== accountId || session.user.email !== accountEmail)
        throw new Error("Please sign in through My Designs and try again.");
      const checkoutType = "merch-" + product.id + (duplexActive ? "-duplex" : pickedSpot ? "-" + pickedSpot.position : "");
      const saved = await uploadApprovedPrintArtwork(approval.blob, checkoutType, product.id, session.access_token, test);
      if (saved.success !== true || saved.productType !== checkoutType || saved.testMode !== test || typeof saved.artworkId !== "string" ||
          typeof saved.artworkHash !== "string" || !/^[0-9a-f]{64}$/.test(saved.artworkHash))
        throw new Error("Unable to save your design. Please try again.");
      try {
        const designs=[...new Set(objects.flatMap(o=>{const m=o.lineArt?.match(/\/designs\/v2\/([a-z0-9-]+)\.png$/);return [...(m?[m[1]]:[]),...(o.readyId?["ready:"+o.readyId]:[])];}))];
        if(designs.length)await fetch("/api/artwork-designs",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${session.access_token}`},
          body:JSON.stringify({artworkId:saved.artworkId,productType:checkoutType,designs,priceCents:displayPrice,testMode:test}),
          signal:AbortSignal.timeout(6000)}).catch(()=>null);
      } catch { /* never block */ }
      const savedCopy = await saveCartCopy();
      const q = new URLSearchParams(window.location.search);
      // Editing an item from the cart: replace that item instead of adding another.
      const replacing = q.get("cartEdit");
      const keepQty = replacing ? removeCartItemByKey(replacing) : 0;
      // Keep this page's own link details (newer products need blueprintId,
      // baby items babyStyle) and add the cart ones.
      const link = new URL(window.location.href);
      link.searchParams.set("variant", product.id);
      if (savedCopy) link.searchParams.set("saved", savedCopy); else link.searchParams.delete("saved");
      link.searchParams.set("cartEdit", checkoutType + "|" + saved.artworkHash);
      link.searchParams.delete("checkout");
      if (expansionBlueprintId) link.searchParams.set("blueprintId", String(expansionBlueprintId));
      const href = link.pathname + link.search;
      const result = addToCart({
        productType: checkoutType, variantId: product.id, artworkId: saved.artworkId, artworkHash: saved.artworkHash,
        shippingMethod: String(verifiedPreview?.shippingMethod ?? ""), name: displayName, option: product.option,
        priceCents: cartPriceCents as number, productImage: mockupUrl || product.referenceImage || undefined,
        designThumb: mockupUrl ? undefined : await designThumbnail(approval.blob), editorHref: href,
        ...(test ? { test: true } : {}),
        ...(expansionBlueprintId ? { blueprintId: expansionBlueprintId } : {}),
        ...(cartLayers.current ? { layers: cartLayers.current } : {}),
      }, keepQty || qty);
      if (!result.ok) throw new Error(result.message);
      if (goToCart) { window.location.href = test ? "/cart?test=1" : "/cart"; return; }
      setCartNote((keepQty ? "Your cart item was updated with this design." : result.message) +
        (savedCopy || cartLayers.current ? "" : " (We couldn't keep a copy to reopen it from the cart; use Save My Design if you want to edit it later.)"));
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Couldn't add to cart.");
    } finally {
      checkoutLock.current = false;
      setTestingCheckout(false);
    }
  }

  async function downloadDesign() {
    setExporting(true);
    setError("");
    setMessage("");

    try {
      const blob = await generatePrintArtwork();
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = `NOVEA-${product.id}-Design.png`;

      document.body.appendChild(link);
      link.click();
      trackStudioActivity("artwork-downloaded");
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 30000);

      setMessage(
        `Your design is ready! ${PRINT_WIDTH} × ${OUTPUT_HEIGHT} pixels.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to download your design."
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="keepsake-page" inert={testingCheckout || saving || importing}>
      <header className="novea-editor-heading">
        <Link href="/creative-studio/products" className="back">← All Products</Link>
        <h1>Customize {displayName}</h1>
        <div className="novea-editor-meta">
          <span>{product.option}</span>
          <strong aria-live="polite">{renderPriceWithGreenShipping(displayPriceText)}</strong>
          {/* Google Merchant Center 12/26: a clearly visible Buy button at the top. */}
          {canCheckout&&<button type="button" onClick={buyNow}
            disabled={testingCheckout||saving||importing||proofLoading}
            style={{marginLeft:14,padding:"8px 18px",borderRadius:20,border:"none",background:"#652c46",
              color:"#fff",fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>Buy now</button>}
          {/* Owner 12/25: the store header is hidden here, so show the cart. */}
          <a href="/cart" style={{marginLeft:14,color:"#652c46",fontWeight:700,textDecoration:"none",whiteSpace:"nowrap"}}>
            🛒 Cart{cartCountNow>0&&<span style={{marginLeft:4,background:"#652c46",color:"#fff",borderRadius:10,padding:"1px 7px",fontSize:12}}>{cartCountNow}</span>}</a>
        </div>
        {draftWarning&&<p role="alert">{draftWarning}</p>}
        {buyHelp&&<p role="alert" style={{margin:"8px 0 0",fontWeight:700,color:"#8a1f3d"}}>{buyHelp}{!accountEmail&&accountReady&&<>{" "}<a href="/my-designs?from=design" target="_blank" rel="noopener noreferrer">Sign in / Create account</a></>}</p>}
      </header>
      <div className="workspace">
        <section ref={stickyWorkspaceRef} className="preview-section" id="novea-edit-workspace" style={{scrollMarginTop:24,top:stickyWorkspaceTop}}>
          {cartBanner&&<p role="status" style={{margin:"0 0 10px",padding:"8px 12px",borderRadius:10,background:"#E8F1EA",color:"#2F5E3B",fontWeight:700,fontSize:14,textAlign:"center"}}>{cartBanner}</p>}
          <h2 id="novea-your-design">Your design</h2>
          {printSpot&&<p style={{margin:"-8px 0 12px",textAlign:"center",fontSize:14,color:"#493B43"}}>
            <b>Prints on: {duplexSize?(side==="back"?"Back":"Front"):spotLabel(printSpot)}</b>{" · "}{foldedPanel?"your design prints on the front":printInches(PRINT_WIDTH,PRINT_HEIGHT)}</p>}

          {duplexSize&&<div role="group" aria-label="Which side are you designing?" className="novea-spot-choice">
            <span>Design the:</span>
            {(["front","back"] as const).map(sd=><button key={sd} type="button" aria-pressed={side===sd} onClick={()=>switchSide(sd)}>
              {sd==="front"?"Front":"Back"}{sd==="back"&&!filled(backObjects)?" (optional)":""}</button>)}
          </div>}
          {duplexSize&&side==="back"&&<p className="note" role="note" style={{textAlign:"center",margin:"-4px 0 10px"}}>
            You're designing the <b>back</b>. Leave it empty for a blank back. Printing the back is free.</p>}
          {spotInfo.spots.length>1&&<div role="group" aria-label="Where should it print?" className="novea-spot-choice">
            <span>Where should it print?</span>
            {spotInfo.spots.map(s=>{const on=(chosenSpot??spotInfo.defaultSpot)===s.position;
              return <button key={s.position} type="button" aria-pressed={on} onClick={()=>setChosenSpot(s.position)}>{s.label}</button>;})}
          </div>}
          {ribbonMagnified&&<p className="note" role="note"
            style={{textAlign:"center",fontWeight:600}}>
            Ribbon design workspace is magnified 8× horizontally for editing.
            Your actual ribbon is 1.5 inches wide and 72 inches long;
            the confirmed artwork prints at the original narrow proportions,
            not at this magnification. Review the printed proof carefully.
          </p>}
          {/* One row of big "add" buttons (owner, 12/21: the tool wasn't user friendly). */}
          <div className="novea-add-row" aria-label="Add to your design">
            <button type="button" onClick={()=>setPickingPage(true)}><span aria-hidden="true">🎨</span>Color a NOVÉA design</button>
            <button type="button" onClick={()=>fileRef.current?.click()}><span aria-hidden="true">📷</span>Upload a photo</button>
            <button type="button" onClick={addText}><span aria-hidden="true">✏️</span>Add text</button>
            <button type="button" aria-expanded={pickingClip} onClick={()=>{setPickingClip(v=>!v);setPickingShape(false);setPickingReady(false);}}><span aria-hidden="true">🧸</span>Add a little picture</button>
            <button type="button" aria-expanded={pickingShape} onClick={()=>{setPickingShape(v=>!v);setPickingClip(false);setPickingReady(false);}}><span aria-hidden="true">🔲</span>Frames, lines &amp; boxes</button>
            <button type="button" aria-expanded={pickingReady} onClick={()=>{setPickingReady(v=>!v);setPickingClip(false);setPickingShape(false);}}><span aria-hidden="true">✨</span>Ready designs</button>
            <button type="button" disabled={handBusy} onClick={()=>handRef.current?.click()}><span aria-hidden="true">✍️</span>{handBusy?"Reading…":"Add hand\u00ADwriting"}</button>
            <input ref={handRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e=>void readHandwriting(e.target.files?.[0])}/>
          </div>
          {hand&&<div className="novea-clip-box" role="dialog" aria-label="Add handwriting" style={{maxHeight:"none"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <b style={{color:"#652c46"}}>{cropping?"Crop your photo":"Pick an ink color"}</b>
              <button type="button" onClick={()=>setHand(null)} aria-label="Close" style={{border:"none",background:"none",fontSize:20,cursor:"pointer"}}>✕</button>
            </div>
            {cropping&&hand.src?<div style={{margin:"8px 0"}}>
              <p style={{margin:"0 0 6px",fontSize:13}}>Slide to keep only the words you want, then tap <b>Use this part</b>.</p>
              <div style={{position:"relative",display:"inline-block",maxWidth:"100%",overflow:"hidden",borderRadius:6}}>
                <img src={hand.src} alt="Your photo" style={{display:"block",maxWidth:"100%",maxHeight:220}}/>
                <div style={{position:"absolute",left:handCrop[0]+"%",top:handCrop[1]+"%",right:handCrop[2]+"%",bottom:handCrop[3]+"%",
                  border:"3px solid #652c46",boxShadow:"0 0 0 9999px rgba(0,0,0,.45)",pointerEvents:"none"}}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"auto 1fr",gap:"4px 10px",alignItems:"center",fontSize:13,marginTop:8}}>
                {(["Left","Top","Right","Bottom"] as const).map((lab,i)=><Fragment key={lab}>
                  <label htmlFor={"hc"+i}>{lab}</label>
                  <input id={"hc"+i} type="range" min={0} max={90} value={handCrop[i]} onChange={e=>{const v=Number(e.target.value);
                    setHandCrop(c=>{const n=[...c] as [number,number,number,number];const other=n[i%2===0?(i===0?2:0):(i===1?3:1)];n[i]=Math.min(v,95-other);return n;});}}/>
                </Fragment>)}
              </div>
              <div style={{display:"flex",gap:8,marginTop:8}}>
                <button type="button" disabled={handBusy} onClick={()=>void applyHandCrop()} style={{background:"#652c46",color:"#fff",border:"none",borderRadius:20,padding:"8px 16px",fontWeight:700,cursor:"pointer"}}>{handBusy?"Working…":"Use this part"}</button>
                <button type="button" onClick={()=>setCropping(false)} style={{background:"#fff",color:"#652c46",border:"1px solid #652c46",borderRadius:20,padding:"8px 16px",fontWeight:700,cursor:"pointer"}}>Cancel</button>
              </div>
            </div>:<>
            <div style={{background:hand.color==="#ffffff"?"#555":"repeating-conic-gradient(#f2f2f2 0 25%,#fff 0 50%) 0 0/16px 16px",borderRadius:10,padding:10,margin:"8px 0",textAlign:"center"}}>
              <img src={hand.preview} alt="Your handwriting" style={{maxWidth:"100%",maxHeight:180,objectFit:"contain"}}/>
            </div>
            {hand.src&&<button type="button" onClick={()=>setCropping(true)} style={{background:"#fff",color:"#652c46",border:"1px solid #652c46",borderRadius:20,padding:"6px 14px",fontWeight:700,cursor:"pointer",marginBottom:8}}>✂️ Crop: pick which words to use</button>}
            </>}
            {!cropping&&<div style={{display:"flex",flexWrap:"wrap",gap:8,alignItems:"center"}}>
              {INKS.map(([name,c])=><button key={c} type="button" title={name} aria-label={name+" ink"} aria-pressed={hand.color===c} onClick={()=>void pickInk(c)}
                style={{width:32,height:32,borderRadius:"50%",background:c,cursor:"pointer",border:hand.color===c?"3px solid #652c46":"1px solid #bbb",boxShadow:hand.color===c?"0 0 0 2px #fff inset":"none"}}/>)}
              <button type="button" onClick={addHandwriting} style={{marginLeft:"auto",background:"#652c46",color:"#fff",border:"none",borderRadius:20,padding:"8px 18px",fontWeight:700,cursor:"pointer"}}>Add to design</button>
            </div>}
            <p style={{fontSize:12,margin:"8px 0 0",color:"#555"}}>Tip: a bright, close photo of dark ink on plain paper works best.</p>
          </div>}
          {pickingReady&&<div className="novea-clip-box" role="dialog" aria-label="Ready designs">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <b style={{color:"#652c46"}}>Tap a design, then personalize it</b>
              <button type="button" onClick={()=>setPickingReady(false)} aria-label="Close" style={{border:"none",background:"none",fontSize:20,cursor:"pointer"}}>✕</button>
            </div>
            {[...new Set(allReady.map(r=>r.group??"Occasions"))].map(gr=><div key={gr}>
              <p style={{margin:"8px 0 4px",fontSize:13,fontWeight:700,color:"#555"}}>{gr}</p>
              <div className="novea-ready-grid">
                {allReady.filter(r=>(r.group??"Occasions")===gr).map(r=>{const art=r.pieces.find(x=>x.kind==="art");
                  return <button key={r.id} type="button" onClick={()=>applyReady(r.id)} title={r.label}>
                    {r.thumb||(art&&art.kind==="art")?<img src={r.thumb??(art&&art.kind==="art"?art.src:"")} alt="" loading="lazy"/>
                      :r.group==="Word styles"?<span className="novea-ready-style" aria-hidden="true">
                        {r.pieces.map((x,k)=>x.kind==="text"?<span key={k} style={{fontFamily:`"${x.font}", Georgia, serif`,fontSize:Math.max(9,Math.round(x.h*120)),
                          fontWeight:x.bold?700:400,fontStyle:x.italic?"italic":"normal",color:x.color,lineHeight:1.05,whiteSpace:"nowrap",
                          textShadow:x.shadow?"1px 1px 0 rgba(0,0,0,.35)":undefined}}>{x.text}</span>:null)}</span>
                      :<span className="novea-ready-word" aria-hidden="true">The Johnson Family</span>}
                    <span>{r.icon?r.icon+" ":""}{r.label}</span></button>;})}
              </div>
            </div>)}
          </div>}
          <div aria-live="polite">{objects.some(o=>o.nameTpl)&&<div style={{margin:"0 0 10px",padding:"10px 12px",border:"1px solid #e3d3da",background:"#fbf6f8",borderRadius:12,textAlign:"center"}}>
              <b style={{display:"block",color:"#652c46",marginBottom:6}}>Personalize</b>
              {[...new Map(objects.filter(o=>o.nameTpl).map(o=>[o.nameKey??"name",o.nameLabel??"Name"])).entries()].map(([key,label])=>
                <label key={key} style={{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"center",gap:8,margin:"4px 0",fontWeight:600,color:"#652c46"}}>
                  {label}
                  <input type="text" value={readyVals[key]??""} maxLength={key==="years"?4:48} inputMode={key==="years"?"numeric":undefined}
                    onChange={e=>changeReadyName(key,e.target.value)}
                    style={{minHeight:40,padding:"6px 10px",borderRadius:8,border:"1px solid #652c46",fontSize:16,width:key==="years"?90:230}}/>
                </label>)}
            </div>}</div>
          {pickingShape&&<div className="novea-clip-box" role="dialog" aria-label="Frames, lines and boxes">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <b style={{color:"#652c46"}}>Pick a color, then tap a shape</b>
              <button type="button" onClick={()=>setPickingShape(false)} aria-label="Close" style={{border:"none",background:"none",fontSize:20,cursor:"pointer"}}>✕</button>
            </div>
            <div style={{display:"flex",flexWrap:"wrap",gap:6,margin:"8px 0"}}>
              {SHAPE_COLORS.map(c=><button key={c} type="button" aria-label={"Color "+c} aria-pressed={shapeColor===c} onClick={()=>setShapeColor(c)}
                style={{width:28,height:28,borderRadius:"50%",background:c,border:shapeColor===c?"3px solid #652c46":"1px solid #bbb",cursor:"pointer",padding:0}}/>)}
            </div>
            {(["Frames","Lines","Boxes"] as const).map(gr=><div key={gr}>
              <p style={{margin:"8px 0 4px",fontSize:13,fontWeight:700,color:"#555"}}>{gr}</p>
              <div className="novea-clip-grid">
                {SHAPES.filter(x=>x.group===gr).map(x=><button key={x.kind} type="button" title={x.label} aria-label={x.label} onClick={()=>addShape(x.kind)}>
                  <img src={shapePng(x.kind, shapeColor === "#ffffff" ? "#cccccc" : shapeColor, 160)} alt="" style={{width:44,height:44,objectFit:"contain"}}/></button>)}
              </div>
            </div>)}
            <p className="note" style={{margin:"8px 0 0"}}>Move, resize and turn it like a photo. Put a frame around a photo, or text on a box.</p>
          </div>}
          {pickingClip&&<div className="novea-clip-box" role="dialog" aria-label="Little pictures">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <b style={{color:"#652c46"}}>Tap a picture to add it</b>
              <button type="button" onClick={()=>setPickingClip(false)} aria-label="Close" style={{border:"none",background:"none",fontSize:20,cursor:"pointer"}}>✕</button>
            </div>
            {CLIP_ART.map(g=><div key={g.group}>
              <p style={{margin:"8px 0 4px",fontSize:13,fontWeight:700,color:"#555"}}>{g.group}</p>
              <div className="novea-clip-grid">
                {g.items.map(c=><button key={c.id} type="button" title={c.label} aria-label={c.label} onClick={()=>addClipArt(c.src)}>
                  <img src={c.src} alt="" width={40} height={40} loading="lazy"/></button>)}
              </div>
            </div>)}
            <p className="note" style={{margin:"8px 0 0"}}>Move, resize and turn it like a photo. Add as many as you like.</p>
          </div>}
          {/* Owner 12/27: color in any line drawing (e.g. a graduation cap), not only NOVÉA pages. */}
          {active?.type==="photo"&&active.hand&&active.src&&<div style={{display:"flex",flexWrap:"wrap",gap:8,alignItems:"center",justifyContent:"center",margin:"4px 0 10px"}}>
            <b style={{color:"#652c46"}}>Ink color:</b>
            {INKS.map(([name,c])=><button key={c} type="button" title={name} aria-label={name+" ink"} aria-pressed={active.color===c}
              onClick={async()=>{const id=active.id;const src=await inkColor(active.src as string,c);
                setObjects(prev=>prev.map(o=>o.id===id?{...o,src,color:c}:o));}}
              style={{width:28,height:28,borderRadius:"50%",background:c,cursor:"pointer",border:active.color===c?"3px solid #652c46":"1px solid #bbb"}}/>)}
          </div>}
          {active?.type==="photo"&&!active.lineArt&&!active.hand&&!active.shape&&active.src&&!/^\/(clipart|ready)\//.test(active.src)&&
            <div className="novea-color-bar"><button type="button" className="novea-keep-coloring"
              onClick={async()=>{
                // A drawing on a white background would hide the colors; make the white see-through first (owner 12/27).
                const id=active.id;let art=active.src as string;
                try{art=await linesOnly(art);}catch{/* use as is */}
                setColoring({objId:id,lineArt:art,title:"Your picture"});}}>
              🎨 Color in this picture</button>
              <span style={{fontSize:13,color:"#555"}}>Best for black-and-white drawings, like a cap or an outline.</span></div>}
          {(()=>{const pic=(active?.type==="photo"&&active.lineArt?active:null)??[...objects].reverse().find(o=>o.type==="photo"&&o.lineArt);
            if(!pic)return null;
            return <div className="novea-color-bar">
              <button type="button" className="novea-keep-coloring"
                onClick={()=>{setSelected(pic.id);setColoring({objId:pic.id,lineArt:pic.lineArt!,title:COLORING_DESIGNS.find(d=>d.image===pic.lineArt)?.name??"Your picture",start:pic.clearSrc??pic.src,white:pic.blankWhite});}}>
                🎨 Keep coloring</button>
              {pic.clearSrc&&<span role="group" aria-label="Spots you didn't color" className="novea-blank-toggle">
                <span>Spots you didn&apos;t color:</span>
                {([[false,"See-through"],[true,"White"]] as Array<[boolean,string]>).map(([v,l])=><button key={l} type="button" aria-pressed={!!pic.blankWhite===v}
                  onClick={async()=>{if(!pic.clearSrc||!pic.lineArt||!!pic.blankWhite===v)return;
                    const src=v?await blankSpotsWhite(pic.clearSrc,pic.lineArt):pic.clearSrc;updateObject(pic.id,{src,blankWhite:v});}}>{l}</button>)}
              </span>}
            </div>;})()}
          {/* Owner 12/27: the tools above keep their tallest height, so the
              design area doesn't jump when switching between text and shapes. */}
          {/* Owner 12/28: no held height (it left big empty gaps); the scroll anchor keeps the design steady. */}
          <div ref={toolsRef}>
          {active?.type==="photo"&&active.shape&&<div aria-label="Shape color" style={{display:"flex",flexWrap:"wrap",justifyContent:"center",alignItems:"center",gap:6,margin:"4px auto 8px"}}>
            <b style={{fontSize:14,color:"#652c46"}}>Color</b>
            {SHAPE_COLORS.map(c=><button key={c} type="button" aria-label={"Color "+c} aria-pressed={active.color===c}
              onClick={()=>{const src=shapePng(active.shape as string,c,1200,active.aspect,active.strokePct?active.strokePct/active.scale:undefined,active.thickness??1); if(src)updateObject(active.id,{color:c,src});}}
              style={{width:26,height:26,borderRadius:"50%",background:c,border:active.color===c?"3px solid #652c46":"1px solid #bbb",cursor:"pointer",padding:0}}/>)}
            {!/^box/.test(active.shape)&&<label style={{display:"flex",alignItems:"center",gap:8,flex:"1 1 100%",justifyContent:"center",marginTop:4}}>
              <b style={{fontSize:14,color:"#652c46"}}>Thickness</b>
              <span aria-hidden="true">thin</span>
              <input type="range" min={0.3} max={3} step={0.05} value={active.thickness??1} aria-label="Line thickness"
                onChange={e=>{const k=Number(e.target.value);const src=shapePng(active.shape as string,active.color,1200,active.aspect,active.strokePct?active.strokePct/active.scale:undefined,k);
                  if(src)updateObject(active.id,{thickness:k,src});}} style={{width:200,accentColor:"#652c46"}}/>
              <span aria-hidden="true">thick</span>
            </label>}
          </div>}
          {active?.type==="photo"&&!active.shape&&!active.lineArt&&!active.hand&&<div aria-label="Picture background" style={{display:"flex",justifyContent:"center",margin:"4px auto 8px"}}>
            {active.origSrc
              ? <button type="button" onClick={()=>{const id=active.id,back=active.origSrc as string,im=new Image();
                  im.onload=()=>updateObject(id,{src:back,origSrc:undefined,fullSrc:undefined,crop:undefined,aspect:im.naturalWidth/Math.max(1,im.naturalHeight)});
                  im.src=back;}}
                  style={{minHeight:40,padding:"8px 14px",borderRadius:10,border:"1px solid #652c46",fontWeight:700,background:"#fff",color:"#652c46",cursor:"pointer"}}>
                  Put the background back</button>
              : <button type="button" disabled={bgBusy} onClick={async()=>{setBgBusy(true);setMessage("");
                  try{const out=await removePlainBackground(active.src as string);
                    if(out)updateObject(active.id,{origSrc:active.src,src:out,fullSrc:undefined,crop:undefined});
                    else setMessage("This picture's background isn't one plain color, so it can't be removed automatically. Try a photo on a white or plain background.");}
                  catch{setMessage("Couldn't remove the background from this picture.");}
                  finally{setBgBusy(false);}}}
                  style={{minHeight:40,padding:"8px 14px",borderRadius:10,border:"1px solid #652c46",fontWeight:700,background:"#fff",color:"#652c46",cursor:"pointer"}}>
                  {bgBusy?"Removing…":"✨ Remove background (make see-through)"}</button>}
          </div>}
          {placementPhoto&&active?.type==="photo"&&!active.shape&&<div aria-label="Photo placement options" style={{display:"flex",flexWrap:"wrap",justifyContent:"center",gap:9,margin:"4px auto 8px"}}>
              <button type="button" disabled={importing || testingCheckout}
                onClick={() => { void applyPhotoPlacement("cover"); }}
                style={{flex:"1 1 150px",maxWidth:220,minHeight:42,padding:"9px 12px",borderRadius:10,border:"1px solid #652c46",fontWeight:700,background:placementPhoto?.fit === "cover" ? "#652c46" : "#fff",color:placementPhoto?.fit === "cover" ? "#fff" : "#652c46",cursor:"pointer"}}>
                Fill the whole area
              </button>
              <button type="button" disabled={importing || testingCheckout}
                onClick={() => { void applyPhotoPlacement("contain"); }}
                style={{flex:"1 1 150px",maxWidth:220,minHeight:42,padding:"9px 12px",borderRadius:10,border:"1px solid #652c46",fontWeight:700,background:placementPhoto?.fit === "contain" ? "#652c46" : "#fff",color:placementPhoto?.fit === "contain" ? "#fff" : "#652c46",cursor:"pointer"}}>
                Show the whole picture
              </button>
            </div>}




          {active&&<div className="preview-toolbar">


            <button
              disabled={!active}
              onClick={() => {
                if (active) {
                  updateObject(active.id, {
                    x: 50,
                    y: 50,
                  });
                  selectObject(active.id);
                }
              }}
            >
              Center
            </button>

            <button
              disabled={!active}
              onClick={() => {
                if (active) {
                  updateObject(active.id, {
                    rotation: 0,
                  });
                  selectObject(active.id);
                }
              }}
            >
              Reset Rotation
            </button>



            <button
              className="danger"
              disabled={!active}
              onClick={() => {
                if (active) deleteObject(active.id);
              }}
            >
              Delete
            </button>
          </div>}
          {active?.type==="text"&&<div className="novea-quick-text" aria-label="Your text">
            <textarea id={"text-quick-"+active.id} rows={2} maxLength={200} value={active.text??""} placeholder="Type your words here…"
              autoFocus={!active.text} style={{fontFamily:active.font}} onChange={e=>updateObject(active.id,{text:e.target.value})}/>
            <div className="novea-quick-row">
              <select aria-label="Font" value={active.font} onChange={e=>updateObject(active.id,{font:e.target.value})} style={{fontFamily:active.font,flex:"1 1 140px"}}>
                {fonts.map(f=><option key={f} value={f} style={{fontFamily:f}}>{f}</option>)}</select>
              <button type="button" aria-pressed={active.bold} onClick={()=>updateObject(active.id,{bold:!active.bold})} style={{fontWeight:700}}>B</button>
              <button type="button" aria-pressed={active.italic} onClick={()=>updateObject(active.id,{italic:!active.italic})} style={{fontStyle:"italic"}}>I</button>
              <button type="button" aria-pressed={showLetters} onClick={()=>setShowLetters(v=>!v)} style={{padding:"0 10px",fontSize:14}}>É ♥ Special letters</button>
            </div>
            {showLetters&&<div className="novea-quick-row" aria-label="Special letters">
              {["É","é","è","ê","à","ç","ñ","ü","ö","’","♥","★","©","&"].map(ch=><button key={ch} type="button" title={"Add "+ch}
                onMouseDown={e=>e.preventDefault()}
                onClick={()=>{const f=document.getElementById("text-quick-"+active.id) as HTMLTextAreaElement|null;const v=active.text??"";
                  const s=f?.selectionStart??v.length,en=f?.selectionEnd??v.length;updateObject(active.id,{text:(v.slice(0,s)+ch+v.slice(en)).slice(0,200)});
                  requestAnimationFrame(()=>{if(f){f.focus();f.setSelectionRange(s+ch.length,s+ch.length);}});}}>{ch}</button>)}
            </div>}
            {engraved ? <p className="note" style={{margin:"4px 0 0"}}>Engraved in one metal tone, so there&apos;s no color to pick.</p> :
            <div className="novea-quick-row" aria-label="Text color">
              {NOVEA_PALETTE.map(c=><button key={c} type="button" aria-label={"Text color "+c} aria-pressed={active.color.toLowerCase()===c.toLowerCase()}
                onClick={()=>updateObject(active.id,{color:c})} className="novea-quick-swatch" style={{background:c}}/>)}
              <label title="More colors" className="novea-quick-swatch" style={{position:"relative",overflow:"hidden",display:"inline-block",cursor:"pointer",
                background:"conic-gradient(#e53935,#fdd835,#43a047,#1e88e5,#5e35b1,#e53935)"}}>
                <input type="color" aria-label="More text colors" value={/^#[0-9a-f]{6}$/i.test(active.color)?active.color:"#000000"} onChange={e=>updateObject(active.id,{color:e.target.value})}
                  style={{position:"absolute",inset:0,opacity:0,width:"100%",height:"100%",cursor:"pointer"}}/></label>
            </div>}
            {/* Owner 12/25: "where do I change size": right here, with the words. */}
            <div className="novea-quick-row" aria-label="Text size" style={{alignItems:"center"}}>
              <b style={{fontSize:14,color:"#652c46"}}>Size</b>
              <button type="button" aria-label="Smaller text" onClick={()=>updateObject(active.id,{scale:Math.max(1,+(active.scale*0.85).toFixed(2))})} style={{fontWeight:700,minWidth:40}}>A−</button>
              <input type="range" aria-label="Text size" min={1} max={40} step={0.5} value={Math.min(40,Math.max(1,active.scale))}
                onChange={e=>updateObject(active.id,{scale:Number(e.target.value)})} style={{flex:"1 1 120px",accentColor:"#652c46"}}/>
              <button type="button" aria-label="Bigger text" onClick={()=>updateObject(active.id,{scale:Math.min(40,+(active.scale*1.15).toFixed(2))})} style={{fontWeight:700,fontSize:17,minWidth:40}}>A+</button>
            </div>
            {/* Owner 12/26: curved text. */}
            <div className="novea-quick-row" aria-label="Curve text" style={{alignItems:"center",flexWrap:"wrap"}}>
              <b style={{fontSize:14,color:"#652c46"}}>Curve</b>
              {([["Straight",0],["Arch ⌒",45],["Smile ⌣",-45],["Circle ◯",100]] as const).map(([label,v])=>
                <button key={label} type="button" aria-pressed={Math.round(active.curve??0)===v}
                  onClick={()=>updateObject(active.id,{curve:v})}
                  style={{fontWeight:Math.round(active.curve??0)===v?700:400,minWidth:40}}>{label}</button>)}
              <input type="range" aria-label="How much to curve" min={-100} max={100} step={1} value={Math.max(-100,Math.min(100,active.curve??0))}
                onChange={e=>updateObject(active.id,{curve:Number(e.target.value)})} style={{flex:"1 1 120px",accentColor:"#652c46"}}/>
            </div>
            {Math.abs(active.curve??0)>=3&&active.text?.includes("\n")&&<p className="note" style={{margin:"2px 0 0"}}>Curve works on one line of words.</p>}
            <p className="note" style={{margin:"4px 0 0"}}>Outline and shadow: More options → More text styles.</p>
          </div>}

          </div>
          <div
            ref={previewRef}
            onPointerDownCapture={()=>{ anchorTop.current = previewRef.current?.getBoundingClientRect().top ?? null; }}
            tabIndex={0}
            aria-label="Product design workspace"
            className="mouse-pad"
            style={{ background: engraved ? "#9b9b9b" : background === "transparent" && fabricProduct ? (isTote ? toteColors(product.option).body : fabricColor(product.option) || "#ffffff") : cssBackground(background),  aspectRatio: RATIO, maxWidth: Math.min(650, 600*RATIO), margin: "auto", borderRadius: 0, transform:ribbonMagnified?"scaleX(8)":undefined, transformOrigin:ribbonMagnified?"center top":undefined }}
            onDragOver={e => e.preventDefault()}
            onDrop={e => { e.preventDefault(); void uploadArtwork(e.dataTransfer.files[0]); }}
            onPointerDown={() => {
              setSelected(null);
              previewRef.current?.focus({
                preventScroll: true,
              });
            }}
          >
            {objects.length === 0 && (
              <span className="placeholder">
                Your creation goes here
              </span>
            )}
            {/* Which side is being designed (owner, 12/21): Front and Back boxes can be
                the same shape, so say it plainly on the box itself. */}
            {spotInfo.spots.length>1&&printSpot&&<span aria-hidden="true" style={{position:"absolute",top:6,left:"50%",transform:"translateX(-50%)",
              zIndex:502,pointerEvents:"none",background:"rgba(101,44,70,.9)",color:"#fff",fontSize:12,fontWeight:800,letterSpacing:".06em",
              padding:"3px 10px",borderRadius:12,whiteSpace:"nowrap"}}>{spotLabel(printSpot).toUpperCase()}{/chest/i.test(printSpot)?"":" OF "+(/sweater|cardigan|knit/i.test(product.name)?"SWEATER":"SHIRT")}</span>}
            {/* Safe line (owner, 12/21): 1/4 inch in from the edge of THIS
                product's print area (300 dpi), so it fits each product. */}
            {PRINT_WIDTH>0&&PRINT_HEIGHT>0&&!foldedPanel&&<div aria-hidden="true" style={{position:"absolute",pointerEvents:"none",zIndex:500,
              left:`${Math.min(20,75/PRINT_WIDTH*100)}%`,right:`${Math.min(20,75/PRINT_WIDTH*100)}%`,
              top:`${Math.min(20,75/PRINT_HEIGHT*100)}%`,bottom:`${Math.min(20,75/PRINT_HEIGHT*100)}%`,
              border:"2px dashed rgba(101,44,70,.55)",borderRadius:2}}/>}
            {/* Bottle sleeve (Printify template, owner 12/25): the narrow neck is at the
                top; the safe box sits on the body. Outside it still prints (edges may be
                cut by seams and curves). */}
            {foldedPanel&&<div aria-hidden="true" style={{position:"absolute",pointerEvents:"none",zIndex:500,inset:0}}>
              <div style={{position:"absolute",left:"11%",right:"14%",top:"44%",bottom:"3%",border:"2px dashed rgba(101,44,70,.6)",borderRadius:2}}>
                <span style={{position:"absolute",top:4,left:4,fontSize:10,fontWeight:700,color:"#652c46",background:"rgba(255,255,255,.85)",padding:"1px 4px",borderRadius:6}}>Names &amp; faces here</span></div>
              <span style={{position:"absolute",top:6,left:"50%",transform:"translateX(-50%)",fontSize:10,fontWeight:700,color:"#8a1f3d",background:"rgba(255,255,255,.85)",padding:"1px 5px",borderRadius:6,whiteSpace:"nowrap"}}>Neck of the bottle (narrow)</span>
            </div>}
            {/* Wrap-around mugs (Printify mug template, owner 12/21): the print
                wraps the mug; the edges meet behind the handle. Dotted lines show
                what faces you with the handle left, away, and right. */}
            {/* Tumblers and 20oz insulated bottles (Printify templates, owner 12/21): the print
                wraps around; both ends meet at a seam. Dotted lines = quarter turns. */}
            {/tumbler|insulated bottle/i.test(product.name)&&!/engrav/i.test(product.name)&&<div aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:501}}>
              {(/bottle/i.test(product.name)?[12.6,37.7,62.7,87.6]:[14,38,62,86]).map(x=><div key={x} style={{position:"absolute",top:0,bottom:0,left:x+"%",borderLeft:"2px dotted rgba(43,29,35,.4)"}}/>)}
              <span style={{position:"absolute",bottom:4,left:"50%",transform:"translateX(-50%)",fontSize:11,fontWeight:700,color:"#652c46",
                background:"rgba(255,255,255,.85)",padding:"1px 6px",borderRadius:6}}>Front</span>
              {["left","right"].map(side=><span key={side} style={{position:"absolute",top:4,[side]:4,fontSize:10,fontWeight:700,color:"#8a1f3d",
                background:"rgba(255,255,255,.85)",padding:"1px 4px",borderRadius:6}}>Seam</span>)}
            </div>}
            {/mug/i.test(product.name)&&PRINT_HEIGHT>0&&PRINT_WIDTH/PRINT_HEIGHT>1.8&&<div aria-hidden="true"
              style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:501}}>
              {[[20.7,"Handle left"],[50,"Front"],[79.3,"Handle right"]].map(([x,l])=>
                <div key={String(l)} style={{position:"absolute",top:0,bottom:0,left:x+"%",borderLeft:"2px dotted rgba(43,29,35,.45)"}}>
                  <span style={{position:"absolute",bottom:4,left:0,transform:"translateX(-50%)",whiteSpace:"nowrap",fontSize:11,fontWeight:700,
                    color:"#652c46",background:"rgba(255,255,255,.85)",padding:"1px 5px",borderRadius:6}}>{String(l)}</span></div>)}
              {[["left",0],["right",0]].map(([side])=><span key={String(side)} style={{position:"absolute",top:4,[String(side)]:4,fontSize:10,fontWeight:700,
                color:"#8a1f3d",background:"rgba(255,255,255,.85)",padding:"1px 4px",borderRadius:6}}>Handle</span>)}
            </div>}

            {/* Owner 12/25 (Printify templates): wrap-around tumblers have no handle;
                the middle of the design faces front and the two ends meet at the back. */}
            {/\btumblers?\b/i.test(product.name)&&!/mug/i.test(product.name)&&PRINT_HEIGHT>0&&PRINT_WIDTH/PRINT_HEIGHT>1.8&&<div aria-hidden="true"
              style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:501}}>
              {[[25,"Side"],[50,"Front"],[75,"Side"]].map(([x,l])=>
                <div key={String(x)} style={{position:"absolute",top:0,bottom:0,left:x+"%",borderLeft:"2px dotted rgba(43,29,35,.45)"}}>
                  <span style={{position:"absolute",bottom:4,left:0,transform:"translateX(-50%)",whiteSpace:"nowrap",fontSize:11,fontWeight:700,
                    color:"#652c46",background:"rgba(255,255,255,.85)",padding:"1px 5px",borderRadius:6}}>{String(l)}</span></div>)}
              {(["left","right"] as const).map(side=><span key={side} style={{position:"absolute",top:4,[side]:4,fontSize:10,fontWeight:700,
                color:"#8a1f3d",background:"rgba(255,255,255,.85)",padding:"1px 4px",borderRadius:6}}>Back (ends meet)</span>)}
            </div>}
            {/* Metal bottle opener: the opener hole (left) and the round spot (right) don't print. */}
            {/bottle opener/i.test(product.name)&&<div aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:501}}>
              {[[11,20,"No print"],[79,95,"No print"]].map(([a,b,l])=><div key={String(a)} style={{position:"absolute",top:"10%",bottom:"10%",left:a+"%",width:(Number(b)-Number(a))+"%",
                background:"repeating-linear-gradient(45deg,rgba(101,44,70,.18) 0 6px,rgba(255,255,255,.35) 6px 12px)",border:"2px dashed rgba(101,44,70,.6)",
                borderRadius:String(a)==="79"?"50%":"40% 10% 10% 40%",display:"flex",alignItems:"center",justifyContent:"center"}}>
                <span style={{fontSize:10,fontWeight:700,color:"#8a1f3d",background:"rgba(255,255,255,.85)",padding:"1px 4px",borderRadius:6}}>{String(l)}</span></div>)}
            </div>}

            {objects.map((obj, index) => (
              <div
                key={obj.id}
                className={`design-object ${
                  obj.type === "photo"
                    ? "photo-object"
                    : "text-object"
                } ${
                  selected === obj.id ? "active" : ""
                }`}
                style={{
                  // Owner 12/27: the picked item comes to the front while you edit it.
                  // Owner 12/29: but a picture never covers the words on top of it
                  // (her names vanished when she tapped the wedding picture).
                  zIndex: selected === obj.id && !objects.slice(index + 1).some(o => o.type === "text") ? 900 : index + 1,
                  left: `${obj.x}%`,
                  top: `${obj.y}%`,
                  transform: `translate(-50%, -50%) rotate(${obj.rotation}deg)`,
                  width:
                    obj.type === "photo"
                      ? `${obj.scale}%`
                      : obj.wrapEm && !isCurved(obj) ? `${obj.wrapEm}em` : "max-content",
                  overflowWrap: obj.type === "text" && obj.wrapEm && !isCurved(obj) ? "normal" : undefined,
                  // Owner 12/27: the empty space inside curved words lets taps
                  // through to the picture underneath; only the letters grab.
                  pointerEvents: isCurved(obj) ? "none" : undefined,
                  aspectRatio: obj.type === "photo" ? (obj.aspect || RATIO) : undefined,
                  height: obj.type === "photo" ? `${obj.scale * RATIO / (obj.aspect || RATIO)}%` : undefined,
                  fontSize: `${obj.scale}cqw`,
                  textAlign: obj.align || "center",
                  textShadow: obj.shadow ? "0.06em 0.06em 0.08em #0008" : undefined,
                  WebkitTextStroke: obj.outline ? `0.035em ${obj.color.toLowerCase() === "#000000" ? "white" : "black"}` : undefined,
                  fontFamily: obj.font,
                  color: engraved ? "#1f1f1f" : obj.color,
                  backgroundColor: obj.type === "text" && obj.text && !engraved ? obj.textBackground || "transparent" : undefined,
                  fontWeight: obj.bold ? 700 : 400,
                  fontStyle: obj.italic
                    ? "italic"
                    : "normal",
                }}
                onPointerDown={(e) =>
                  startDrag(e, obj, "move")
                }
                onPointerMove={moveDrag}
                onPointerUp={stopDrag}
                onPointerCancel={stopDrag}
                onDoubleClick={() => {
                  if (obj.type === "text") {
                    editText(obj.id);
                  }
                }}
              >
                {obj.type === "photo" ? (
                  <img
                    src={obj.src}
                    alt="Your uploaded artwork"
                    draggable={false}
                    style={{ objectFit: obj.fit, transform: `scale(${obj.flipX ? -1 : 1}, ${obj.flipY ? -1 : 1})` }}
                  />
                ) : (
                  isCurved(obj) ? (()=>{
                    const chars = Array.from(obj.text as string);
                    const lay = curveLayout(letterWidths(chars, obj.font, obj.bold, obj.italic), obj.curve as number);
                    return <span aria-label={obj.text} style={{position:"relative",display:"block",width:lay.width+"em",height:lay.height+"em",lineHeight:1}}>
                      {chars.map((ch,k)=><span key={k} aria-hidden="true" style={{pointerEvents:"auto",padding:"0 .08em",position:"absolute",left:`calc(50% + ${lay.pts[k].x}em)`,top:`calc(50% + ${lay.pts[k].y}em)`,
                        transform:`translate(-50%,-50%) rotate(${lay.pts[k].r}rad)`,whiteSpace:"pre"}}>{ch}</span>)}
                    </span>;
                  })() :
                  <span
                    className={
                      !obj.text ? "empty-text" : ""
                    }
                  >
                    {obj.text || "\u00A0"}
                  </span>
                )}

                {selected === obj.id && (
                  <>
                    {["tl", "tr", "bl", "br"].map(
                      (corner) => (
                        <div
                          key={corner}
                          className={`handle ${corner}`}
                          style={cornerInside(obj, corner)}
                          title="Drag to resize"
                          onPointerDown={(e) =>
                            startDrag(e, obj, "resize")
                          }
                        />
                      )
                    )}

                    {(obj.shape || obj.type === "text" || (obj.type === "photo" && obj.fit !== "cover" && !obj.clearSrc && !obj.lineArt)) && (obj.type !== "text" ? ["ml","mr","mt","mb"] as const : ["ml","mr"] as const).map(side =>
                      <div key={side} className={`handle side ${side}`}
                        title={obj.type === "text" ? (isCurved(obj) ? "Drag out for a gentler curve" : "Drag to make the text box wider or narrower") : !obj.shape ? "Drag in to trim, drag out to stretch" : side === "ml" || side === "mr" ? "Drag to stretch sideways" : "Drag to stretch up or down"}
                        onPointerDown={(e) => startDrag(e, obj, side === "ml" || side === "mr" ? "stretchX" : "stretchY")} />)}

                    <div className={"rotate-line" + (obj.y < 30 ? " rotate-below" : "")} />

                    <div
                      className={"rotate-handle" + (obj.y < 30 ? " rotate-below" : "")}
                      title="Drag to rotate"
                      onPointerDown={(e) =>
                        startDrag(e, obj, "rotate")
                      }
                    >
                      ↻
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/engrav/i.test(product.name)&&<p role="note" style={{background:"#FFF7E0",border:"1px solid #E9B949",borderRadius:10,padding:"8px 12px",fontSize:13,margin:"10px 0 0"}}>
            <b>Engraved item:</b> your design is cut into the metal in one tone, so colors won&apos;t show. Bold shapes, text and line art work best;
            choose a picture with a see-through background (no box behind it).</p>}
          <p className="note">
            Keep names, faces and important parts inside the dashed line; the edges may be trimmed.
            <br/>Drag to move · corners to resize · side tabs trim or stretch pictures, frames, lines and text · ↻ to rotate. Print colors may vary slightly.
          </p>

          {/* Save, download and start over, tucked into one small area. */}
          <details className="novea-save-area" style={{marginTop:14}}>
            <summary>Save, download or start over</summary>
            <div style={{paddingTop:10}}>
            {accountId ? <>
              <label htmlFor="mouse-pad-title">Design name</label>
              <input id="mouse-pad-title" value={designTitle} maxLength={100} onChange={e => setDesignTitle(e.target.value)} style={{width: "100%", padding: 10, border: "1px solid #d7d0c8", borderRadius: 8, boxSizing: "border-box"}} />
              <div className="button-row" style={{marginTop: 10}}>
                <button className="primary" disabled={saving || importing || !hasArtwork} onClick={() => saveProductDesign(false)}>{saving ? "Saving..." : "Save Design"}</button>
                <button disabled={saving || importing || !hasArtwork} onClick={() => saveProductDesign(true)}>Save as New Design</button>
              </div>
            </> : <p className="note"><Link href="/my-designs?from=design" target="_blank">Sign in</Link> to save an editable design.</p>}
            <div className="button-row" style={{marginTop: 10}}>
              <button disabled={exporting || objects.length === 0} onClick={downloadDesign}>{exporting ? "Preparing..." : "Download my design"}</button>
              <button type="button" className="danger"
                onClick={()=>{if(window.confirm("Clear the working artwork? Saved designs will not be deleted.")){setObjects([]);setSelected(null);setSavedId(null);setDesignTitle(defaultTitle);setBackground("#ffffff");}}}>
                Start over</button>
            </div>
            </div>
          </details>
          {message && (
            <p className="success" role="status">
              {message}
            </p>
          )}

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </section>

        {previewOffScreen && <button type="button" className="novea-see-preview"
          onClick={() => previewBoxRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>👀 See preview</button>}
        <section className="controls">
          <div ref={previewBoxRef} className="novea-shirt-art-preview novea-preview-sticky">
            <h3 style={{textAlign:"center",margin:"0 0 10px",color:"#652c46"}}>
              {(!!shirtPhoto||isVerifiedBabyFabric)&&!pickedSpot
                ? "Your Design on the Shirt"
                : "Your Design & Product Preview"}
            </h3>
            {(!!shirtPhoto||isVerifiedBabyFabric)&&!pickedSpot&&!(shirtGuideMissing&&hasArtwork)
              ?<>
                <div style={{position:"relative",height:320,
                  background:"#f7f5f1",borderRadius:10,overflow:"hidden"}}>
                  <PrintifyShirtPreview key={product.id}
                    name={product.name} option={product.option}
                    variantId={product.id} fallbackPhoto={finalProductPhoto.url}
                    exactColorPhoto={finalProductPhoto.kind==="exact"}
                    babyKids={isVerifiedBabyFabric}
                    artwork={hasArtwork?livePreview:null} onGuideMissing={setShirtGuideMissing}/>
                </div>
                <p className="novea-preview-note">
                  Move or resize your artwork on the left to preview its placement here.
                </p>
              </>
              :<ProductArtworkPreview
                blueprintId={expansionBlueprintId} variantId={Number(product.id)}
                position={duplexSize?(frontArt?"front":"back"):printSpot}
                name={product.name} option={product.option}
                photo={finalProductPhoto.url}
                artwork={duplexSize?(frontArt??backArt):hasArtwork?livePreview:null}
                backArtwork={duplexSize&&frontArt?backArt:null}
                startView={duplexSize&&side==="back"&&frontArt&&backArt?1:0}
                width={PRINT_WIDTH} height={OUTPUT_HEIGHT} onPreview={setMockupUrl}/>}
            {/* Owner 12/25: the back choice sits by the preview, where shoppers look. */}
            {foldedPanel&&<label style={{display:"flex",justifyContent:"center",alignItems:"center",gap:8,fontSize:15,fontWeight:700,color:"#652c46",
              margin:"10px 0 0",padding:"10px 12px",background:"#FBF4F7",border:"1px solid #E6D3DC",borderRadius:12,cursor:"pointer"}}>
              <input type="checkbox" checked={sleeveBack} onChange={e=>{setSleeveBack(e.target.checked);setObjects(o=>[...o]);}} style={{width:20,height:20}}/>
              <span>Print on the back too<span style={{display:"block",fontSize:12,fontWeight:400,color:"#604f55"}}>The zipper runs down the middle of the back.</span></span></label>}
          </div>
          <section className="novea-product-options" aria-label="Choose product option">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap",marginBottom:10}}>
              <h3 style={{margin:0,color:"#652c46"}}>Size, Color &amp; Style</h3>
              <button type="button" onClick={()=>void changeProductKeepingDesign()} disabled={switchingProduct}
                style={{background:"#fff",color:"#652c46",border:"2px solid #652c46",borderRadius:20,
                  padding:"8px 14px",fontWeight:700,cursor:"pointer",minHeight:40}}>
                {switchingProduct?"Saving your design…":"Change product"}</button>
            </div>
            {switchError&&<p role="alert" className="note">{switchError}</p>}
            {finalOptions.length>1
              ?product.name==="Puzzle"
                ?<PuzzleVariantControls variants={finalOptions} selected={product} onChange={onSelectProduct}/>
                :isVerifiedBabyFabric
                  ?<BabyKidsVariantPickers variants={finalOptions} selected={product} onChange={onSelectProduct}/>
                  // Same color circles and size buttons as the shop cards (owner, 12/21).
                  :<SplitOptionPicker rows={finalOptions.map(v=>({id:String(v.id),label:v.option}))} value={String(product.id)}
                      fallbackLabel="Product option" onChange={id=>onSelectProduct(id)}/>
              :<p style={{margin:"0 0 8px",fontSize:14}}>{product.option}</p>}
            {displayPrices[product.id]===undefined&&/crew neck|v-neck/i.test(product.name)&&
              <p className="novea-option-hold">This size or color isn't priced for sale.
                Choose an approved option to order.</p>}
          </section>
          <h2 className="novea-tools-heading">More options</h2>
          {/* Upload lives on the big "Upload a photo" button now; this menu stays hidden so its file picker keeps working. */}
          <details hidden>
            <summary>Upload Artwork or Photo</summary>

            <div className="tool-content">
              <p className="note">Or paste an image (Ctrl+V / ⌘V).</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) =>
                  uploadArtwork(e.target.files?.[0])
                }
              />

              {objects
                .filter((obj) => obj.type === "photo")
                .map((obj, index) => (
                  <div
                    key={obj.id}
                    className={`photo-row ${
                      selected === obj.id
                        ? "selected-card"
                        : ""
                    }`}
                  >
                    <img
                      src={obj.src}
                      alt={`Artwork ${index + 1}`}
                    />

                    <button
                      onClick={() => selectObject(obj.id)}
                    >
                      Photo {index + 1}
                    </button>

                    <button
                      className="danger"
                      onClick={() => deleteObject(obj.id)}
                    >
                      Delete
                    </button>
                  </div>
                ))}

              {active?.type === "photo" && (
                <>
                  <label>Photo placement: fit the whole image, or fill the print area.</label>

                  <div className="button-row">
                    <button type="button" onClick={() => { void applyPhotoPlacement("cover"); }}>
                      Fill Entire Product
                    </button>
                    <button type="button" onClick={() => { void applyPhotoPlacement("contain"); }}>
                      Show Full Photo
                    </button>
                  </div>
                </>
              )}
            </div>
          </details>

          <details>
            <summary>Choose from My Designs</summary>
            <div className="tool-content">
              {!accountReady ? <p>Checking account...</p> : !accountId ? (
                <p><a href="/my-designs?from=design" target="_blank" rel="noopener noreferrer">Sign in / Create Account</a> to choose saved artwork.</p>
              ) : designsLoading ? <p>Loading your designs...</p> : (
                <>
                  {savedDesigns.length === 0 && !designsError && <p>No saved designs yet. <a href="/my-designs?from=design" target="_blank" rel="noopener noreferrer">Open My Designs</a>.</p>}
                  <div className="saved-grid">
                    {savedDesigns.map(design => (
                      <div key={design.id} style={{display:"flex",flexDirection:"column",gap:4}}>
                      <button className="saved-card" disabled={importing} onClick={() => importSavedDesign(design.id)}>
                        {design.thumbnail && /^data:image\/(png|jpeg|webp);base64,/.test(design.thumbnail) ? <img src={design.thumbnail} alt="" /> : <span className="saved-placeholder">Saved artwork</span>}
                        <strong>{design.title || "Untitled Design"}</strong>
                        <span>{design.product_type === productType ? "Edit product design" : "Use this design"}</span>
                      </button>
                      {/* Owner 12/27: delete a saved design right from this list. */}
                      <button type="button" disabled={importing} onClick={() => void deleteSavedDesign(design.id, design.title)}
                        style={{alignSelf:"center",background:"none",border:"none",color:"#a3324d",textDecoration:"underline",cursor:"pointer",fontSize:13,padding:"2px 6px"}}>
                        Delete</button>
                      </div>
                    ))}
                  </div>
                  {importing && <p role="status">Preparing your artwork...</p>}
                </>
              )}
              {designsError && <p className="error" role="alert">{designsError}</p>}
            </div>
          </details>
          <details hidden={active?.type!=="text"}>
            <summary>More text styles (outline, shadow, size)</summary>

            <div className="tool-content">
              {objects
                .filter((obj) => obj.type === "text")
                .map((obj, index) => (
                  <div
                    key={obj.id}
                    className={`text-card ${
                      selected === obj.id
                        ? "selected-card"
                        : ""
                    }`}
                  >
                    <div className="card-heading">
                      <button
                        onClick={() => selectObject(obj.id)}
                      >
                        Text {index + 1}
                      </button>

                      <button
                        className="danger"
                        onClick={() =>
                          deleteObject(obj.id)
                        }
                      >
                        Delete
                      </button>
                    </div>

                    <textarea
                      id={`text-input-${obj.id}`}
                      rows={2}
                      maxLength={200}
                      value={obj.text ?? ""}
                      placeholder="Type your text here..."
                      onFocus={() =>
                        setSelected(obj.id)
                      }
                      onChange={(e) =>
                        updateObject(obj.id, {
                          text: e.target.value,
                        })
                      }
                    />

                    {selected === obj.id && (
                      <>
                        <label>Font</label>

                        <select
                          value={obj.font}
                          onChange={(e) =>
                            updateObject(obj.id, {
                              font: e.target.value,
                            })
                          }
                        >
                          {fonts.map((font) => (
                            <option
                              key={font}
                              value={font}
                              style={{
                                fontFamily: font,
                              }}
                            >
                              {font}
                            </option>
                          ))}
                        </select>

                        <label>Formatting</label>

                        <div className="button-row">
                          <button
                            className={
                              obj.bold ? "selected" : ""
                            }
                            aria-pressed={obj.bold}
                            onClick={() => {
                              updateObject(obj.id, {
                                bold: !obj.bold,
                              });
                              selectObject(obj.id);
                            }}
                          >
                            <strong>B</strong>
                          </button>

                          <button
                            className={
                              obj.italic
                                ? "selected"
                                : ""
                            }
                            aria-pressed={obj.italic}
                            onClick={() => {
                              updateObject(obj.id, {
                                italic: !obj.italic,
                              });
                              selectObject(obj.id);
                            }}
                          >
                            <em>I</em>
                          </button>

                        </div>

                        {!engraved && <>
                        <label>Text color</label>
                        <div className="text-palette">
                          {textColors.map((color) => (
                            <button key={color} type="button" className="text-swatch"
                              title={color} aria-label={`Text color ${color}`}
                              aria-pressed={obj.color?.toLowerCase() === color.toLowerCase()}
                              style={{ backgroundColor: color }}
                              onClick={() => updateObject(obj.id, { color: color })} />
                          ))}
                        </div>
                        <div className="custom-text-color">
                          <input type="color" aria-label="Custom text color"
                            value={/^#[0-9a-f]{6}$/i.test(obj.color || "") ? obj.color! : "#ffffff"}
                            onChange={(e) => updateObject(obj.id, { color: e.target.value })} />
                          <span>Custom color</span>
                        </div>
                        <label>Text background</label>
                        <div className="text-palette">
                          {textColors.map((color) => (
                            <button key={color} type="button" className="text-swatch"
                              title={color} aria-label={`Text background ${color}`}
                              aria-pressed={obj.textBackground?.toLowerCase() === color.toLowerCase()}
                              style={{ backgroundColor: color }}
                              onClick={() => updateObject(obj.id, { textBackground: color })} />
                          ))}
                        </div>
                        <div className="custom-text-color">
                          <input type="color" aria-label="Custom text background"
                            value={/^#[0-9a-f]{6}$/i.test(obj.textBackground || "") ? obj.textBackground! : "#ffffff"}
                            onChange={(e) => updateObject(obj.id, { textBackground: e.target.value })} />
                          <span>Custom color</span>
                        </div>
                        <button type="button" aria-pressed={!obj.textBackground || obj.textBackground === "transparent"}
                          onClick={() => updateObject(obj.id, { textBackground: "transparent" })}>
                          Transparent background
                        </button>
                        </>}

                        <label>Text Size</label>

                        <input
                          type="number"
                          min="1"
                          max="40"
                          step="0.5"
                          value={
                            Math.round(obj.scale * 10) /
                            10
                          }
                          onChange={(e) =>
                            updateObject(obj.id, {
                              scale: Math.max(
                                1,
                                Math.min(
                                  40,
                                  Number(e.target.value)
                                )
                              ),
                            })
                          }
                        />
                      </>
                    )}
                  </div>
                ))}

              <button
                className="primary"
                onClick={addText}
              >
                + Add Text
              </button>
            </div>
          </details>

          {!fabricProduct && !engraved && <details>
            <summary>Printed Artwork Background</summary>

            <div className="tool-content">
              <p className="note">Prints behind your artwork, not the product color. Choose Transparent to print only your artwork.</p>
              <button type="button" aria-pressed={background === "transparent"} onClick={()=>setBackground("transparent")}>Transparent {background === "transparent" ? "✓" : ""}</button>
              <div className="colors">
                {colors.map((color) => (
                  <button
                    key={color}
                    aria-label={`Background ${color}`}
                    aria-pressed={background === color}
                    className="swatch"
                    style={{
                      background: color,
                      outline:
                        background === color
                          ? "2px solid #555"
                          : "none",
                    }}
                    onClick={() => {
                      setBackground(color);
                      setMessage("");
                    }}
                  />
                ))}

                {/* Owner 12/25: a round rainbow "more colors" button like the text colors,
                    not a square box; a picked custom color shows as its own dot. */}
                {background !== "transparent" && !GRAD_RE.test(background) && !colors.some(c => c.toLowerCase() === background.toLowerCase()) &&
                  <button type="button" className="swatch" aria-label={`Background ${background}`} aria-pressed={true}
                    style={{ background, outline: "2px solid #555" }} />}
                <label title="More colors" className="swatch" style={{ position: "relative", overflow: "hidden", display: "inline-block", cursor: "pointer",
                  background: "conic-gradient(#e53935,#fdd835,#43a047,#1e88e5,#5e35b1,#e53935)" }}>
                  <input
                    type="color"
                    aria-label="More background colors"
                    value={background === "transparent" ? "#ffffff" : background}
                    onChange={(e) => {
                      setBackground(e.target.value);
                      setMessage("");
                    }}
                    style={{ position: "absolute", inset: 0, opacity: 0, width: "100%", height: "100%", cursor: "pointer" }}
                  />
                </label>
              </div>
              {/* Owner 12/25: gradient = one color fading into another. */}
              {(()=>{const m=/^grad:(#[0-9a-f]{6}):(#[0-9a-f]{6}):([vhd])$/i.exec(background);
                const from=m?m[1]:(/^#[0-9a-f]{6}$/i.test(background)?background:"#F8C8DC"), to=m?m[2]:"#C3A6D6", dir=m?m[3]:"v";
                const set=(f:string,t:string,d:string)=>{setBackground("grad:"+f+":"+t+":"+d);setMessage("");};
                return <div style={{marginTop:12}}>
                  <p className="note" style={{margin:"0 0 6px",fontWeight:700}}>Gradient (one color fading into another)</p>
                  <div className="colors">
                    {GRADIENT_PRESETS.map(g=><button key={g} type="button" className="swatch" aria-label={"Gradient "+g.slice(5)} aria-pressed={background===g}
                      style={{background:cssBackground(g),outline:background===g?"2px solid #555":"none"}} onClick={()=>{setBackground(g);setMessage("");}}/>)}
                  </div>
                  <div style={{display:"flex",flexWrap:"wrap",gap:10,alignItems:"center",marginTop:8,fontSize:14}}>
                    <label style={{display:"inline-flex",alignItems:"center",gap:6}}>From
                      <input type="color" aria-label="Gradient from color" value={from} onChange={e=>set(e.target.value,to,dir)} style={{width:34,height:34}}/></label>
                    <label style={{display:"inline-flex",alignItems:"center",gap:6}}>To
                      <input type="color" aria-label="Gradient to color" value={to} onChange={e=>set(from,e.target.value,dir)} style={{width:34,height:34}}/></label>
                    <span role="group" aria-label="Gradient direction" style={{display:"inline-flex",gap:4}}>
                      {([["v","↓","Top to bottom"],["h","→","Left to right"],["d","↘","Corner to corner"]] as Array<[string,string,string]>).map(([d,ic,l])=>
                        <button key={d} type="button" title={l} aria-label={l} aria-pressed={m?dir===d:false} onClick={()=>set(from,to,d)}
                          style={{minWidth:38,minHeight:34,fontSize:17,fontWeight:700,border:"1px solid #c9bfc4",borderRadius:8,
                            background:m&&dir===d?"#FBF4F7":"#fff",color:"#652c46",outline:m&&dir===d?"2px solid #652c46":"none"}}>{ic}</button>)}
                    </span>
                  </div>
                </div>;})()}
            </div>
          </details>}

          <details>
            <summary>Object Layers</summary>

            <div className="tool-content">
              <p className="layer-note">
                Front to back. Drag rows or use the arrows to reorder. Click a layer to select it.
              </p>

              {[...objects].reverse().map((obj, index) => (
                <div key={obj.id} draggable onDragStart={e => { draggedLayer.current = obj.id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(obj.id)); }} onDragEnd={() => { draggedLayer.current = null; }} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const id = draggedLayer.current; draggedLayer.current = null; if (id === null || id === obj.id) return; setObjects(prev => { const from = prev.findIndex(o => o.id === id); const to = prev.findIndex(o => o.id === obj.id); if (from < 0 || to < 0) return prev; const next = [...prev]; const [item] = next.splice(from, 1); next.splice(to, 0, item); return next; }); setSelected(id); }} style={{display:"flex", gap:6, alignItems:"center", marginBottom:6}}>
                  <span title="Drag to reorder" style={{cursor:"grab"}}>☰</span>
                  <button className={`layer-row ${selected === obj.id ? "selected" : ""}`} style={{flex:1, minWidth:0, overflowWrap:"anywhere", margin:0}} onClick={() => selectObject(obj.id)}>{obj.type === "photo" ? `Photo ${objects.filter(o => o.type === "photo").findIndex(o => o.id === obj.id)+1}` : obj.text || "Empty text"}</button>
                  <button aria-label="Move layer forward" disabled={index===0} onClick={() => {setSelected(obj.id); moveLayer(obj.id,1);}}>Forward</button>
                  <button aria-label="Move layer backward" disabled={index===objects.length-1} onClick={() => {setSelected(obj.id); moveLayer(obj.id,-1);}}>Back</button>
                </div>
              ))}

              {objects.length === 0 && (
                <p className="note">No objects added.</p>
              )}
            </div>
          </details>



          <section className="approval-panel" id="novea-confirm-design" style={{scrollMarginTop:24}}>
            <h2 id="novea-confirm-design">Confirm Your Design</h2>
            {ribbonMagnified&&<p className="note" role="note">
              The ribbon print is a continuous 1.5-inch by 72-inch narrow strip.
              The editing workspace was magnified horizontally for easier
              positioning, but your final printed artwork keeps the actual
              narrow ribbon proportions. Confirm the final proof before ordering.
            </p>}
            <p>Check your design, then confirm it below.</p>
            {/sticker/i.test(product.name)&&
              <p className="note">Sticker cut lines and transparent areas may vary
                from the on-screen design.</p>}
            {product.name==="Engraved Leatherette Ornament"&&
              <p className="note">Laser engraving is single-color, not a full-color
                photo print. Check engraving suitability before ordering.</p>}
            {printsBothSides&&
              <p className="note">The same confirmed design prints on BOTH sides. The preview shows one side.</p>}
            {printsAllFourSockPanels&&
              <p className="note">The preview shows only one of FOUR panels receiving the same design.</p>}
            <label className="approval-label">
              <input type="checkbox" checked={approved} disabled={!hasArtwork || proofLoading || testingCheckout || importing} onChange={e => { void confirmDesign(e.target.checked); }} />
              <span>I confirm the selected product option, {fabricProduct ? "fabric color" : "printed background"} and artwork for this design.</span>
            </label>
            {proofLoading && <p className="note" role="status">Preparing your confirmed artwork for printing…</p>}
            {!approved && hasArtwork && <p className="note">Please confirm again after any artwork or product change.</p>}
            {approved && <p className="success" role="status">✓ Design confirmed.</p>}
          </section>
      {product.id==="149519" && (
        <p className="note">
          Looking for a more affordable 4-piece set? <a href="/creative-studio/products/editor?variant=72872">See the Corkwood Coaster Set</a>.
        </p>
      )}
      {!canCheckout && <p className="novea-option-hold">This option is unavailable to order right now. You can still save your design.</p>}
          {canCheckout ? <>
            {mousePadCheckout && <p className="note"><strong>$14.99</strong></p>}
            <p className="note">{!accountReady ? "Checking account..." : accountEmail ? `Signed in as ${accountEmail}` : "Sign in to order your personalized product."}</p>
            <p className="note"><a href="/my-designs?from=design" target="_blank" rel="noopener noreferrer">{accountEmail ? "My Designs" : "Sign In / Create Account (new tab)"}</a>
              {!accountEmail&&" · After signing in, return to this tab. Your artwork should still be here."}</p>
            <p className="note" role="status" style={{fontWeight:700,color:"#652C46"}}>
              {!hasArtwork ? "To order: upload or add your artwork first." : !approved ? "Next: check the design confirmation box above." : !accountEmail ? "Next: sign in using My Designs." : !mousePadCheckout && (!shippingPreview || shippingPreview.variantId !== Number(product.id)) ? "US shipping-inclusive pricing is being verified." : "Your design is confirmed. You can continue to secure checkout."}
            </p>
            {!mousePadCheckout&&<div className="novea-shipping-choice" role="note" style={{
              margin:"12px 0",padding:"12px 14px",border:"1px solid #d9e0d4",
              background:"#f8fbf6",borderRadius:10,color:"#31513b",fontSize:13,
              lineHeight:1.5
            }}>
              <strong>Delivery time</strong>
              <p style={{margin:"5px 0 0"}}>Made to order. Making: about {DELIVERY.make}.
                U.S. shipping: about {DELIVERY.ship}. These are estimates and vary by product.
                If faster shipping is offered, you can choose it at checkout; any extra
                charge is shown before you pay. <a href="/shipping-policy" style={{color:"#31513b"}}>Shipping details</a></p>
            </div>}
            <p className="note">You're only charged if you complete payment.</p>
            <p className="note" style={{fontWeight:700,color:"#652c46"}}>Need 10 or more? Save 5% on 10 or more.{" "}
              <a href={"/bulk-orders?product="+encodeURIComponent(customerProductName(product.name))+"&option="+encodeURIComponent(product.option)+"&variant="+product.id+(displayPrice!==undefined?"&price="+displayPrice:"")} style={{color:"#652c46"}}>Get a bulk quote</a></p>
            {WELCOME_SHOWN&&!mousePadCheckout&&!noFirstOrderDiscount(product.name)&&<p className="note" style={{margin:"6px 0",color:"#2F5E3B",fontWeight:700}}>🎁 First order? 10% off eligible items, taken off automatically. You&apos;ll see it on the checkout page before you pay. <a href="/shipping-policy#first-order" style={{color:"#2F5E3B",fontWeight:400}}>Details</a></p>}
            {buyHelp&&<p className="note" role="alert" style={{fontWeight:700,color:"#8a1f3d"}}>{buyHelp}{!accountEmail&&accountReady&&<>{" "}<a href="/my-designs?from=design" target="_blank" rel="noopener noreferrer">Sign in / Create account</a></>}</p>}
            {cartAllowed&&<label style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8,margin:"6px 0 10px",fontWeight:700,color:"#652c46"}}>
              Quantity
              <select value={qty} onChange={e=>setQty(Number(e.target.value))}
                style={{padding:"6px 10px",borderRadius:8,border:"1px solid #c9b6bf",fontSize:16}}>
                {[1,2,3,4,5,6,7,8,9].map(n=><option key={n} value={n}>{n}</option>)}
              </select>
              {qty>1&&typeof cartPriceCents==="number"&&<span style={{fontWeight:400,color:"#555"}}>{qty} × {displayMoney(cartPriceCents)} = {displayMoney(cartPriceCents*qty)}</span>}
            </label>}
            <button className="checkout" disabled={testingCheckout || saving || importing || proofLoading} onClick={buyNow}>{testingCheckout ? "Saving Artwork / Opening Stripe..." : qty > 1 && cartAllowed ? `Continue to Secure Checkout (${qty})` : "Continue to Secure Checkout"}</button>
            {cartAllowed&&<button type="button" className="checkout" style={{background:"#fff",color:"#652C46",border:"2px solid #652C46",marginTop:8}}
              disabled={testingCheckout || saving || importing || proofLoading}
              onClick={() => { if (!buyStepMissing()) void addThisToCart(); }}>{testingCheckout ? "Saving…" : qty > 1 ? `🛒 Add ${qty} to cart` : "🛒 Add to cart"}</button>}
            {cartNote&&<p className="note" role="status" style={{fontWeight:700,color:"#2F5E3B"}}>✓ {cartNote} <a href="/cart" style={{color:"#2F5E3B"}}>View cart &amp; check out</a> · or keep shopping.</p>}
            <p className="note">Secure payment by Stripe.</p>
          </> : <p className="note">Design preview only. Purchasing is not enabled for this product.</p>}
          {!merchTestCheckoutEnabled && testCheckoutNote && !mousePadCheckout && (
            <p className="note" style={{color:"#8a1f3d"}}>Owner: Test Checkout is off. {testCheckoutNote}</p>
          )}
          {merchTestCheckoutEnabled && !mousePadCheckout && (
            <div style={{marginTop:14,padding:12,border:"1px solid #c1b5a9",borderRadius:10}}>
              <p className="note"><strong>OWNER TEST ONLY — Stripe test card</strong></p>
              <button className="checkout" type="button"
                disabled={testingCheckout || saving || importing || proofLoading ||
                  !accountReady || !accountEmail || !approved ||
                  !shippingPreview || shippingPreview.variantId !== Number(product.id)}
                onClick={() => startCheckout(true)}>
                Test Checkout — No Real Charge
              </button>
              {cartAllowed&&<button className="checkout" type="button" style={{marginTop:8}}
                disabled={testingCheckout || saving || importing || proofLoading || !accountReady || !accountEmail || !approved}
                onClick={() => void addThisToCart(true)}>Add to cart (test) — then open /cart?test=1</button>}
              <p className="note">Test orders never enter Printify production.</p>
            </div>
          )}
          {checkoutError && <p className="error" role="alert">{checkoutError}</p>}
          {checkoutError && checkoutPaused && <p style={{textAlign:"center",margin:"4px 0 10px"}}>
            <Link href="/creative-studio/products" style={{color:"#652c46",fontWeight:700}}>Browse other products →</Link></p>}
        </section>
      </div>

      <style jsx>{`
        .keepsake-page {
          background: #F4F2F0;
          min-height: 100vh;
          padding: 32px 24px 60px;
          color: #393531;
          font-family: Arial, sans-serif;
          font-size: 16px;
        }

        .back {
          color: #393531;
          text-decoration: none;
          font-size: 14px;
        }

        h1 {
          text-align: center;
          font-size: 32px;
          margin: 28px 0 10px;
        }

        .intro {
          text-align: center;
          margin-bottom: 32px;
        }

        .novea-editor-heading {
          max-width:1150px;margin:0 auto 16px;display:flex;align-items:center;
          justify-content:space-between;gap:10px 16px;flex-wrap:wrap;
        }
        .novea-editor-heading h1 {font-size:24px;text-align:left;margin:0;flex:1 1 300px;color:#652c46;}
        .novea-editor-meta {display:flex;gap:10px 16px;align-items:center;flex-wrap:wrap;
          font-size:14px;color:#604f55;}
        .novea-editor-meta strong {font-size:17px;color:#652c46;}
        .novea-new-design {float:right;font-size:12px;padding:6px 10px;margin:-3px 0 10px;}
        .novea-tools-heading {font-size:18px;margin:16px 0 12px;}
        .novea-preview-note {font-size:12px;color:#66505a;margin:8px 0 0;text-align:center;}
        .novea-product-options {border:1px solid #eadbd0;padding:14px;border-radius:12px;
          margin:12px 0;background:#fffdfb;}
        .novea-product-options label {margin:0;font-weight:600;font-size:13px;}
        .novea-product-options select {display:block;width:100%;margin:5px 0 0;min-width:0;
          padding:10px;border:1px solid #cbbac3;border-radius:8px;background:#fff;color:#333;}
        .novea-option-grid {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}
        .novea-option-hold {font-size:13px;color:#604f55;text-align:center;line-height:1.45;}
        .workspace {
          max-width: 1150px;
          margin: auto;
          display: grid;
          grid-template-columns: 1.3fr 1fr;
          gap: 24px;
          align-items: start;
        }

        .preview-section,
        .controls {
          background: white;
          border: 1px solid #e5ded5;
          border-radius: 16px;
          padding: 24px;
          min-width: 0;
        }

        .preview-section {
          position: sticky;
          top: 12px;
          align-self: start;
          max-height: calc(100vh - 24px);
          overflow-y: auto;
        }
        @media (max-width: 760px) {
          .preview-section { position: static; max-height: none; overflow: visible; }
        }

        h2 {
          font-size: 20px;
          margin: 0 0 20px;
        }

        .preview-section h2 {
          text-align: center;
        }

        .novea-spot-choice { display: flex; gap: 8px; align-items: center; justify-content: center; flex-wrap: wrap; margin: 0 0 12px; font-weight: 700; color: #652c46; }
        .novea-spot-choice button { border: 2px solid #E3D6DC; background: #fff; color: #652c46; border-radius: 20px; padding: 8px 18px; font-weight: 700; font-size: 15px; cursor: pointer; min-height: 40px; }
        .novea-spot-choice button[aria-pressed="true"] { border-color: #652c46; background: #652c46; color: #fff; }
        .novea-color-bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: center; margin: 0 0 12px; }
        .novea-keep-coloring { background: #477D6A; color: #fff; border: none; border-radius: 22px; padding: 10px 18px; font-weight: 700; font-size: 15px; cursor: pointer; min-height: 42px; }
        .novea-blank-toggle button { border: 1px solid #c9bfc4; background: #fff; color: #652c46; border-radius: 18px; padding: 6px 12px; font-weight: 700; cursor: pointer; min-height: 36px; }
        .novea-blank-toggle { display: inline-flex; gap: 6px; align-items: center; flex-wrap: wrap; justify-content: center; font-size: 13px; font-weight: 700; color: #652c46; }
        .novea-blank-toggle button[aria-pressed="true"] { background: #652c46; color: #fff; border-color: #652c46; }
        .novea-preview-sticky { position: static; }
        .novea-see-preview { position: fixed; right: 18px; bottom: 74px; z-index: 40; background: #652c46; color: #fff; border: 0;
          border-radius: 99px; padding: 10px 16px; font-weight: 700; font-size: 15px; box-shadow: 0 4px 14px rgba(0,0,0,.18); cursor: pointer; }
        .novea-quick-text { border: 2px solid #E3D6DC; border-radius: 14px; padding: 10px; margin: 0 0 12px; background: #FBF8F9; }
        .novea-quick-text textarea { width: 100%; box-sizing: border-box; font-size: 17px; padding: 10px; border: 1px solid #c9bfc4; border-radius: 10px; }
        .novea-quick-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; align-items: center; justify-content: center; }
        .novea-quick-row button { min-width: 36px; min-height: 36px; border: 1px solid #c9bfc4; border-radius: 8px; background: #fff; cursor: pointer; font-size: 16px; color: #2B1D23; }
        .novea-quick-row button[aria-pressed="true"] { border: 2px solid #652c46; background: #F3E6EC; }
        .novea-quick-row select { min-height: 38px; border-radius: 8px; border: 1px solid #c9bfc4; padding: 0 8px; font-size: 15px; }
        .novea-quick-row .novea-quick-swatch { width: 30px; min-width: 30px; height: 30px; min-height: 30px; border-radius: 50%; padding: 0; border: 1px solid #b9adb3; }
        .novea-quick-row .novea-quick-swatch[aria-pressed="true"] { border: 3px solid #652c46; }
        @font-face { font-family: "Lobster"; src: url("/fonts/lobster.woff2") format("woff2"); font-display: swap; }
        @font-face { font-family: "Bebas Neue"; src: url("/fonts/bebas-neue.woff2") format("woff2"); font-display: swap; }
        @font-face { font-family: "Pacifico"; src: url("/fonts/pacifico.woff2") format("woff2"); font-display: swap; }
        @font-face { font-family: "Great Vibes"; src: url("/fonts/great-vibes.woff2") format("woff2"); font-display: swap; }
        @font-face { font-family: "Oswald"; src: url("/fonts/oswald-bold.woff2") format("woff2"); font-weight: 400 900; font-display: swap; }
        @font-face { font-family: "Playfair Display"; src: url("/fonts/playfair-bold.woff2") format("woff2"); font-weight: 400 900; font-display: swap; }
        @font-face { font-family: "Playfair Display"; src: url("/fonts/playfair-bold-italic.woff2") format("woff2"); font-weight: 400 900; font-style: italic; font-display: swap; }
        .novea-ready-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 8px; }
        .novea-ready-grid button { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px; border: 1px solid #e3d3da; border-radius: 10px; background: #fff; cursor: pointer; font-weight: 700; color: #652c46; font-size: 13px; }
        .novea-ready-grid img { width: 100%; height: 90px; object-fit: contain; }
        .novea-ready-style { height: 90px; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden; background: #fff; }
        .novea-ready-word { height: 90px; display: flex; align-items: center; justify-content: center; text-align: center; font-family: Georgia, serif; font-weight: 700; font-size: 15px; border: 3px double #652c46; padding: 4px; box-sizing: border-box; width: 100%; }
        .novea-add-row { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 7px; margin: 4px 0 10px; }
        @media (max-width: 1100px) { .novea-add-row { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
        @media (max-width: 760px) { .novea-add-row { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
        @media (max-width: 480px) { .novea-add-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        .novea-clip-box { border: 1px solid #e4d7dd; background: #fffafc; border-radius: 12px; padding: 12px; margin: 0 0 12px; max-height: 360px; overflow: auto; }
        .novea-clip-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(52px, 1fr)); gap: 6px; }
        .novea-clip-grid button { display: flex; align-items: center; justify-content: center; padding: 6px; border: 1px solid #eadfe4; border-radius: 10px; background: #fff; cursor: pointer; }
        .novea-clip-grid button:hover { border-color: #652c46; }
        .novea-add-row button { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 6px 4px; min-height: 64px;
          border: 2px solid #E3D6DC; border-radius: 14px; background: #FBF8F9; color: #652c46; font-weight: 700; font-size: 13px; line-height: 1.15; cursor: pointer;
          min-width: 0; hyphens: manual; text-align: center; }
        .novea-add-row button span { font-size: 22px; line-height: 1; }
        .novea-add-row button:hover { border-color: #652c46; background: #fff; }
        .novea-save-area summary { cursor: pointer; font-weight: 700; color: #652c46; text-align: center; padding: 8px; }
        .novea-page-picker { position: fixed; inset: 0; z-index: 900; background: rgba(43,29,35,.55); display: flex; align-items: center; justify-content: center; padding: 14px; }
        .novea-page-picker > div { background: #fff; border-radius: 16px; max-width: 900px; width: 100%; max-height: 92vh; overflow: auto; padding: 18px; }
        .novea-page-picker ul { list-style: none; padding: 0; margin: 12px 0 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 12px; }
        .novea-page-picker li button { width: 100%; border: 1px solid #eadde3; border-radius: 12px; background: #fff; padding: 8px; cursor: pointer; display: flex; flex-direction: column; gap: 6px; align-items: center; color: #3a2a31; font-weight: 700; font-size: 13px; }
        .novea-page-picker li button:hover { border-color: #652c46; }
        .novea-page-picker img { width: 100%; aspect-ratio: 3 / 4; object-fit: contain; }
        @media (max-width: 420px) { .novea-add-row button { font-size: 13px; min-height: 60px; } }

        .preview-toolbar {
          display: flex;
          justify-content: center;
          gap: 8px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }

        .mouse-pad {
          width: 100%;
          aspect-ratio: 2925 / 2502;
          container-type: inline-size;
          border-radius: 18px;
          overflow: hidden;
          outline: 2px solid #555;
          box-shadow: 0 6px 12px #00000020;
          position: relative;
          isolation: isolate;
          display: flex;
          align-items: center;
          justify-content: center;
          touch-action: none;
          box-sizing: border-box;
        }

        .mouse-pad:focus-visible {
          outline: 2px solid #829caf;
        }

        .placeholder {
          color: #888;
          text-align: center;
          pointer-events: none;
        }

        .design-object {
          position: absolute;
          cursor: move;
          user-select: none;
          touch-action: none;
        }

        .photo-object {
          aspect-ratio: 2925 / 2502;
        }

        .photo-object img {
          width: 100%;
          height: 100%;
          display: block;
          pointer-events: none;
          user-select: none;
          max-width: none;
          position: absolute;
          inset: 0;
        }

        .text-object {
          text-align: center;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          max-width: 95%;
          min-width: 28px;
          min-height: 20px;
          line-height: 1.2;
        }

        .empty-text {
          display: inline-block;
          min-width: 28px;
        }

        .active {
          outline: 2px solid #347caf;
          box-shadow: 0 0 0 3px white;
        }

        .handle, .rotate-handle { pointer-events: auto; }
        .handle {
          position: absolute;
          width: 14px;
          height: 14px;
          background: white;
          border: 2px solid #347caf;
          border-radius: 3px;
          touch-action: none;
          z-index: 5;
          box-sizing: border-box;
        }

        .tl {
          top: -7px;
          left: -7px;
          cursor: nwse-resize;
        }

        .tr {
          top: -7px;
          right: -7px;
          cursor: nesw-resize;
        }

        .bl {
          bottom: -7px;
          left: -7px;
          cursor: nesw-resize;
        }

        .br {
          bottom: -7px;
          right: -7px;
          cursor: nwse-resize;
        }

        /* Owner 12/27: side handles stretch frames, lines and boxes one way. */
        .handle.side { border-radius: 7px; background: #eaf3fb; }
        .ml, .mr { top: 50%; width: 12px; height: 26px; margin-top: -13px; cursor: ew-resize; }
        .ml { left: -6px; }
        .mr { right: -6px; }
        .mt, .mb { left: 50%; width: 26px; height: 12px; margin-left: -13px; cursor: ns-resize; }
        .mt { top: -6px; }
        .mb { bottom: -6px; }
        /* Owner 12/28: side tabs were hard to grab on a phone — bigger tabs and a
           much bigger invisible touch area around every handle. */
        @media (pointer: coarse) {
          .handle::after { content: ""; position: absolute; inset: -14px; }
          .handle.ml, .handle.mr { width: 18px; height: 40px; margin-top: -20px; }
          .handle.ml { left: -9px; } .handle.mr { right: -9px; }
          .handle.mt, .handle.mb { width: 40px; height: 18px; margin-left: -20px; }
          .handle.mt { top: -9px; } .handle.mb { bottom: -9px; }
        }

        .rotate-line {
          position: absolute;
          width: 2px;
          height: 22px;
          background: #347caf;
          left: 50%;
          top: -22px;
          pointer-events: none;
        }

        .rotate-handle.rotate-below { top: auto; bottom: -42px; }
        .rotate-line.rotate-below { top: auto; bottom: -22px; }
        .rotate-handle {
          position: absolute;
          top: -42px;
          left: 50%;
          transform: translateX(-50%);
          width: 26px;
          height: 26px;
          border: 2px solid #347caf;
          background: white;
          color: #347caf;
          border-radius: 50%;
          font: bold 19px Arial;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: grab;
          touch-action: none;
          z-index: 6;
        }

        details {
          border: 1px solid #e5ded5;
          border-radius: 10px;
          margin-bottom: 14px;
          overflow: hidden;
        }

        summary {
          background: #f7f3ee;
          padding: 14px;
          font-weight: 600;
          cursor: pointer;
        }

        .tool-content {
          padding: 16px;
        }

        label {
          display: block;
          font-weight: 600;
          font-size: 14px;
          margin: 16px 0 10px;
        }

        input[type="file"],
        select,
        textarea {
          width: 100%;
          box-sizing: border-box;
        }

        select,
        textarea,
        input[type="number"] {
          border: 1px solid #d7d0c8;
          border-radius: 8px;
          padding: 10px;
          background: white;
          color: #393531;
          font-size: 14px;
        }

        input[type="number"] {
          width: 90px;
        }

        .text-card textarea { background: #fff; color: #222; caret-color: #222; }
        .text-card textarea::placeholder { color: #666; }
        .text-palette { display: flex; flex-wrap: wrap; gap: 8px; }
        .text-swatch { width: 28px; height: 28px; padding: 0; border: 1px solid #aaa; border-radius: 6px; }
        .text-swatch[aria-pressed="true"] { outline: 2px solid #347caf; outline-offset: 2px; }
        .custom-text-color { display: flex; align-items: center; gap: 8px; margin: 10px 0; font-size: 13px; }
        .text-card button[aria-pressed="true"]:not(.text-swatch) { border-color: #347caf; background: #bfd3e3; }
        textarea {
          resize: vertical;
        }

        .text-card,
        .photo-row {
          border: 1px solid #e5ded5;
          border-radius: 10px;
          padding: 12px;
          margin-bottom: 12px;
        }

        .photo-row {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 12px;
        }

        .saved-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .saved-card { display: flex; flex-direction: column; gap: 8px; align-items: center; overflow-wrap: anywhere; min-width: 0; }
        .saved-card img, .saved-placeholder { width: 100%; aspect-ratio: 1; object-fit: contain; background: #f7f3ee; border-radius: 6px; }
        .saved-placeholder { display: grid; place-items: center; }
        .photo-row img {
          width: 42px;
          height: 42px;
          object-fit: cover;
          border-radius: 5px;
        }

        .selected-card {
          border-color: #829caf;
          background: #f5f9fc;
        }

        .card-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 10px;
        }

        .button-row,
        .colors {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        button {
          border: 1px solid #d7d0c8;
          border-radius: 8px;
          padding: 9px 12px;
          background: white;
          color: #393531;
          cursor: pointer;
          font-size: 13px;
        }

        .selected,
        .primary {
          background: #bfd3e3;
          border-color: #8ca8bb;
        }

        .primary {
          width: 100%;
          font-weight: 600;
        }

        .danger {
          color: #a13e3e;
          border-color: #e6cccc;
        }

        .layer-row {
          display: block;
          width: 100%;
          text-align: left;
          margin-bottom: 8px;
          overflow-wrap: anywhere;
        }

        .layer-note {
          font-size: 13px;
          color: #777;
          margin-bottom: 12px;
        }

        .swatch {
          width: 30px;
          height: 30px;
          padding: 0;
          border-radius: 50%;
          outline-offset: 2px;
        }

        input[type="color"] {
          width: 34px;
          height: 34px;
          padding: 0;
          cursor: pointer;
        }

        .download {
          background: #bfd3e3;
          border-color: #8ca8bb;
          width: 100%;
          margin-top: 16px;
          padding: 13px;
          font-weight: 600;
        }

        .novea-shirt-art-preview {
          border:1px solid #eadbd0;border-radius:12px;padding:12px;
          background:#fffdfb;margin-bottom:22px;
        }
        .approval-panel { border: 1px solid #d7d0c8; border-radius: 12px; padding: 16px; margin-top: 18px; background: #F4F2F0; }
        .approval-label { display: flex; align-items: flex-start; gap: 10px; line-height: 1.5; }
        .approval-label input { flex: 0 0 auto; margin-top: 4px; width: 18px; height: 18px; }
        .checkout {
          background: #dce5d5;
          width: 100%;
          margin-top: 16px;
          font-weight: 600;
        }

        button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .note {
          text-align: center;
          font-size: 13px;
          color: #777;
          margin-top: 16px;
        }

        .success {
          text-align: center;
          color: #42664a;
          font-size: 14px;
          margin-top: 12px;
        }

        .error {
          color: #b42318;
          font-size: 14px;
        }

        @media (max-width: 760px) {
          .workspace {
            grid-template-columns: 1fr;
          }

          .preview-section {
            position: static;
          }

          .keepsake-page {
            padding: 20px 14px 40px;
          }

          h1 {
            font-size: 26px;
          }

          .preview-section,
          .controls {
            padding: 18px;
          }

          .handle {
            width: 18px;
            height: 18px;
          }
        }
      `}</style>
      {pickingPage&&<div className="novea-page-picker" role="dialog" aria-modal="true" aria-label="Choose a picture to color" onClick={()=>setPickingPage(false)}>
        <div onClick={e=>e.stopPropagation()}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10}}>
            <h2 style={{margin:0,fontFamily:"Georgia, serif",color:"#652c46"}}>Pick a picture to color</h2>
            <button type="button" onClick={()=>setPickingPage(false)} aria-label="Close" style={{border:"none",background:"none",fontSize:26,cursor:"pointer",color:"#652c46"}}>×</button>
          </div>
          <ul>{COLORING_DESIGNS.map(d=><li key={d.id}><button type="button" onClick={()=>{setPickingPage(false);setColoring({lineArt:d.image,title:d.name});}}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.image} alt="" loading="lazy"/>{d.name}</button></li>)}</ul>
        </div>
      </div>}
      {coloring&&<ColorPicture lineArt={coloring.lineArt} startLayer={coloring.start} title={coloring.title} startWhite={coloring.white}
        darkProduct={(()=>{const hex=fabricColor(product.option);
          const rgb=hex&&/^#[0-9a-f]{6}$/i.test(hex)?[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)):colorNameRgb(product.option.split(" / ").pop()||"");
          return !!rgb&&(0.299*rgb[0]+0.587*rgb[1]+0.114*rgb[2])<110;})()}
        doneLabel={coloring.objId!==undefined?"Done":"Add to my design"}
        onDone={finishColoring} onClose={()=>setColoring(null)}/>}
    </main>
  );
}
