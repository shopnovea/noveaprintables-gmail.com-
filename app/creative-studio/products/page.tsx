"use client";
import UsaBadge from "../../UsaBadge";
import { noAop } from "../../../lib/customer-facing-text";
import { createContext, useContext, useEffect, useMemo, useState ,useRef} from "react";
import { photoKey } from "../../../lib/photo-key";
import { supabase } from "../../../lib/supabase";
import Link from "next/link";
import { usePulledMockups, pulledNewestAt, usePulledDesigns, designForMockup, startWithDesign, PulledSearchContext, PulledOffContext, pulledMatch, pulledNames, pulledSearchPhoto, simplerSearch } from "./PulledShowcase";
import OwnDesignTiles from "./OwnDesignTiles";
import {NOV_PUBLIC_288_STYLES} from "../../../lib/nov-public-288-styles";
import {isHiddenProduct,isHiddenTitle} from "../../../lib/hidden-products";
import {NOV_FIVE_DOLLAR_PRICE_QUOTES} from "../../../lib/nov-archived-288-prices";
import {NOV_PUBLIC_PRICE_BENCHMARKS} from "../../../lib/nov-public-price-benchmarks";
import {NOV_OWNER_AUDIT_STYLE_QUOTES,NOV_OWNER_AUDIT_UNMATCHED} from "../../../lib/nov-owner-audit-price-summaries";
import { supplierPhotoForOption } from "./supplierPhoto";
import SupplierPhotoDisplay from "./SupplierPhotoDisplay";
import { photoForSelectedProduct } from "./photoForSelectedProduct";
import SplitOptionPicker,{splitOptionColumns,singleColumnKind} from "./SplitOptionPicker";
import {categoryName} from "../../../lib/category-names";
import {typeRank} from "../../../lib/product-types";
import {LEGACY_BLUEPRINT_BY_TITLE} from "../../../lib/legacy-blueprints";
import PhotoArrows from "./PhotoArrows";
import PrintifyShirtPreview from "./PrintifyShirtPreview";
import {usePrintifyGallery} from "./usePrintifyGallery";
import PuzzlePrintLayout from "./PuzzlePrintLayout";
import { SPECIALTY_CATALOG } from "../../../lib/specialty-catalog";
import { VISIBLE_SELECTED_NEW_ARRIVALS } from "../../../lib/selected-new-arrivals";
import {SIMPLE_PROFIT_MAKERS} from "../../../lib/simple-profit-makers";
import { PRODUCT_EXPANSION_PREVIEWS } from "../../../lib/product-expansion-previews";
import { EXTRA_OWNER_PREVIEWS } from "../../../lib/extra-owner-product-previews";
import { EXPANSION_SELLABLE_OPTIONS } from "../../../lib/expansion-sellable-options";
import { NEXT_SCREEN_11_CANDIDATES,NEXT_SCREEN_11_BASE_CANDIDATES } from "../../../lib/next-screen-11-candidates";
import { FINAL_SIX_OPTIONS } from "../../../lib/final-six-options";
import { PHONE_CASE_OPTIONS } from "../../../lib/phone-case-options";
import {BABY_KIDS_SALE_OPTIONS} from "../../../lib/baby-kids-sale-options";
import {NEW_EIGHT_CANDIDATES} from "../../../lib/new-eight-candidates";
import {parseBabyKidsSizeColor,compareBabyKidsSizes} from "../../../lib/baby-kids-option-label";
import {SPECIALTY_SALE_OPTIONS} from "../../../lib/specialty-sale-data";
import {shopperInfo,includedProduct} from "../../../lib/novea-product-info";
import {customerProductName} from "../../../lib/customer-product-name";
import {displayPrices} from "../../../lib/catalog-display-prices";
import RealOrnamentPhoto,{hasRealOrnamentPhoto,realOrnamentPicture} from "./RealOrnamentPhoto";


type Product={category:string;title:string;images:string[];description:string;options:string[];specialty?:boolean;blueprintId?:number;pendingReview?:boolean;brand?:string;browseOnly?:boolean;ownerQuotedPriceCents?:number;ownerQuotedOptions?:number};
/** Browse-only estimates, NEVER exact SKU checkout or sale authorization. */
type BrowsingPrice={cents:number;kind:"owner"|"private"|"public";options:number};
const browseQuoteByBlueprint=new Map<number,BrowsingPrice>();
for(const q of NOV_FIVE_DOLLAR_PRICE_QUOTES){
  browseQuoteByBlueprint.set(q.blueprintId,{cents:q.retailCents,kind:"private",options:q.quotedSkuCount});
}
for(const quote of NOV_PUBLIC_PRICE_BENCHMARKS){
  if(browseQuoteByBlueprint.has(quote.blueprintId))continue;
  const cost=quote.startingProductionCents,shipping=quote.startingUSShippingCents;
  for(let dollars=1;dollars<=500;dollars++){
    const retail=dollars*100-1,fee=Math.ceil(retail*.029)+30;
    if(retail-cost-shipping-fee-100>=500){
      browseQuoteByBlueprint.set(quote.blueprintId,{cents:retail,kind:"public",options:0});
      break;
    }
  }
}
// Most recent owner-provided NOVÉA Management supplier-cost summaries override
// older quotes or public Printify starting-price estimates for browsing only.
// These are not approved Stripe/Printify variant prices.
for(const q of NOV_OWNER_AUDIT_STYLE_QUOTES){
  browseQuoteByBlueprint.set(q.blueprintId,{
    cents:q.retailCents,kind:"owner",options:q.quotedSkuCount
  });
}
function browsingPrice(product:Product):BrowsingPrice|undefined{
  if(!product.browseOnly)return undefined;
  if(Number.isSafeInteger(product.ownerQuotedPriceCents)&&
     (product.ownerQuotedPriceCents??0)>0)
    return {cents:product.ownerQuotedPriceCents!,kind:"owner",options:product.ownerQuotedOptions??1};
  return product.blueprintId?browseQuoteByBlueprint.get(product.blueprintId):undefined;
}

// Real supplier catalog styles. These are visible for discovery, but MUST NOT
// enter Stripe checkout without exact approved variant, shipping and fulfillment.
const specialtyProducts: Product[] = [...SPECIALTY_CATALOG];
// Newly owner-selected styles are visible for browsing only. No approved exact
// Printify variants, USA origin checks or retail prices exist for these yet.
const reviewProducts: Product[] = [
  // All three owner-selected, US-supplier-checked easy-to-design items. Price
  // and Printify exact shop cost are still on hold: previews ONLY.
  ...SIMPLE_PROFIT_MAKERS.map(item=>({
    category:item.category,title:item.title,images:[] as string[],
    description:item.description,
    options:[item.option,...("moreOptions" in item?item.moreOptions.map(v=>v.option):[])],
    blueprintId:item.blueprintId,pendingReview:true
  })),
  // Owner-only: discontinued embroidery hoodie and unverified youth polo
  // remain in supplier research, but shoppers must not see unsellable products.
  ...VISIBLE_SELECTED_NEW_ARRIVALS.filter(item=>item.blueprintId!==1688).map(item => ({
  category: item.category,
  title: item.title,
  images: item.sourceImage ? [item.sourceImage] : [],
  description: BABY_KIDS_SALE_OPTIONS.some(v=>v.title===item.title)
    ? "Choose the supplier-verified size/color. Shipping is included; final product availability is checked before checkout."
    : "Browse this custom style. Exact sizes, phone compatibility, U.S. print provider, shipping and price are being checked before it can be ordered.",
  options: [],
  blueprintId: item.blueprintId ?? undefined,
  brand: item.brand,
  pendingReview: true,
})),
  {
    category:"Baby & Kids",
    title:"Youth Midweight Printed Hoodie",
    images:["https://images.printify.com/api/catalog/6aa93822e005cc52190c2691?s=520"],
    description:"Full-color direct-to-garment (DTG) printing for personalized artwork. Exact U.S. supplier, sizes, shipping and retail prices are being verified before ordering.",
    options:[],
    blueprintId:7031,
    brand:"Independent Trading Company SS4001Y",
    pendingReview:true
  },
  ...PRODUCT_EXPANSION_PREVIEWS.map(item => ({
    category: item.category, title: item.title, images: item.images,
    description: item.description, options: [], blueprintId: item.blueprintId,
    brand: item.brand, pendingReview: true,
  })),
  ...EXTRA_OWNER_PREVIEWS.map(item => ({
    category:item.category,title:item.title,images:item.images,
    description:item.description,options:[],blueprintId:item.blueprintId,
    brand:item.brand,pendingReview:true,
  })),
];

const products: Product[] = [
  {
    "category": "Coasters",
    "title": "Soapstone Car Coaster",
    "images": [
      "https://images.printify.com/66c463ecd4c683fbcc07d272",
      "https://images.printify.com/66c463ea22beadc1750fba12",
      "https://images.printify.com/6620cb2fd03748c6cd0562e3",
      "https://images.printify.com/6617b13c890f0eb3ff0b0243",
      "https://images.printify.com/6617b16a37f64cfbe0072546",
      "https://images.printify.com/6617b279e3f369339f08abf8"
    ],
    "description": "Crafted from highly durable and absorbent soapstone, these car coasters blend custom looks and functionality in one neat package for every car. This must-have car accessory absorbs all moisture from your cold or hot en-route drinks and looks perfect in any car interior. Choose between 1pc, 2pcs, or 4pcs to match your commuting needs.",
    "options": [
      "2.6'' × 2.6\" / 1pc",
      "2.6'' × 2.6\" / 2pcs"
    ]
  },
  {
    "category": "Coasters",
    "title": "Ceramic Coaster",
    "images": [
      "https://images.printify.com/67b588ff55ca648c57075657",
      "https://images.printify.com/67b341bfb5d69468f90ab1c5",
      "https://images.printify.com/67b341b83b4deee9ed080364",
      "https://images.printify.com/67b341b9b5d69468f90ab1c3",
      "https://images.printify.com/67b341bcb5d69468f90ab1c4",
      "https://images.printify.com/67b341bd3b4deee9ed080365",
      "https://images.printify.com/67b588fc023369a339023c23"
    ],
    "description": "These ceramic coasters come with a non-slip, cork backing and are perfect for enjoying hot or cold drinks while protecting your table from spilling accidents. They are easy to wipe clean and come in two shapes; round and square.",
    "options": [
      "Round / One size",
      "Square / One size"
    ]
  },
  {
    "category": "Coasters",
    "title": "MDF Square Coaster",
    "images": [
      "https://images.printify.com/672a16c38f26deddaa090372",
      "https://images.printify.com/672a16c78f26deddaa090373"
    ],
    "description": "Crafted for durability and style, this coaster measures 9cm by 9cm with a thickness of 3.17mm, featuring a natural, raw back to prevent slipping. Perfect for safeguarding surfaces, it blends functionality with a touch of elegance.",
    "options": [
      "3.5\" × 3.5\" / Square"
    ]
  },
  {
    "category": "Coasters",
    "title": "Cork Back Coaster",
    "images": [
      "https://images.printify.com/66d5c1b8b827aa477403b425",
      "https://images.printify.com/66dad9e05d3fa722ab0bb894",
      "https://images.printify.com/67f8e546682eeb82a70d51a3",
      "https://images.printify.com/61fcde4e51095f1234446eff",
      "https://images.printify.com/609278785beb0e1edb0062bd"
    ],
    "description": "This personalized photo coaster helps you market yourself the right way or uplift any table with a custom touch. Each round and square coaster is made with a high-gloss, polyester-coated hardboard top, and features a genuine cork bottom to prevent sliding.",
    "options": [
      "Square / 3.75\" × 3.75\" / Cork",
      "Round / 4\" x 4\" / Cork"
    ]
  },
  {
    "category": "Coasters",
    "title": "Corkwood Coaster Set",
    "images": [
      "https://images.printify.com/66d5c89cb049b2ee3c0d24d2",
      "https://images.printify.com/66d5c89e09831031450f1aa2",
      "https://images.printify.com/661916db3bd11ac1c90da325",
      "https://images.printify.com/661916da16979a64800d7692",
      "https://images.printify.com/67ee9286dd63899b8a032912",
      "https://images.printify.com/65af9d54db2ceaa7d00c37e2",
      "https://images.printify.com/69d4dc61f73ca4060901e330"
    ],
    "description": "For dazzling customers; upgrading any home’s décor, or promoting a business – this personalized coaster set makes it all happen. With each order you get 4x coasters that come in 1x size, are made with a high-gloss top and feature a cork back to prevent sliding.",
    "options": [
      "Cork / 3.75\" × 3.75\" / Square"
    ]
  },
  {
    "category": "Coasters",
    "title": "Hardboard Coasters with Cork Bottom (Set of 4)",
    "images": [
      "https://images.printify.com/6926ee8af42877a909081142",
      "https://images.printify.com/69b2b063db57e334b509c6f3",
      "https://images.printify.com/69b2b784b7313257e80f7672"
    ],
    "description": "These glossy photo coasters protect surfaces from hot or cold drinks. Each coaster has a cork back to prevent condensation, excessive heat, or scuffs. Customize them with photos, logos, or artwork. They're great for gallery shows, art competitions, parties, weddings, or retirement celebrations. Available in sets of 4.",
    "options": [
      "4\" × 4\""
    ]
  },
  {
    "category": "Keychains",
    "title": "Acrylic Keychain",
    "images": [
      "https://images.printify.com/6ae0868d8e650da769077882",
      "https://images.printify.com/6ae0868e84966619630a9f13",
      "https://images.printify.com/6ae0868ec9f01f1ea10e1912"
    ],
    "description": "Add a personal touch to your everyday essentials with a custom acrylic keychain, available in three authentic shapes. Made from lightweight, durable acrylic with vibrant colors and a smooth finish, they’re perfect for showcasing your design, logo, or photo. Ideal for daily use, gifting, events, or brand promotion.",
    "options": [
      "Circle / One size",
      "Square / One size",
      "Heart / One size"
    ]
  },
  {
    "category": "Keychains",
    "title": "Heart Keychain",
    "images": [
      "https://images.printify.com/68efaade90f2eee2850c1ce2",
      "https://images.printify.com/69367cdb45c1a376880ab972",
      "https://images.printify.com/68e7787b4312c4220f0de092",
      "https://images.printify.com/68e77879bfece3c1fa005b12",
      "https://images.printify.com/68efaae0b24abbe81d0211e2",
      "https://images.printify.com/68efaae34bd8405b350fe552"
    ],
    "description": "Meet the daily companion that’s as durable as it is personal. Forged in high-quality stainless steel, this keychain isn't just accessory-level; it's heirloom-level in its strength and detail. It keeps your essential keys tidy and easy to manage, while its slim, lightweight profile ensures it never weighs you down. The best part? Make it truly your own. Add a personal engraving—a date, a name, a word—to turn an everyday essential into a cherished, unforgettable piece.",
    "options": [
      "One size / Stainless Steel"
    ]
  },
  {
    "category": "Keychains",
    "title": "Keyring Tag",
    "images": [
      "https://images.printify.com/66d7055b7b85a683d0046032",
      "https://images.printify.com/66d70559633c1a848009d662",
      "https://images.printify.com/6108f3c7b445fd29251a8b46"
    ],
    "description": "Tell any keyset apart thanks to these custom keyrings. Made with high-quality hardware fittings, a TPU cover, and a robust acrylic plate, they’re as durable as they are stylish. Attach this custom key ring to any keyset like a charm or onto a bag as a custom tag to help your items stand out in the crowd.",
    "options": [
      "One size / Grey"
    ]
  },
  {
    "category": "Keychains",
    "title": "Rectangle Photo Keyring",
    "images": [
      "https://images.printify.com/66cd86f54181707e4b07b7e2",
      "https://images.printify.com/66cd86f45b9a37814609dc07",
      "https://images.printify.com/617be5e75d9ae75c4510611e",
      "https://images.printify.com/672e0ccfcda55f375404f722"
    ],
    "description": "Set any keyset apart with a personalized keyring. Featuring a strong swivel joint and a dog-tag style frame, this personalized photo keyring has a rectangular shape and can accommodate all your custom prints and ideas.",
    "options": [
      "One size / Glossy / Silver"
    ]
  },
  {
    "category": "Keychains",
    "title": "Round Stainless Steel Keychain",
    "images": [
      "https://images.printify.com/6926e868af34346b3c042bf2",
      "https://images.printify.com/6926ed3e8d2b8adf620e08a2",
      "https://images.printify.com/6926e898b0b91eb98d045953",
      "https://images.printify.com/6926e6b0b0b91eb98d045952"
    ],
    "description": "This durable, high-quality stainless steel keychain is built for long-term use. Its precision craftsmanship features smooth edges and fine detailing. Keep your keys neat and secure, or use it to carry other small items like phone straps or tools. It's compact and lightweight, making it easy to carry in a pocket, wallet, or attached to a bag.",
    "options": [
      "Silver / One size"
    ]
  },
  {
    "category": "Keychains",
    "title": "Square Keychain",
    "images": [
      "https://images.printify.com/68fa211abc0935fe31065ca2",
      "https://images.printify.com/692ff61839103e923d02e942",
      "https://images.printify.com/68fa211c48d9495a9c02c472"
    ],
    "description": "The keychain blanks are made of high-quality, durable acrylic. They are resistant to breaking or deformation, durable for long-term use, and have a good viewing angle. Product Features: These transparent acrylic keychains are perfect for personalized keychains and tags. You can design your favorite pictures, create your favorite song keychains, or other fun keychains. They are perfect for your DIY projects and artwork, and can be a thoughtful gift for friends or family. Special Note: The size data may vary by 0.5cm due to different measurement methods.",
    "options": [
      "One size / Transparent"
    ]
  },
  {
    "category": "Magnets",
    "title": "Magnets",
    "images": [
      "https://images.printify.com/66cc5ea5bb8995f16f04c7a2",
      "https://images.printify.com/66cc5ea88133e5176a0fe973",
      "https://images.printify.com/6733600ec301d024c70962c4"
    ],
    "description": "Want to get your message across? Great ideas deserve to be spread, and what easier way than using custom magnets anywhere where there is a metallic surface? These strong, fast holding magnets boldly broadcast your message for all to see, get yours today!",
    "options": [
      "3\" × 3\"",
      "4\" × 4\"",
      "6\" × 6\""
    ]
  },
  // Owner 12/25: the older $14.99 Personalized Mouse Pad card is hidden; the newer
  // "Mouse Pad (Rectangle)" card sells the same pad. Its own page still opens saved designs.
  {
    "category": "Ornaments",
    "title": "Acrylic Ornament with Ribbon",
    "images": [
      "https://images.printify.com/66deb9cb32eb28611d0d7b02",
      "https://images.printify.com/66cdaed6ec8306a71c081153",
      "https://images.printify.com/64e5d57e8a05d934000d88e7",
      "https://images.printify.com/64e5d5038a05d934000d88e4"
    ],
    "description": "Help your customers touch up their homes with gorgeous personalized holiday ornaments. Each ornament comes with its own festive ribbon for easy placement and is made with acrylic material for beautiful decorations that last.",
    "options": [
      "Round / One size"
    ]
  },
  {
    "category": "Ornaments",
    "title": "Aluminum Ornaments, 1pc",
    "images": [
      "https://images.printify.com/66e02343830151c5d5019f75",
      "https://images.printify.com/66e02350b38ece1e960eada2",
      "https://images.printify.com/672dfccb143bb6332d0266d3",
      "https://images.printify.com/672dfcca143bb6332d0266d2"
    ],
    "description": "Bring the magic this Holiday season by becoming an ornament maker in your own right. This customizable ornament comes with a cute red ribbon for hanging and is available in two different shapes. The print goes on the front side in vivid detail, while the brushed aluminum back adds a touch of elegance.",
    "options": [
      "Rectangle / One Size",
      "Square / One Size"
    ]
  },
  {
    "category": "Ornaments",
    "title": "Ceramic Ornament, 1-Pack",
    "images": [
      "https://images.printify.com/66d6e0d0333cb662f000fa9c",
      "https://images.printify.com/66d6e0c6333cb662f000fa9b",
      "https://images.printify.com/630f6f1fa64d41e1ca0d242e",
      "https://images.printify.com/5f83f322bfe2fb21e47bc383"
    ],
    "description": "Design your own Christmas decorations to make your tree hip, traditional, or funky to suit your unique style. This custom-made Christmas ornament can be the perfect heirloom to use year after year, generation after generation. The ceramic ornament is available in circle and oval shapes. Please note: For better printing results, please avoid intricate designs. Due to the small scale of the ornament, small texts and high-detail designs may turn out blurry.",
    "options": [
      "Circle / One Size",
      "Oval / One Size"
    ]
  },
  {
    "category": "Ornaments",
    "title": "Ceramic Ornament, 4 Shapes",
    "images": [
      "https://images.printify.com/66dadb61a9991ba7c400ab41",
      "https://images.printify.com/66d5d140d3333ecfb30f1a96",
      "https://images.printify.com/65575ff0c7b047a5330ddc26",
      "https://images.printify.com/66dadc2eea9614ca90052642",
      "https://images.printify.com/6a62f6f01aca7870dc0b7931",
      "https://images.printify.com/6a62f6f191599227920354f0"
    ],
    "description": "Design your own set of Christmas decorations to make your tree hip, traditional, or funky to suit your unique style. These custom-made Christmas ornaments can be the perfect heirloom to use year after year, generation after generation. The ceramic ornaments are available in heart, star, snowflake, and round shapes for you to choose from.",
    "options": [
      "Star / One Size",
      "Circle / One Size",
      "Heart / One Size",
      "Snowflake / One Size"
    ]
  },
  {
    "category": "Ornaments",
    "title": "Ceramic Ornaments, 1-Side Print",
    "images": [
      "https://images.printify.com/68ecd2ffac9e7e060f0c9ea3",
      "https://images.printify.com/68ecd303cffa426d89035263",
      "https://images.printify.com/68ecd300861aa25e4e087942",
      "https://images.printify.com/68ecd302d430dd8d1802fd73"
    ],
    "description": "The ornament features your personalized artwork, photos or logos vibrantly printed on one side. Complete with gold hanging cord, this lightweight ceramic ornament will not weigh down branches. Get ready for this holiday season!",
    "options": [
      "Circle / One size",
      "Heart / One size",
      "Oval / One size",
      "Star / One size"
    ]
  },
  {
    "category": "Ornaments",
    "title": "Glass Ornaments",
    "images": [
      "https://images.printify.com/66ded1506388eb8fd40b7f7a",
      "https://images.printify.com/66cc772a35bd3d9337018aaa",
      "https://images.printify.com/65015ba5e84e6c9bf00568f3",
      "https://images.printify.com/69e78dea0bdd7cd489015220",
      "https://images.printify.com/69e77beaff83c1a11b0bca20",
      "https://images.printify.com/69e9a43a69dedfcdcc00c610"
    ],
    "description": "Create stunning decorations with your art on these blank glass ornaments. Available in 1, 5, 10, 25, and 50-piece bundles, you can satisfy all decorating needs for your customers. All ornaments are 100% glass, one size (3.5\"/ 88.9mm), and come with beveled edges and a gold ribbon for that extra flair. Your art is transformed into a high-quality print that is visible from one side. Please note: The design may appear slightly transparent and grainy on the final product. Darker and more saturated colors are recommended for best results. NB! 1pcs ornaments arrive in an elegant gift box, ready to give. Bundles of 5, 10, 25 and 50 ship without gift boxes.",
    "options": [
      "5 pcs / Round / One Size",
      "10 pcs / Round / One Size",
      "50 pcs / Round / One Size",
      "25 pcs / Round / One Size",
      "1 pc / Round / One Size"
    ]
  },
  {
    "category": "Ornaments",
    "title": "Wooden Ornaments",
    "images": [
      "https://images.printify.com/66d70a43650830a5b305c266",
      "https://images.printify.com/66d70a41a49032925e059532",
      "https://images.printify.com/67ee2d713577acad400e5f82",
      "https://images.printify.com/64c26de87b5f101ff502c593",
      "https://images.printify.com/64c26de878193096df013aa3",
      "https://images.printify.com/64c26de97b5f101ff502c597"
    ],
    "description": "Our wooden accessories are printed using UV printing. Created to add a personal decorating touch to any space around the house, these personalized wooden ornaments are packed with rustic charm. Each ornament features a handy magnetic back for effortless placement on metal surfaces, and a stylish red ribbon for effortless hanging. Available in 6 whimsical shapes. Each piece will have unique grain, color, and texture variations. Small imperfections and subtle color differences between items or batches are normal.",
    "options": [
      "Christmas Stocking / One Size",
      "Heart / One Size",
      "Oval / One Size",
      "Tree / One Size",
      "Bell / One Size",
      "Star / One Size"
    ]
  },
  {
    "category": "Puzzles",
    "title": "Puzzle (110, 252, 520, 1014-piece)",
    "images": [
      "https://images.printify.com/66d577f15dc25f4b0f00e7a5",
      "https://images.printify.com/66da9e409ab5655ddc00d292",
      "https://images.printify.com/65cde999dc868d988e012b53",
      "https://images.printify.com/62cc0ea407464832b5095260",
      "https://images.printify.com/62cd8c624ae6e1e32b097b0b"
    ],
    "description": "Add your custom artwork on this puzzle and help spend quality time with friends and family over a game everyone will love. Each puzzle comes in a glossy finish and is available in both vertical and horizontal orientations to best fit your photos and art. Your ideas are printed and laminated on sturdy chipboard backing while each pack includes a reference print to easily put the puzzle together.",
    "options": [
      "1014 pcs (Vertical)",
      "110 pcs (Horizontal)",
      "252 pcs (Horizontal)",
      "520 pcs (Horizontal)",
      "1014 pcs (Horizontal)",
      "110 pcs (Vertical)",
      "252 pcs (Vertical)",
      "520 pcs (Vertical)"
    ]
  },
  {
    "category": "Stickers",
    "title": "Kiss-Cut Stickers",
    "images": [
      "https://images.printify.com/66c5e3b718c4f0cee80b1e52",
      "https://images.printify.com/66c5e3bb6b5dc7c71c0c9673",
      "https://images.printify.com/66f68efbe9789ec38a01a032",
      "https://images.printify.com/66f69208012603f7b904bc52",
      "https://images.printify.com/66f6920c31a73866a505ae12",
      "https://images.printify.com/6a62f6034de28f77e7044270",
      "https://images.printify.com/6a62f6056847b320fc00d240"
    ],
    "description": "A kiss-cut provides you with the ultimate flexibility for implementing your vision—this method cuts the sticker into any shape you desire, while leaving the back intact so that it can be smoothly peeled off the page.",
    "options": [
      "2\" × 2\" / Transparent",
      "2\" × 2\" / White",
      "3\" × 3\" / Transparent",
      "3\" × 3\" / White",
      "4\" × 4\" / Transparent",
      "4\" × 4\" / White",
      "6\" × 6\" / Transparent",
      "6\" × 6\" / White"
    ]
  },
  {
    "category": "Tote Bags",
    "title": "Cotton Canvas Tote",
    "images": [
      "https://images.printify.com/698640a6ff603960c60fec36",
      "https://images.printify.com/698640a517a887174a08df4b",
      "https://images.printify.com/698640a662956c6a150c6638",
      "https://images.printify.com/698640a7fc8365d1f301e9ef",
      "https://images.printify.com/698640a71698dfaba30ea3b8",
      "https://images.printify.com/698640a784badc3c1b0c212a"
    ],
    "description": "Discover the perfect blend of style and functionality with our 12-ounce, 100% cotton canvas tote bag. Designed for everyday use, this durable bag features self-fabric handles that provide comfort and ease when carrying. The gusseted bottom offers additional depth, making it ideal for holding all your essentials. With dimensions of 13\" in height, 16\" in width, and 3.5\" in depth, this spacious tote provides approximately 592 cubic inches of storage. Please note, this bag is not intended for use by children 12 and under.",
    "options": [
      "One size / Deep Black",
      "One size / Deep Red",
      "One size / Natural",
      "One size / River Blue Navy",
      "One size / Storm Grey",
      "One size / True Royal"
    ]
  },
  {
    "category": "Tote Bags",
    "title": "Cotton Canvas Tote Bag",
    "images": [
      "https://images.printify.com/66cdad7e4535d849640e155b",
      "https://images.printify.com/66cdad824535d849640e155c",
      "https://images.printify.com/663b2529dc26b48b5d077624",
      "https://images.printify.com/69ba6a82bfaa19fb780bdd70",
      "https://images.printify.com/65537d8e3821454fb80f0872",
      "https://images.printify.com/645de2e7e2efca913e0a6ff7",
      "https://images.printify.com/645de2e49817fa8ad60808ad",
      "https://images.printify.com/659e7db31a94e066510fd3d5"
    ],
    "description": "This 100% cotton bag comes in one size – 15\" x 16\"– perfect for everyday wear. While the canvas material will show off your designs in great colors, it's durable and will last for years. The bag features 20\" handles (made from the same canvas), making it easy to carry even with a week's worth of shopping.",
    "options": [
      "Natural / 15\" x 16\""
    ]
  },
  {
    "category": "Tote Bags",
    "title": "Large Cotton Canvas Tote",
    "images": [
      "https://images.printify.com/69862be1002ca019c8066768",
      "https://images.printify.com/69862be10c165b32a205c49c"
    ],
    "description": "Embrace style and convenience with these durable totes, perfect for the beach, shopping, or your next big event. With open tops, contrast handles, and bottoms, these bags offer a classic and fashionable look that never goes out of style. Crafted from a robust 15.5-ounce, 100% cotton canvas body, and equipped with an 11-ounce, 100% cotton canvas handle trim and bottom, these totes promise reliability and endurance. The sturdy, reinforced webbing handles ensure comfortable carrying, while the exterior front pocket provides easy access for decoration or quick grabs. Inside, you'll find a hanging pocket secured with a hook and loop closure, perfect for safeguarding your valuables. Measuring 16.5 inches high by 14 inches wide by 7.5 inches deep, with approximately 1,732 cubic inches of space, these totes are the ideal size for everyday use. Please note, these bags are not intended for children 12 and under and include a California Prop 65 and social responsibility hangtag, ensuring peace of mind as you carry your essentials in style.",
    "options": [
      "One size / Natural/ Black",
      "One size / Natural/ Navy"
    ]
  },
  {
    "category": "Tote Bags",
    "title": "Medium Cotton Canvas Tote",
    "images": [
      "https://images.printify.com/69862be1bf7a31e174019f17",
      "https://images.printify.com/69862be17651bb406401b274",
      "https://images.printify.com/69862be18dbbfe7b4105aef7",
      "https://images.printify.com/69862be168f451350d0ccecc"
    ],
    "description": "Introducing the ultimate tote for your adventures, whether you're heading to the beach, hitting the shops, or attending events. These durable totes feature open tops, contrast handles, and bottoms, offering a timeless and stylish look that never goes out of style. Crafted with care, the body is made from robust 15.5-ounce 100% cotton canvas, while the handle trim and bottom use a lighter 11-ounce canvas for added durability. Sturdy, reinforced webbing handles ensure you can carry all your essentials with ease. The exterior front pocket provides a convenient spot for decoration or branding, making it perfect for personalization. Inside, you'll find a hanging pocket with a hook and loop closure to keep your valuables safe and secure. Measuring 13.25 inches high, 12 inches wide, and 6.25 inches deep, this tote offers approximately 994 cubic inches of storage space, making it both roomy and versatile. Please note, these bags are not suitable for children under 12 years old. Each tote comes with a California Prop 65 and social responsibility hangtag, ensuring you're making an informed and responsible choice. Elevate your everyday style with this classic and practical tote.",
    "options": [
      "One size / Natural/ Black",
      "One size / Natural/ Navy",
      "One size / Natural/ True Royal"
    ]
  },
  {
    "category": "Magnets",
    "title": "Porcelain Square Magnet",
    "images": [
      "https://images.printify.com/66d6d06d307016b0c2000e22",
      "https://images.printify.com/66d6d06c8a40495090017434",
      "https://images.printify.com/6138a1f9fb64cb6c2470dee0",
      "https://images.printify.com/6735d0a3f4f1afed370511b2"
    ],
    "description": "This personalized refrigerator magnet was created to brush up any home with a sweet personal touch. Whether it's decorating your kitchen or any wall around the house, this 2\" square magnet can take on any photo or design and depict it with beautifully vivid colors.  .:Coating produces great color reproduction   .:2\" square porcelain with a magnet mounted to the backside   .:Glossy finish ",
    "options": [
      "White / 2\" x 2\" / Square"
    ]
  },
  {
    "category": "Magnets",
    "title": "Die-Cut Magnet",
    "images": [
      "https://images.printify.com/66ed2bc2739b5de7cb0042d2",
      "https://images.printify.com/66cdd63716e70c5328029e73",
      "https://images.printify.com/67335c26359fa8c8900cc303",
      "https://images.printify.com/67335c27102f380ca608d5c2"
    ],
    "description": "These custom die-cut magnets bring that bit of extra personality to any space they’re placed on. Made with the die-cut technique, these magnets are flexible and highly durable. Choose between 5 different sizes of custom die-cut magnets and get the best fit for your decorating needs. Please note that the cut line on a printed product can look slightly different than in our mockups.   .:Custom die-cut magnets made with vinyl   .:Flexible and durable material   .:The custom die-cut magnets are suitable for outdoor use   .:Black backing   .:Five sizes to choose from   .:Please note: One design file per magnet ",
    "options": [
      "2\" x 2\" / Die-Cut / 1 pc",
      "3\" x 3\" / Die-Cut / 1 pc",
      "4\" x 4\" / Die-Cut / 1 pc",
      "5\" x 5\" / Die-Cut / 1 pc",
      "6\" x 6\" / Die-Cut / 1 pc"
    ]
  },
  {
    "category": "Magnets",
    "title": "Custom Shape Magnet",
    "images": [
      "https://images.printify.com/69392b786d9134192d0f9772",
      "https://images.printify.com/69392b7fb6b868a770006aa2",
      "https://images.printify.com/693930e2ec4afcfa2f05c632",
      "https://images.printify.com/69392b7dabf08f5ebc0edd52"
    ],
    "description": " These custom die-cut magnets bring that bit of extra personality to any space they’re placed on. Made with the die-cut technique, these magnets are flexible and highly durable. Please note that the cut line on a printed product can look slightly different than in our mockups.   .:Custom die-cut magnets made with vinyl   .:Flexible and durable material   .:The custom die-cut magnets are suitable for outdoor use   .:Black backing   .:White border ",
    "options": [
      "2\" × 3.5\" / 1 pc",
      "2.7\" × 6\" / 1 pc",
      "3\" × 4\" / 1 pc",
      "4\" × 6\" / 1 pc",
      "5.5\" × 3.5\" / 1 pc",
      "4\" × 8\" / 1 pc"
    ]
  },
  {
    "category": "T-Shirts",
    "title": "Classic Crew Neck",
    "images": [
      "https://images.printify.com/66d81786ae1f0775ec0aef82",
      "https://images.printify.com/688c5938e95f9e0cdf09c1b2",
      "https://images.printify.com/68f726b037c7b1aa670b6042",
      "https://images.printify.com/68fb541f75b5c5b373082372",
      "https://images.printify.com/66d817a1ae1f0775ec0aef83",
      "https://images.printify.com/66d8179e24a2566c980b1bd5",
      "https://images.printify.com/66d8178f24a2566c980b1bd3",
      "https://images.printify.com/688c59a21f3c8f2774055c62",
      "https://images.printify.com/66d817ad0372654ad000a943",
      "https://images.printify.com/66d817a5ae1f0775ec0aef84",
      "https://images.printify.com/66d817a9a3c95cfed203d253",
      "https://images.printify.com/66d8179324a2566c980b1bd4",
      "https://images.printify.com/66d817960372654ad000a942",
      "https://images.printify.com/66d8179a5badd9cfe202cd82",
      "https://images.printify.com/69048c0ac6dc52f5ab0124b2",
      "https://images.printify.com/69ca776b85eab073340b5df0",
      "https://images.printify.com/69ca7763f6e7372f090a0530",
      "https://images.printify.com/6a1844f3882d985ff90cd7f0",
      "https://images.printify.com/6a63127a932f9ba21e02f110",
      "https://images.printify.com/6ab609eca5e8f791a30f2140"
    ],
    "description": "Gildan 5000.  The Gildan 5000 heavy cotton tee is a dependable classic made for everyday wear and custom printing. Its 100% cotton fabric is tightly knit to give designs sharper detail and long-lasting color. The seamless body eliminates side seams for a smoother fit, while reinforced shoulders keep the shirt in shape through repeated washes. Durable, comfortable, and print-friendly, the Gildan 5000 is a trusted staple for personalized apparel.   Disclaimer : - Due to the fabric properties, the White color variant may appear off-white rather than bright white. - Sleeve prints and neck labels are produced using DTF (Direct-to-Film) printing technology. This applies only to products fulfilled by the print providers OPT OnDemand and Shirt Monkey among the providers offering this item.  .:The Gildan 5000 is made with medium fabric (5.3 oz/yd² / 180 g/m²) consisting of 100% cotton, offering year-round comfort with lasting durability.   .:The classic fit of this shirt ensures a comfy, relaxed wear while the crew neckline adds that neat, timeless look that can blend into any occasion, casual or semi-formal.   .:The tear-away label means a scratch-free experience with no irritation or discomfort whatsoever.   .:Made using 100% US cotton. Gildan is also a proud member of the US Cotton Trust Protocol ensuring ethical and sustainable means of production. ",
    "options": [
      "L / Carolina Blue",
      "M / Carolina Blue",
      "S / Carolina Blue",
      "XL / Carolina Blue",
      "2XL / Carolina Blue",
      "3XL / Carolina Blue",
      "L / Charcoal",
      "M / Charcoal",
      "S / Charcoal",
      "XL / Charcoal",
      "2XL / Charcoal",
      "3XL / Charcoal",
      "L / Coral Silk",
      "M / Coral Silk",
      "S / Coral Silk",
      "XL / Coral Silk",
      "2XL / Coral Silk",
      "3XL / Coral Silk",
      "L / Dark Chocolate",
      "M / Dark Chocolate",
      "S / Dark Chocolate",
      "XL / Dark Chocolate",
      "2XL / Dark Chocolate",
      "3XL / Dark Chocolate",
      "L / Dark Heather",
      "M / Dark Heather",
      "S / Dark Heather",
      "XL / Dark Heather",
      "2XL / Dark Heather",
      "3XL / Dark Heather",
      "L / Heliconia",
      "M / Heliconia",
      "S / Heliconia",
      "XL / Heliconia",
      "2XL / Heliconia",
      "3XL / Heliconia",
      "L / Irish Green",
      "M / Irish Green",
      "S / Irish Green",
      "XL / Irish Green",
      "2XL / Irish Green",
      "3XL / Irish Green",
      "L / Light Blue",
      "M / Light Blue",
      "S / Light Blue",
      "XL / Light Blue",
      "2XL / Light Blue",
      "3XL / Light Blue",
      "L / Light Pink",
      "M / Light Pink",
      "S / Light Pink",
      "XL / Light Pink",
      "2XL / Light Pink",
      "3XL / Light Pink",
      "L / Maroon",
      "M / Maroon",
      "S / Maroon",
      "XL / Maroon",
      "2XL / Maroon",
      "3XL / Maroon",
      "L / Natural",
      "M / Natural",
      "S / Natural",
      "XL / Natural",
      "2XL / Natural",
      "3XL / Natural",
      "L / Navy",
      "M / Navy",
      "S / Navy",
      "XL / Navy",
      "2XL / Navy",
      "3XL / Navy",
      "L / Orange",
      "M / Orange",
      "S / Orange",
      "XL / Orange",
      "2XL / Orange",
      "3XL / Orange",
      "L / Purple",
      "M / Purple",
      "S / Purple",
      "XL / Purple",
      "2XL / Purple",
      "3XL / Purple",
      "L / Red",
      "M / Red",
      "S / Red",
      "XL / Red",
      "2XL / Red",
      "3XL / Red",
      "L / Royal",
      "M / Royal",
      "S / Royal",
      "XL / Royal",
      "2XL / Royal",
      "3XL / Royal",
      "L / Sand",
      "M / Sand",
      "S / Sand",
      "XL / Sand",
      "2XL / Sand",
      "3XL / Sand",
      "L / Sport Grey",
      "M / Sport Grey",
      "S / Sport Grey",
      "XL / Sport Grey",
      "2XL / Sport Grey",
      "3XL / Sport Grey",
      "L / Tropical Blue",
      "M / Tropical Blue",
      "S / Tropical Blue",
      "XL / Tropical Blue",
      "2XL / Tropical Blue",
      "3XL / Tropical Blue",
      "L / White",
      "M / White",
      "S / White",
      "XL / White",
      "2XL / White",
      "3XL / White",
      "L / Yellow Haze",
      "M / Yellow Haze",
      "S / Yellow Haze",
      "XL / Yellow Haze",
      "2XL / Yellow Haze",
      "3XL / Yellow Haze",
      "L / Azalea",
      "M / Azalea",
      "S / Azalea",
      "XL / Azalea",
      "2XL / Azalea",
      "3XL / Azalea",
      "L / Black",
      "M / Black",
      "S / Black",
      "XL / Black",
      "2XL / Black",
      "3XL / Black",
      "L / Cardinal Red",
      "M / Cardinal Red",
      "S / Cardinal Red",
      "XL / Cardinal Red",
      "2XL / Cardinal Red",
      "3XL / Cardinal Red",
      "L / Forest Green",
      "M / Forest Green",
      "S / Forest Green",
      "XL / Forest Green",
      "2XL / Forest Green",
      "3XL / Forest Green",
      "L / Gold",
      "M / Gold",
      "S / Gold",
      "XL / Gold",
      "2XL / Gold",
      "3XL / Gold",
      "L / Graphite Heather",
      "M / Graphite Heather",
      "S / Graphite Heather",
      "XL / Graphite Heather",
      "2XL / Graphite Heather",
      "3XL / Graphite Heather",
      "L / Ice Grey",
      "M / Ice Grey",
      "S / Ice Grey",
      "XL / Ice Grey",
      "2XL / Ice Grey",
      "3XL / Ice Grey",
      "L / Kiwi",
      "M / Kiwi",
      "S / Kiwi",
      "XL / Kiwi",
      "2XL / Kiwi",
      "3XL / Kiwi",
      "L / Military Green",
      "M / Military Green",
      "S / Military Green",
      "XL / Military Green",
      "2XL / Military Green",
      "3XL / Military Green",
      "L / Turf Green",
      "M / Turf Green",
      "S / Turf Green",
      "XL / Turf Green",
      "2XL / Turf Green",
      "3XL / Turf Green",
      "4XL / Carolina Blue",
      "4XL / Charcoal",
      "4XL / Coral Silk",
      "4XL / Dark Chocolate",
      "4XL / Dark Heather",
      "4XL / Heliconia",
      "4XL / Irish Green",
      "4XL / Light Blue",
      "4XL / Light Pink",
      "4XL / Maroon",
      "4XL / Natural",
      "4XL / Navy",
      "4XL / Orange",
      "4XL / Purple",
      "4XL / Red",
      "4XL / Royal",
      "4XL / Sand",
      "4XL / Sport Grey",
      "4XL / Tropical Blue",
      "4XL / White",
      "4XL / Yellow Haze",
      "4XL / Azalea",
      "4XL / Black",
      "4XL / Cardinal Red",
      "4XL / Forest Green",
      "4XL / Gold",
      "4XL / Graphite Heather",
      "4XL / Ice Grey",
      "4XL / Kiwi",
      "4XL / Military Green",
      "5XL / Carolina Blue",
      "5XL / Charcoal",
      "5XL / Coral Silk",
      "5XL / Dark Chocolate",
      "5XL / Dark Heather",
      "5XL / Heliconia",
      "5XL / Irish Green",
      "5XL / Light Blue",
      "5XL / Light Pink",
      "5XL / Maroon",
      "5XL / Natural",
      "5XL / Navy",
      "5XL / Orange",
      "5XL / Purple",
      "5XL / Red",
      "5XL / Royal",
      "5XL / Sand",
      "5XL / Sport Grey",
      "5XL / Tropical Blue",
      "5XL / White",
      "5XL / Yellow Haze",
      "5XL / Azalea",
      "5XL / Black",
      "5XL / Cardinal Red",
      "5XL / Forest Green",
      "5XL / Gold",
      "5XL / Graphite Heather",
      "5XL / Military Green",
      "S / Ash",
      "M / Ash",
      "L / Ash",
      "XL / Ash",
      "2XL / Ash",
      "3XL / Ash",
      "4XL / Ash",
      "5XL / Ash"
    ]
  },
  {
    "category": "T-Shirts",
    "title": "Premium Crew Neck",
    "images": [
      "https://images.printify.com/66d81b70295ea4f038065152",
      "https://images.printify.com/688c5bdea91db6d1610f6ca2",
      "https://images.printify.com/66d81b76953258e42905f422",
      "https://images.printify.com/66d81b7a0482d2ef57061f32",
      "https://images.printify.com/66d81b7f295ea4f038065153",
      "https://images.printify.com/688c5bdf657f43c3f301e3e2",
      "https://images.printify.com/66d81b8d0482d2ef57061f34",
      "https://images.printify.com/66d81b850482d2ef57061f33",
      "https://images.printify.com/66d81b8a295ea4f038065154",
      "https://images.printify.com/68f62ce632b905ca7e0214b2",
      "https://images.printify.com/66d81b9468291013dc037954",
      "https://images.printify.com/66d81b9b295ea4f038065155",
      "https://images.printify.com/68fb306e4aaae7c32e03f132",
      "https://images.printify.com/69ca757934c764690e0c2130",
      "https://images.printify.com/6a1842169c188aeb83083f52",
      "https://images.printify.com/6a63134df132a810310d78a4"
    ],
    "description": "Bella+Canvas 3001.  The Bella Canvas 3001 is a classic unisex jersey short sleeve tee that fits like a well-loved favorite. Soft cotton and quality print make users fall in love with it over and over again. These t-shirts have ribbed knit collars to bolster shaping. The shoulders are tapered for a better fit over time, and dual side seams hold the garment's shape for longer.   Disclaimer : - Sleeve prints and neck labels are produced using DTF (Direct-to-Film) printing technology. This applies only to products fulfilled by the print providers OPT OnDemand and Shirt Monkey among the providers offering this item.  .:Made with 100% Airlume combed and ring-spun cotton, the Bella Canvas 3001 is a lightweight fabric (4.2 oz/yd² (142 g/m²)) that's breathable and easy to layer. Perfect for active and leisure wear.   .:The retail fit that is perfect for casual and semi-formal settings. The crew neckline adds a classic, neat style that's perfect for accessorizing.   .:Bella+Canvas manufactures all its products in the US and internationally in humane, no-sweat-shop, sustainable way and is part of the Fair Labor Association as well as Platinum WRAP certified.     .:The tear-away label minimizes skin irritations.   .:Fabric blends: Ash and Heather Prism colors - 99% cotton, 1% polyester; Heather and Solid Blend colors - 52% cotton, 48% polyester; Athletic Heather and Black Heather - 90% cotton, 10% polyester. ",
    "options": [
      "S / Aqua",
      "M / Aqua",
      "L / Aqua",
      "XL / Aqua",
      "2XL / Aqua",
      "3XL / Aqua",
      "S / Army",
      "M / Army",
      "L / Army",
      "XL / Army",
      "2XL / Army",
      "3XL / Army",
      "S / Asphalt",
      "M / Asphalt",
      "L / Asphalt",
      "XL / Asphalt",
      "2XL / Asphalt",
      "3XL / Asphalt",
      "S / Athletic Heather",
      "M / Athletic Heather",
      "L / Athletic Heather",
      "XL / Athletic Heather",
      "2XL / Athletic Heather",
      "3XL / Athletic Heather",
      "S / Baby Blue",
      "M / Baby Blue",
      "L / Baby Blue",
      "XL / Baby Blue",
      "2XL / Baby Blue",
      "3XL / Baby Blue",
      "S / Berry",
      "M / Berry",
      "L / Berry",
      "XL / Berry",
      "2XL / Berry",
      "3XL / Berry",
      "S / Black",
      "M / Black",
      "L / Black",
      "XL / Black",
      "2XL / Black",
      "3XL / Black",
      "S / Cardinal",
      "M / Cardinal",
      "L / Cardinal",
      "XL / Cardinal",
      "2XL / Cardinal",
      "3XL / Cardinal",
      "S / Dark Grey",
      "M / Dark Grey",
      "L / Dark Grey",
      "XL / Dark Grey",
      "2XL / Dark Grey",
      "3XL / Dark Grey",
      "S / Dark Grey Heather",
      "M / Dark Grey Heather",
      "L / Dark Grey Heather",
      "XL / Dark Grey Heather",
      "2XL / Dark Grey Heather",
      "3XL / Dark Grey Heather",
      "S / Deep Heather",
      "M / Deep Heather",
      "L / Deep Heather",
      "XL / Deep Heather",
      "2XL / Deep Heather",
      "3XL / Deep Heather",
      "S / Forest",
      "M / Forest",
      "L / Forest",
      "XL / Forest",
      "2XL / Forest",
      "3XL / Forest",
      "S / Gold",
      "M / Gold",
      "L / Gold",
      "XL / Gold",
      "2XL / Gold",
      "3XL / Gold",
      "S / Heather Green",
      "M / Heather Green",
      "L / Heather Green",
      "XL / Heather Green",
      "2XL / Heather Green",
      "3XL / Heather Green",
      "S / Heather Kelly",
      "M / Heather Kelly",
      "L / Heather Kelly",
      "XL / Heather Kelly",
      "2XL / Heather Kelly",
      "3XL / Heather Kelly",
      "S / Heather Mint",
      "M / Heather Mint",
      "L / Heather Mint",
      "XL / Heather Mint",
      "2XL / Heather Mint",
      "3XL / Heather Mint",
      "S / Heather Navy",
      "M / Heather Navy",
      "L / Heather Navy",
      "XL / Heather Navy",
      "2XL / Heather Navy",
      "3XL / Heather Navy",
      "S / Heather Red",
      "M / Heather Red",
      "L / Heather Red",
      "XL / Heather Red",
      "2XL / Heather Red",
      "3XL / Heather Red",
      "S / Heather Team Purple",
      "M / Heather Team Purple",
      "L / Heather Team Purple",
      "XL / Heather Team Purple",
      "2XL / Heather Team Purple",
      "3XL / Heather Team Purple",
      "S / Heather True Royal",
      "M / Heather True Royal",
      "L / Heather True Royal",
      "XL / Heather True Royal",
      "2XL / Heather True Royal",
      "3XL / Heather True Royal",
      "S / Kelly",
      "M / Kelly",
      "L / Kelly",
      "XL / Kelly",
      "2XL / Kelly",
      "3XL / Kelly",
      "S / Leaf",
      "M / Leaf",
      "L / Leaf",
      "XL / Leaf",
      "2XL / Leaf",
      "3XL / Leaf",
      "S / Light Blue",
      "M / Light Blue",
      "L / Light Blue",
      "XL / Light Blue",
      "2XL / Light Blue",
      "3XL / Light Blue",
      "S / Maroon",
      "M / Maroon",
      "L / Maroon",
      "XL / Maroon",
      "2XL / Maroon",
      "3XL / Maroon",
      "S / Natural",
      "M / Natural",
      "L / Natural",
      "XL / Natural",
      "2XL / Natural",
      "3XL / Natural",
      "S / Navy",
      "M / Navy",
      "L / Navy",
      "XL / Navy",
      "2XL / Navy",
      "3XL / Navy",
      "S / Olive",
      "M / Olive",
      "L / Olive",
      "XL / Olive",
      "2XL / Olive",
      "S / Orange",
      "M / Orange",
      "L / Orange",
      "XL / Orange",
      "2XL / Orange",
      "3XL / Orange",
      "S / Pink",
      "M / Pink",
      "L / Pink",
      "XL / Pink",
      "2XL / Pink",
      "3XL / Pink",
      "S / Red",
      "M / Red",
      "L / Red",
      "XL / Red",
      "2XL / Red",
      "3XL / Red",
      "S / Silver",
      "M / Silver",
      "L / Silver",
      "XL / Silver",
      "2XL / Silver",
      "3XL / Silver",
      "S / Soft Cream",
      "M / Soft Cream",
      "L / Soft Cream",
      "XL / Soft Cream",
      "2XL / Soft Cream",
      "3XL / Soft Cream",
      "S / Soft Pink",
      "M / Soft Pink",
      "L / Soft Pink",
      "XL / Soft Pink",
      "2XL / Soft Pink",
      "3XL / Soft Pink",
      "S / Solid Black Blend",
      "M / Solid Black Blend",
      "L / Solid Black Blend",
      "XL / Solid Black Blend",
      "2XL / Solid Black Blend",
      "3XL / Solid Black Blend",
      "S / Steel Blue",
      "M / Steel Blue",
      "L / Steel Blue",
      "XL / Steel Blue",
      "2XL / Steel Blue",
      "3XL / Steel Blue",
      "S / Team Purple",
      "M / Team Purple",
      "L / Team Purple",
      "XL / Team Purple",
      "2XL / Team Purple",
      "3XL / Team Purple",
      "S / True Royal",
      "M / True Royal",
      "L / True Royal",
      "XL / True Royal",
      "2XL / True Royal",
      "3XL / True Royal",
      "S / Turquoise",
      "M / Turquoise",
      "L / Turquoise",
      "XL / Turquoise",
      "2XL / Turquoise",
      "3XL / Turquoise",
      "S / White",
      "M / White",
      "L / White",
      "XL / White",
      "2XL / White",
      "3XL / White",
      "S / Yellow",
      "M / Yellow",
      "L / Yellow",
      "XL / Yellow",
      "2XL / Yellow",
      "3XL / Yellow",
      "S / Ash",
      "M / Ash",
      "L / Ash",
      "XL / Ash",
      "2XL / Ash",
      "3XL / Ash",
      "S / Heather Peach",
      "M / Heather Peach",
      "L / Heather Peach",
      "XL / Heather Peach",
      "2XL / Heather Peach",
      "3XL / Heather Peach",
      "S / Heather Aqua",
      "M / Heather Aqua",
      "L / Heather Aqua",
      "XL / Heather Aqua",
      "2XL / Heather Aqua",
      "3XL / Heather Aqua",
      "S / Heather Clay",
      "M / Heather Clay",
      "L / Heather Clay",
      "XL / Heather Clay",
      "2XL / Heather Clay",
      "3XL / Heather Clay",
      "S / Heather Columbia Blue",
      "M / Heather Columbia Blue",
      "L / Heather Columbia Blue",
      "XL / Heather Columbia Blue",
      "2XL / Heather Columbia Blue",
      "3XL / Heather Columbia Blue",
      "S / Heather Ice Blue",
      "M / Heather Ice Blue",
      "L / Heather Ice Blue",
      "XL / Heather Ice Blue",
      "2XL / Heather Ice Blue",
      "3XL / Heather Ice Blue",
      "S / Black Heather",
      "M / Black Heather",
      "L / Black Heather",
      "XL / Black Heather",
      "2XL / Black Heather",
      "3XL / Black Heather",
      "S / Heather Olive",
      "M / Heather Olive",
      "L / Heather Olive",
      "XL / Heather Olive",
      "2XL / Heather Olive",
      "3XL / Heather Olive",
      "S / Brown",
      "M / Brown",
      "L / Brown",
      "XL / Brown",
      "2XL / Brown",
      "3XL / Brown",
      "S / Heather Mauve",
      "M / Heather Mauve",
      "L / Heather Mauve",
      "XL / Heather Mauve",
      "2XL / Heather Mauve",
      "3XL / Heather Mauve",
      "S / Military Green",
      "M / Military Green",
      "L / Military Green",
      "XL / Military Green",
      "2XL / Military Green",
      "3XL / Military Green",
      "S / Charity Pink",
      "M / Charity Pink",
      "L / Charity Pink",
      "XL / Charity Pink",
      "2XL / Charity Pink",
      "3XL / Charity Pink",
      "S / Autumn",
      "M / Autumn",
      "L / Autumn",
      "XL / Autumn",
      "2XL / Autumn",
      "3XL / Autumn"
    ]
  },
  {
    "category": "T-Shirts",
    "title": "Premium V-Neck",
    "images": [
      "https://images.printify.com/68de6ccea86faddead05c862",
      "https://images.printify.com/68de9252b497c11fbf0a9d99",
      "https://images.printify.com/68dfa84972bfaa8bf6086bb2",
      "https://images.printify.com/68daf7617a307ad8350c73e2",
      "https://images.printify.com/68de6bd1147c38727a024a52",
      "https://images.printify.com/68de6bd4536a5099c102fcc2"
    ],
    "description": "Bella+Canvas 3005. The Bella+Canva 3005 brings all-day comfort and incredible style to any wardrobe. These custom v-neck t-shirts come with a stylish V-cut and are made with a lightweight fabric that is highly breathable making it a comfy choice for any casual outing. All tees are manufactured in the US under Fair Labor Association rules for total peace of mind and garments that look good and feel good to wear.  .:The lightweight fabric (4.2 oz/yd² (142 g/m²)) of these custom v-neck t-shirts makes them a versatile choice for any season while the 100% cotton fabric ensures a smooth, comfortable wearing experience.   .:The retail fit along with the V-neckline ensure a stylish silhouette and a trendy, versatile appearance in any setting, whether casual or semi-formal.   .:Bella+Canvas is part of the Fair Labor Association and is Platinum WRAP certified. This means all custom v-neck t-shirts manufactured in the US and internationally are made in a humane, sustainable way, under a strict no-sweatshop policy.   .:All Bella+Canvas 3005 t-shirts come with a tear-away label.   .:Fabric blend: Heather colors - 52% cotton, 48% polyester; Athletic Heather is 90% cotton, 10% polyester. ",
    "options": [
      "S / Athletic Heather",
      "S / Black",
      "S / Navy",
      "S / Red",
      "S / White",
      "M / Athletic Heather",
      "M / Black",
      "M / Navy",
      "M / Red",
      "M / White",
      "L / Athletic Heather",
      "L / Black",
      "L / Navy",
      "L / Red",
      "L / White",
      "XL / Athletic Heather",
      "XL / Black",
      "XL / Navy",
      "XL / Red",
      "XL / White",
      "2XL / Athletic Heather",
      "2XL / Navy",
      "2XL / Red",
      "2XL / White"
    ]
  },
  {
    "category": "T-Shirts",
    "title": "Classic Women's V-Neck",
    "images": [
      "https://images.printify.com/671b8b355cb8232b49074889",
      "https://images.printify.com/671b8b37387c0dc05100c564",
      "https://images.printify.com/628efca27b7955fdc0049ab0",
      "https://images.printify.com/628f38188ea7e3a53d0260fb",
      "https://images.printify.com/628f3843b28861a812002ab9"
    ],
    "description": "Gildan 5V00L.  Life's too short for boring t-shirts. These v-necks are perfect for adding a splash of personality to every outfit. Made from 100% cotton, the classic midweight fabric serves as a printing canvas for your unique designs.   Disclaimer : - Due to the fabric properties, the White color variant may appear off-white rather than bright white.  .:100% cotton   .:Medium fabric (5.3 oz/yd² (180 g/m²))   .:Semi-Fitted   .:Tear away label ",
    "options": [
      "S / Charcoal",
      "S / Heliconia",
      "S / Sport Grey",
      "S / White",
      "S / Black",
      "M / Charcoal",
      "M / Heliconia",
      "M / Sport Grey",
      "M / White",
      "M / Black",
      "L / Charcoal",
      "L / Heliconia",
      "L / Sport Grey",
      "L / White",
      "L / Black",
      "XL / Heliconia",
      "XL / Sport Grey",
      "XL / White",
      "XL / Black",
      "2XL / Charcoal",
      "2XL / Heliconia",
      "2XL / Sport Grey",
      "2XL / White",
      "2XL / Black",
      "S / Royal",
      "M / Royal",
      "L / Royal",
      "XL / Royal",
      "2XL / Royal",
      "S / Navy",
      "S / Purple",
      "S / Red",
      "S / Azalea",
      "S / Graphite Heather",
      "M / Navy",
      "M / Purple",
      "M / Red",
      "M / Azalea",
      "M / Graphite Heather",
      "L / Navy",
      "L / Purple",
      "L / Red",
      "L / Azalea",
      "XL / Navy",
      "XL / Purple",
      "XL / Red",
      "XL / Azalea",
      "2XL / Navy",
      "2XL / Purple",
      "2XL / Red",
      "2XL / Azalea",
      "2XL / Graphite Heather",
      "3XL / Charcoal",
      "3XL / Coral Silk",
      "3XL / Heliconia",
      "3XL / Navy",
      "3XL / Purple",
      "3XL / Red",
      "3XL / Royal",
      "3XL / Sapphire",
      "3XL / White",
      "3XL / Sport Grey",
      "3XL / Azalea",
      "3XL / Black",
      "3XL / Graphite Heather"
    ]
  }
];
const variantIds: Record<string, string[]> = {"Soapstone Car Coaster": ["105476", "105477"], "Ceramic Coaster": ["109346", "109347"], "MDF Square Coaster": ["118108"], "Cork Back Coaster": ["71689", "74633"], "Corkwood Coaster Set": ["72872"], "Hardboard Coasters with Cork Bottom (Set of 4)": ["149519"], "Acrylic Keychain": ["243784", "243785", "243786"], "Heart Keychain": ["147910"], "Keyring Tag": ["72762"], "Rectangle Photo Keyring": ["74997"], "Round Stainless Steel Keychain": ["149194"], "Square Keychain": ["148390"], "Magnets": ["62034", "62035", "62036"], "Personalized Mouse Pad": ["71923"], "Acrylic Ornament with Ribbon": ["99089"], "Aluminum Ornaments, 1pc": ["76255", "76256"], "Ceramic Ornament, 1-Pack": ["69368", "69369"], "Ceramic Ornament, 4 Shapes": ["68983", "69370", "74403", "74404"], "Ceramic Ornaments, 1-Side Print": ["111948", "111949", "111950", "111951"], "Glass Ornaments": ["102659", "102660", "102661", "102662", "103042"], "Wooden Ornaments": ["72960", "72961", "72962", "72963", "72964", "72965"], "Puzzle (110, 252, 520, 1014-piece)": ["87917", "87919", "87920", "87921", "87922", "87923", "87924", "87925"], "Kiss-Cut Stickers": ["45747", "45748", "45749", "45750", "45751", "45752", "45753", "45754"], "Cotton Canvas Tote": ["242375", "242376", "242377", "242378", "242379", "242380"], "Cotton Canvas Tote Bag": ["101409"], "Large Cotton Canvas Tote": ["242352", "242353"], "Medium Cotton Canvas Tote": ["242348", "242349", "242351"], "Porcelain Square Magnet": ["74001"], "Die-Cut Magnet": ["76774", "76775", "76776", "76777", "76778"], "Custom Shape Magnet": ["109684", "109685", "109686", "109687", "109688", "109689"], "Classic Crew Neck": ["11866", "11867", "11868", "11869", "11870", "11871", "11872", "11873", "11874", "11875", "11876", "11877", "11878", "11879", "11880", "11881", "11882", "11883", "11896", "11897", "11898", "11899", "11900", "11901", "11902", "11903", "11904", "11905", "11906", "11907", "11944", "11945", "11946", "11947", "11948", "11949", "11950", "11951", "11952", "11953", "11954", "11955", "11956", "11957", "11958", "11959", "11960", "11961", "11962", "11963", "11964", "11965", "11966", "11967", "11974", "11975", "11976", "11977", "11978", "11979", "11980", "11981", "11982", "11983", "11984", "11985", "11986", "11987", "11988", "11989", "11990", "11991", "12010", "12011", "12012", "12013", "12014", "12015", "12016", "12017", "12018", "12019", "12020", "12021", "12022", "12023", "12024", "12025", "12026", "12027", "12028", "12029", "12030", "12031", "12032", "12033", "12052", "12053", "12054", "12055", "12056", "12057", "12070", "12071", "12072", "12073", "12074", "12075", "12082", "12083", "12084", "12085", "12086", "12087", "12100", "12101", "12102", "12103", "12104", "12105", "12106", "12107", "12108", "12109", "12110", "12111", "12118", "12119", "12120", "12121", "12122", "12123", "12124", "12125", "12126", "12127", "12128", "12129", "12130", "12131", "12132", "12133", "12134", "12135", "12142", "12143", "12144", "12145", "12146", "12147", "12148", "12149", "12150", "12151", "12152", "12153", "12154", "12155", "12156", "12157", "12158", "12159", "12160", "12161", "12162", "12163", "12164", "12165", "12172", "12173", "12174", "12175", "12176", "12177", "12190", "12191", "12192", "12193", "12194", "12195", "12214", "12215", "12216", "12217", "12218", "12219", "23953", "23955", "23957", "23963", "23965", "23979", "23981", "23983", "23985", "23989", "23991", "23993", "24001", "24003", "24005", "24007", "24015", "24021", "24024", "24031", "24033", "24037", "24039", "24041", "24045", "24046", "24048", "24050", "24055", "24060", "24086", "24088", "24090", "24097", "24099", "24112", "24114", "24116", "24118", "24122", "24124", "24126", "24134", "24136", "24138", "24140", "24147", "24153", "24157", "24164", "24166", "24169", "24171", "24173", "24178", "24180", "24182", "24194", "42716", "42717", "42718", "42719", "42720", "42721", "42722", "42723"], "Premium Crew Neck": ["18052", "18053", "18054", "18055", "18056", "18057", "18060", "18061", "18062", "18063", "18064", "18065", "18068", "18069", "18070", "18071", "18072", "18073", "18076", "18077", "18078", "18079", "18080", "18081", "18084", "18085", "18086", "18087", "18088", "18089", "18092", "18093", "18094", "18095", "18096", "18097", "18100", "18101", "18102", "18103", "18104", "18105", "18124", "18125", "18126", "18127", "18128", "18129", "18140", "18141", "18142", "18143", "18144", "18145", "18148", "18149", "18150", "18151", "18152", "18153", "18156", "18157", "18158", "18159", "18160", "18161", "18180", "18181", "18182", "18183", "18184", "18185", "18188", "18189", "18190", "18191", "18192", "18193", "18236", "18237", "18238", "18239", "18240", "18241", "18244", "18245", "18246", "18247", "18248", "18249", "18260", "18261", "18262", "18263", "18264", "18265", "18268", "18269", "18270", "18271", "18272", "18273", "18292", "18293", "18294", "18295", "18296", "18297", "18316", "18317", "18318", "18319", "18320", "18321", "18324", "18325", "18326", "18327", "18328", "18329", "18340", "18341", "18342", "18343", "18344", "18345", "18348", "18349", "18350", "18351", "18352", "18353", "18356", "18357", "18358", "18359", "18360", "18361", "18372", "18373", "18374", "18375", "18376", "18377", "18388", "18389", "18390", "18391", "18392", "18393", "18396", "18397", "18398", "18399", "18400", "18401", "18412", "18413", "18414", "18415", "18416", "18420", "18421", "18422", "18423", "18424", "18425", "18436", "18437", "18438", "18439", "18440", "18441", "18444", "18445", "18446", "18447", "18448", "18449", "18452", "18453", "18454", "18455", "18456", "18457", "18460", "18461", "18462", "18463", "18464", "18465", "18468", "18469", "18470", "18471", "18472", "18473", "18476", "18477", "18478", "18479", "18480", "18481", "18492", "18493", "18494", "18495", "18496", "18497", "18508", "18509", "18510", "18511", "18512", "18513", "18516", "18517", "18518", "18519", "18520", "18521", "18524", "18525", "18526", "18527", "18528", "18529", "18540", "18541", "18542", "18543", "18544", "18545", "18548", "18549", "18550", "18551", "18552", "18553", "38602", "38605", "38608", "38611", "38614", "38617", "38656", "38659", "38662", "38665", "38668", "38671", "38710", "38713", "38716", "38719", "38722", "38725", "38728", "38731", "38734", "38737", "38740", "38743", "38746", "38749", "38752", "38755", "38758", "38761", "38764", "38767", "38770", "38773", "38776", "38779", "38782", "38785", "38788", "38791", "38794", "38797", "39556", "39559", "39562", "39565", "39568", "39571", "39577", "39580", "39583", "39586", "39589", "39592", "61821", "61822", "61823", "61824", "61825", "61826", "64317", "64318", "64319", "64320", "64321", "64322", "66337", "66338", "66339", "66340", "66341", "66342", "80473", "80474", "80475", "80476", "80477", "80478"], "Premium V-Neck": ["23654", "23655", "23674", "23681", "23688", "23693", "23694", "23713", "23720", "23727", "23732", "23733", "23752", "23759", "23766", "23771", "23772", "23791", "23798", "23805", "23810", "23830", "23837", "23844"], "Classic Women's V-Neck": ["78511", "78512", "78513", "78514", "78515", "78516", "78517", "78518", "78519", "78520", "78521", "78522", "78523", "78524", "78525", "78527", "78528", "78529", "78530", "78531", "78532", "78533", "78534", "78535", "95112", "95113", "95114", "95115", "95116", "112627", "112628", "112629", "112631", "112632", "112635", "112636", "112637", "112639", "112640", "112643", "112644", "112645", "112647", "112651", "112652", "112653", "112655", "112659", "112660", "112661", "112663", "112664", "112994", "112995", "112997", "112998", "112999", "113000", "113001", "113002", "113003", "113004", "113005", "113006", "113007"]};
// Only exact owner-priced, fully quoted paper-goods and candle variants enter
// the live checkout-gated product-card flow. Unapproved styles remain previews.
for(const item of SIMPLE_PROFIT_MAKERS.filter(x=>
  ["Hardcover Journal","Spiral Notebook","Gloss Poster"].includes(x.title)||x.category==="Candles"))
  variantIds[item.title]=[String(item.variantId)];
// Keep products without an approved exact supplier mapping out of the
// customer shopping catalog. Their source definitions remain available for
// later supplier review, but we must not invite customers to customize
// products that cannot yet be purchased.
const unmatchedSupplierTitles = new Set([
  "MDF Square Coaster",
  "Ceramic Ornaments, 1-Side Print",
  "Ceramic Ornament, 1-Pack", // Retired expensive one-sided oval; replacement needs exact two-sided review.
  // The second ceramic supplier has an Oval option; the Circle option
  // is redundant alongside the more affordable 4-shape ceramic product.
]);
// Public shopping displays supplier-priced styles, not unpriced concept
// previews. Keep source records in reviewProducts for future owner approval.
const pricedPreviewTitles=new Set<string>([
  ...EXPANSION_SELLABLE_OPTIONS.map(v=>v.title),
  ...SIMPLE_PROFIT_MAKERS.filter(v=>
    (["Hardcover Journal","Spiral Notebook","Gloss Poster"].includes(v.title)||v.category==="Candles")).map(v=>v.title),
  // The ten quoted styles join the orderable cards ONLY after each
  // selected SKU passes the live /api/merch-availability guard.
  // That guard requires an active matching NOVÉA seller registration,
  // production retail release, current exact Printify cost, printing,
  // and U.S. shipping. Missing/held items remain labeled previews below.
  ...NEXT_SCREEN_11_CANDIDATES.map(v=>v.title),
  ...FINAL_SIX_OPTIONS.map(v=>v.title),
  ...PHONE_CASE_OPTIONS.map(v=>v.title),
  ...BABY_KIDS_SALE_OPTIONS.map(v=>v.title),
  // Ten owner-priced U.S.-supplier accessory/apron styles already pass
  // exact-SKU availability, but were missing from this storefront filter.
  ...NEW_EIGHT_CANDIDATES.filter(v=>v.title!=="Apron (AOP)").map(v=>v.title),
]);
const approvedSpecialtyTitles=new Set<string>(SPECIALTY_SALE_OPTIONS.map(v=>v.title));
// Only U.S.-address wrapping-paper suppliers belong in the storefront.
// These exact product styles did not pass current U.S.-supplier/checkout
// availability checks. Keep their definitions for supplier re-selection, but
// do not display unavailable styles as items ready for customization.
const excludedNonUSWrapTitles = new Set([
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
const publishedProducts = products
  .filter(p=>!unmatchedSupplierTitles.has(p.title))
  .concat(
    specialtyProducts.filter(p=>approvedSpecialtyTitles.has(p.title)),
    reviewProducts.filter(p=>pricedPreviewTitles.has(p.title)&&p.title!=="Apron (AOP)")
  )
  .filter(p=>!excludedNonUSWrapTitles.has(p.title));
// Genuine supplier photos for discovery ONLY: no approved US supplier,
// print variant, U.S. shipping quote, or retail price for these styles.
const browseOnlyStyles=reviewProducts.filter(p=>
  (p.category==="Baby & Kids"||p.category==="Clothing")&&
  !pricedPreviewTitles.has(p.title)&&p.images.some(Boolean));
const categories = Array.from(new Set(publishedProducts.map(p=>p.category))).sort();
/** Already-approved styles, made visible individually instead of hidden in dropdowns. */
const featuredGiftTitles = [
  "Ceramic Ornament, 4 Shapes",
  "Two-Sided Ceramic Ornament",
  "Acrylic Ornament with Ribbon",
  "Wooden Ornaments",
  "Acrylic Keychain",
  "Heart Keychain",
  "Die-Cut Magnet",
] as const;
const featuredGifts = featuredGiftTitles.flatMap(title => {
  const product = publishedProducts.find(p => p.title === title);
  return product ? [product] : [];
});
/** More already-configured supplier styles; discovery tiles do not claim checkout availability. */
const moreGiftTitles = [
 "Rectangle Photo Keyring",
 "Round Stainless Steel Keychain",
 "Porcelain Square Magnet",
 "Ceramic Coaster",
 "Cork Back Coaster",
 "Corkwood Coaster Set",
 "Large Cotton Canvas Tote",
 "Premium Crew Neck",
 "Premium V-Neck",
] as const;
const moreGifts = moreGiftTitles.flatMap(title => {
 const product = publishedProducts.find(p => p.title === title);
 return product ? [product] : [];
});
const expandedCategories = new Set(categories);


function optionFields(p:Product, value:string):Record<string,string> {
 if(p.category==="Puzzles") { const m=value.match(/^(\d+) pcs \(([^)]+)\)$/); if(m)return {"Piece count":m[1],Orientation:m[2]}; }
 if(p.category==="Stickers") {const [Size,Finish]=value.split(" / ");return {Size,Finish};}
 if(p.category==="Magnets") return {Shape:p.title.includes("Die-Cut")?"Die-cut":p.title.includes("Custom Shape")?"Custom shape":"Square",Size:value};
 if(p.category==="T-Shirts") {const [Size,Color]=value.split(" / ");return {Size,Color};}
 if(p.category==="Tote Bags") {
   const split=value.indexOf(" / ");
   const first=split<0?value:value.slice(0,split);
   const rest=split<0?"":value.slice(split+3);
   return first.toLowerCase()==="one size"?{Size:first,Color:rest}:{Color:first,Size:rest};
 }
 if(p.title==="Soapstone Car Coaster") {const [Size,Quantity]=value.split(" / ");return {Size,Quantity};}
 if(p.title==="Glass Ornaments") {const [Quantity,Shape,Size]=value.split(" / ");return {Shape,Size,Quantity};}
 if(p.title==="Cork Back Coaster") {const [Shape,Size,Material]=value.split(" / ");return {Shape,Size,Material};}
 if(p.options.length>1) {const [Shape,Size]=value.split(" / ");return {Shape,Size};}
 return {"Product specification":value};
}
// Display-only sorting. Never reorder p.options or variantIds: the original
// index pairing identifies the exact Printify variant and its price.
const optionCollator = new Intl.Collator("en-US",{numeric:true,sensitivity:"base"});
const apparelSizeOrder = ["XS","S","M","L","XL","2XL","3XL","4XL","5XL","6XL"];
function compareOptionField(key:string,a:string,b:string):number {
  if(key==="Size") {
    const ia=apparelSizeOrder.indexOf(a.toUpperCase());
    const ib=apparelSizeOrder.indexOf(b.toUpperCase());
    if(ia>=0&&ib>=0)return ia-ib;
  }
  return optionCollator.compare(a,b);
}
function compareProductOptions(p:Product,a:string,b:string):number {
  const left=optionFields(p,a),right=optionFields(p,b);
  for(const key of Object.keys(left)) {
    const result=compareOptionField(key,left[key]??"",right[key]??"");
    if(result!==0)return result;
  }
  return optionCollator.compare(a,b);
}
function initialProductOption(p:Product):string {
  return [...p.options].sort((a,b)=>compareProductOptions(p,a,b))[0]??"";
}

// Compact owner-approved storefront assortment. Keep original p.options and
// variantIds indexing unchanged: they are the exact supplier SKU identity.
// These color/size combinations are present in the existing approved catalog.
// Checkout still verifies the live U.S. provider, SKU, costs and shipping.
const compactShirtColors:Record<string,string[]> = {
  "Classic Crew Neck": ["Black","White","Navy"],
  "Premium Crew Neck": ["Black","White","Navy"],
  "Premium V-Neck": ["Black","White","Navy"],
  "Classic Women's V-Neck": ["Black","White","Navy"],
};
const compactProductOptions:Record<string,string[]> = {
  "Glass Ornaments": [
    "1 pc / Round / One Size","5 pcs / Round / One Size","10 pcs / Round / One Size",
  ],
  "Wooden Ornaments": [
    "Heart / One Size","Tree / One Size","Star / One Size","Bell / One Size",
  ],
  "Puzzle (110, 252, 520, 1014-piece)": [
    "110 pcs (Horizontal)","252 pcs (Horizontal)",
    "520 pcs (Horizontal)","1014 pcs (Horizontal)",
    "110 pcs (Vertical)","252 pcs (Vertical)",
    "520 pcs (Vertical)","1014 pcs (Vertical)",
  ],
  "Kiss-Cut Stickers": [
    '2" × 2" / White','3" × 3" / White',
    '4" × 4" / White',
  ],
  "Cotton Canvas Tote": [
    "One size / Deep Black","One size / Natural",
    "One size / River Blue Navy",
  ],
  "Die-Cut Magnet": [
    '2" x 2" / Die-Cut / 1 pc','3" x 3" / Die-Cut / 1 pc',
    '4" x 4" / Die-Cut / 1 pc',
  ],
  "Custom Shape Magnet": [
    '2" × 3.5" / 1 pc','3" × 4" / 1 pc','4" × 6" / 1 pc',
  ],
};
/**
 * Show ALL actual approved product SKU options. Never silently truncate to
 * the first three sizes, garment colors, quantities or ornament shapes.
 * Underlying p.options and variantIds stay in their original supplier order,
 * because the index relationship is needed to identify exact sale SKUs.
 * Visibility of an option does NOT mean checkout is authorized.
 */
function compactOptions(p:Product):string[] {
  return [...p.options].sort((a,b)=>compareProductOptions(p,a,b));
}
function compactSpecialtyOptions<T extends {option:string;variantId:number}>(
  _title:string,rows:T[]
):T[] {
  return [...rows].sort((a,b)=>optionCollator.compare(a.option,b.option));
}
function isPricedClothingOption(p:Product,value:string):boolean {
  if(p.category!=="T-Shirts")return true;
  // SKU IDs use the original supplier order, not the sorted display list.
  const original=products.find(item=>item.title===p.title);
  const index=(original??p).options.indexOf(value);
  const id=index>=0?variantIds[p.title]?.[index]:undefined;
  return !!id&&displayPrices[id]!==undefined;
}
function VariantSelectors({product:p,option,onChange}:{product:Product;option:string;onChange:(v:string)=>void}) {
 const fields=optionFields(p,option);
 const keys=Object.keys(fields);
 return <div style={{display:"grid",gap:8}}>{keys.map((key,index)=>{
 const candidates=p.options.filter(v=>keys.slice(0,index).every(k=>optionFields(p,v)[k]===fields[k]));
 const choices=Array.from(new Set(candidates.map(v=>optionFields(p,v)[key]))).filter(Boolean)
    .sort((a,b)=>compareOptionField(key,a,b));
 return choices.length>1?<label key={key} style={{fontSize:16,fontWeight:600}}>{key}<select value={fields[key]} onChange={e=>{const matches=candidates.filter(v=>optionFields(p,v)[key]===e.target.value);const best=matches.find(v=>keys.slice(index+1).every(k=>optionFields(p,v)[k]===fields[k]))||matches[0];if(best)onChange(best);}} style={{display:"block",width:"100%",marginTop:4,fontSize:16,padding:10,border:"1px solid #bbb",borderRadius:8,background:"white",color:"#333"}}>{choices.map(v=>{
    const matches=candidates.filter(row=>optionFields(p,row)[key]===v);
    const priced=matches.some(row=>isPricedClothingOption(p,row));
    // Keep every supplier-listed size selectable for browsing. Approval
    // controls the selling price and checkout, not whether customers can see
    // what sizes and colors the supplier lists.
    return <option key={v} value={v}>
      {v}{!priced?" — Price not approved":""}
    </option>;
  })}</select></label>:<p key={key} style={{margin:0,fontSize:16}}><strong>{key}:</strong> {key==="Size"&&p.title==="Medium Cotton Canvas Tote"?"Medium":key==="Size"&&p.title==="Large Cotton Canvas Tote"?"Large":fields[key]}</p>;
 })}</div>;
}
function priceLabel(cents:number) { return new Intl.NumberFormat("en-US", {style:"currency",currency:"USD"}).format(cents/100); }
function SharedCatalogCard({children,cardRef}:{children:React.ReactNode;cardRef?:React.Ref<HTMLElement>}) {
 return <article ref={cardRef} className="novea-specialty-card novea-equal-card" style={{background:"white",border:"1px solid #ded8d1",borderRadius:16,padding:16,minWidth:0,display:"flex",flexDirection:"column",gap:9,fontSize:15}}>{children}</article>;
}
/** Photos the owner hid from the shop (display only; the product, price,
 * options and checkout are never touched). */
type HiddenPhotosApi={keys:Set<string>;hide:(url:string,title:string)=>Promise<void>;
  first:Record<string,string>;firstAt:Record<string,string>;makeFirst:(url:string,title:string)=>Promise<void>;
  noColor:Set<string>;setColorPhotos:(title:string,on:boolean)=>Promise<void>};
const HiddenPhotosContext=createContext<HiddenPhotosApi>({keys:new Set(),hide:async()=>{},first:{},firstAt:{},makeFirst:async()=>{},noColor:new Set(),setColorPhotos:async()=>{}});
/** Drop hidden photos (always keep at least one) and put the owner's chosen
 * first photo first. Display only. */
/** Owner 12/31: a newer design pulled from Printify goes first, beating an older "Make first" pick. */
function firstFor(h:HiddenPhotosApi,title:string,blueprintId?:number|null):string|undefined{
  const k=h.first[title]; if(!k)return undefined;
  const newest=pulledNewestAt(blueprintId??undefined);
  const at=Date.parse(h.firstAt[title]??"")||0;
  return newest&&newest>at?undefined:k;
}
function visiblePhotos(all:string[],keys:Set<string>,firstKey?:string):string[]{
  // Owner 12/28: the same picture listed twice showed twice; keep one.
  const seen=new Set<string>();
  const list=all.filter(u=>{const k=photoKey(u);if(seen.has(k))return false;seen.add(k);return true;});
  const kept=keys.size?list.filter(u=>!keys.has(photoKey(u))):list;
  const out=kept.length?kept:list.slice(0,1);
  if(!firstKey)return out;
  const i=out.findIndex(u=>photoKey(u)===firstKey);
  return i>0?[out[i],...out.slice(0,i),...out.slice(i+1)]:out;
}
function visibleOptionPhotos(map:Record<string,string>,keys:Set<string>):Record<string,string>{
  if(!keys.size)return map;
  return Object.fromEntries(Object.entries(map).filter(([,u])=>!keys.has(photoKey(u))));
}
/** The card's "Product details ▾", shown above its price (owner, 12/18). */
const CardDetailsContext=createContext<React.ReactNode>(null);
function ProductCard({product:p,stylePicker,toteSizePicker}:{product:Product;stylePicker:React.ReactNode;toteSizePicker?:React.ReactNode}) {
 const cardDetails=useContext(CardDetailsContext);
 const hiddenPhotos=useContext(HiddenPhotosContext);
 // Owner 12/22: older cards respect hidden photos and "Make first" too (display only).
 const allImages=usePrintifyGallery(p.title,p.images);
 const images=useMemo(()=>{const v=visiblePhotos(allImages,hiddenPhotos.keys,hiddenPhotos.first[p.title]);return v.length?v:allImages;},[allImages,hiddenPhotos.keys,hiddenPhotos.first,p.title]);
 // Show the unique oval from the second ceramic supplier; its circle
 // duplicates the four-shape ornament. Keep original SKU index intact.
 const isOvalCeramic=p.title==="Ceramic Ornament, 1-Pack";
  // Show only exactly approved SKU options; do not imply that unpriced
  // supplier-only sizes, colors or finishes can be purchased.
  // Do not offer unpriced supplier-only garment sizes/colors in the shop.
  // Once every size has an owner-approved delivered retail, it returns here.
  const availableOptions=compactOptions(p).filter(option=>{
    if(p.category!=="T-Shirts")return true;
    const id=variantIds[p.title]?.[p.options.indexOf(option)];
    return !!id&&(displayPrices[id]!==undefined||
      verifiedCatalogPrices.has(Number(id)));
  });
  const displayOptions=isOvalCeramic
    ?availableOptions.filter(o=>o.startsWith("Oval / "))
    :availableOptions;
 const preferredId=verifiedPreferredVariant.get(p.title);
 const preferredIndex=variantIds[p.title]?.indexOf(String(preferredId));
 const preferredOption=preferredIndex===undefined||preferredIndex<0?null:p.options[preferredIndex];
 const [option,setOption]=useState(()=>
   preferredOption&&displayOptions.includes(preferredOption)
     ?preferredOption:displayOptions[0]??initialProductOption(p));
 const [shopperChangedOption,setShopperChangedOption]=useState(false);
 // A verified supplier option may arrive after the card mounts. Select that
 // exact variant only until the customer makes their own size/color choice.
 useEffect(()=>{
   if(shopperChangedOption||!preferredId)return;
   const index=variantIds[p.title]?.indexOf(String(preferredId))??-1;
   const verifiedOption=index>=0?p.options[index]:undefined;
   if(verifiedOption&&displayOptions.includes(verifiedOption)&&
      verifiedOption!==option)setOption(verifiedOption);
 },[preferredId,shopperChangedOption,p.title,option,p.options,displayOptions]);
 // Only reset the browsed photo when the customer changes the actual variant.
 const [browsedPhoto,setBrowsedPhoto]=useState<{option:string;index:number}|null>(null);
 const selectedApprovedOption=p.options.includes(option)&&
    (p.category!=="T-Shirts"||!variantIds[p.title]||
      displayPrices[variantIds[p.title][p.options.indexOf(option)]]!==undefined);
 const matchedPhoto=selectedApprovedOption
   ?photoForSelectedProduct(p.title,option,images,p.options)
   :{url:images[0]??null,index:0,kind:"general" as const};
 const isWooden=p.title==="Wooden Ornaments";
 const isShirt=p.category==="T-Shirts";
 // 2XL+ supplier variants are browsable/designable while supplier cost and
 // retail approval is outstanding; checkout must not be presented as ready.
 const largeApparelSize=isShirt&&/^(?:[2-9]XL|XXL|XXXL|XXXXL)$/i.test(option.split(" / ")[0]??"")&&
    displayPrices[variantIds[p.title]?.[p.options.indexOf(option)]??""]===undefined;
 const isPuzzle=p.category==="Puzzles";
 const thumbnailGallery=images.length>1&&p.title!=="Wooden Ornaments";
 // Wooden ornaments are always pictured one at a time. The supplier's
 // six-shape montage must never appear as a full photo of the product sold.
 const photo=browsedPhoto?.option===option&&!isWooden&&images.length?browsedPhoto.index%images.length:matchedPhoto.index;
 const browsing=browsedPhoto?.option===option&&!isWooden;
 const displayPhoto=browsing
   ? {url:images[photo]||null,index:photo,kind:"general" as const}
   : matchedPhoto;
 const photoInfo=isShirt?"The photo may not depict the selected fabric color exactly.":
   browsing?"Additional product photo; may depict another option.":
   matchedPhoto.kind==="exact"?"Photo of selected shape.":
   matchedPhoto.kind==="cropped"?"Photo focused on the selected shape.":
   matchedPhoto.kind==="assortment"?"Product photo includes multiple shapes.":
   "Photo may show another color, shape or size.";
 const info=shopperInfo(p.title);
 const live=p.title==="Personalized Mouse Pad";
 const lessExpensive=p.title==="Aluminum Ornaments, 1pc"
   ?{id:91407,label:"Double-sided metal ornament",price:"$18.99"}
   :p.title==="Ceramic Ornament, 1-Pack"
   ?{id:69370,label:"Ceramic circle ornament",price:"$18.99"}
   :p.title==="Acrylic Ornament with Ribbon"
   ?{id:112676,label:"Custom-cut acrylic ornament",price:"$16.99"}
   :null;
 // Never derive an editor SKU for a supplier variant not in the
 // owner's already-registered approved option list.
 const selectedVariantId=selectedApprovedOption?
   variantIds[p.title]?.[p.options.indexOf(option)]??null:null;
 // Only fixed owner-approved, shipping-included prices are shown
 // while browsing. Never contact Printify merely to render a product card.
 // Supplier availability, print options and final cost are verified by the
 // separate server-side checkout endpoint before Stripe payment.
 const canOrder=false; // Browsing never claims live supplier verification.
 const [priceLoading,setPriceLoading]=useState(false);
 const [confirmedPrice,setConfirmedPrice]=useState<{id:number;price:number;checkoutVerified:boolean}|null>(null);
 const verifiedPrice:undefined=undefined;
 const displayedPrice=live?1499:
   confirmedPrice?.id===Number(selectedVariantId)?
     confirmedPrice.price:(displayPrices[String(selectedVariantId)]??null);
 useEffect(()=>{
   let active=true;
   setConfirmedPrice(null);
   setPriceLoading(!live&&!!selectedVariantId);
   if(live||!selectedVariantId)return()=>{active=false};
   const id=Number(selectedVariantId);
   void approvedRetailPriceForVariant(id).then(retail=>{
     if(active&&retail!==null)
       setConfirmedPrice({id,price:retail,checkoutVerified:false});
   }).catch(()=>{/* A missing approved total is never replaced by base retail. */})
     .finally(()=>{if(active)setPriceLoading(false);});
   return()=>{active=false};
 },[live,selectedVariantId]);
 return <SharedCatalogCard>
 <div style={{
   height:190,width:"100%",maxWidth:p.title==="Porcelain Square Magnet"?190:undefined,
   aspectRatio:p.title==="Porcelain Square Magnet"?"1 / 1":undefined,
   marginLeft:"auto",marginRight:"auto",position:"relative",isolation:"isolate",
   background:"#f5f2ee",borderRadius:10,overflow:"hidden",
   display:"flex",alignItems:"center",justifyContent:"center",
   minHeight:0,minWidth:0,
 }}>
   {isShirt
     ? <PrintifyShirtPreview name={p.title} option={option}
         variantId={selectedVariantId} fallbackPhoto={displayPhoto.url}
          exactColorPhoto={displayPhoto.kind==="exact"} preferCatalogPhoto={browsing}/>
     : <>
         <SupplierPhotoDisplay photo={displayPhoto}
           alt={p.title+" — "+option+" — "+photoInfo}
           imageZoom={1}/>

       </>}
   {thumbnailGallery&&<PhotoArrows count={images.length} index={photo}
     onPick={i=>setBrowsedPhoto({option,index:i})}/>}
 {ownerBrowser()&&displayPhoto.url&&<button type="button" title="Owner only: hide this photo from shoppers"
   onClick={async e=>{e.stopPropagation();const url=displayPhoto.url!;
     if(!window.confirm("Hide this photo from the shop?\n\nOnly the picture is hidden. The product, its price and options don't change, and you can bring it back from the admin page."))return;
     try{await hiddenPhotos.hide(url,p.title);setBrowsedPhoto(null);}
     catch(err){window.alert(err instanceof Error?err.message:"Could not hide the photo.");}}}
   style={{position:"absolute",top:6,left:6,zIndex:4,fontSize:11,fontWeight:700,padding:"4px 8px",borderRadius:12,
     border:"1px solid #652c46",background:"rgba(255,255,255,.95)",color:"#652c46",cursor:"pointer"}}>Hide photo</button>}
 {ownerBrowser()&&displayPhoto.url&&<button type="button" title="Owner only: show this photo first"
   onClick={async e=>{e.stopPropagation();const url=displayPhoto.url!;
     if(!window.confirm("Make this the first photo for "+p.title+"?\n\nOnly the photo order changes. The product, its price and options don't change."))return;
     try{await hiddenPhotos.makeFirst(url,p.title);setBrowsedPhoto(null);window.alert("Done. This photo is now first.");}
     catch(err){window.alert(err instanceof Error?err.message:"Could not save.");}}}
   style={{position:"absolute",top:6,right:6,zIndex:4,fontSize:11,fontWeight:700,padding:"4px 8px",borderRadius:12,
     border:"1px solid #2F5E3B",background:"rgba(255,255,255,.95)",color:"#2F5E3B",cursor:"pointer"}}>Make first</button>}
 {ownerBrowser()&&LEGACY_BLUEPRINT_BY_TITLE[p.title]!=null&&<button type="button" title="Owner only: hide this whole product from the shop"
   onClick={async e=>{e.stopPropagation();const b=e.currentTarget;
     if(!window.confirm("Hide "+p.title+" from the shop?\n\nNothing is deleted. Its prices and photos stay saved, and you can show it again from NOVÉA Management."))return;
     try{const {data}=await supabase.auth.getSession();const token=data.session?.access_token;
       if(!token)throw new Error("Sign in to NOVÉA Management first, then come back to the shop.");
       const r=await fetch("/api/hidden-photos",{method:"POST",cache:"no-store",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
         body:JSON.stringify({action:"hideProduct",id:LEGACY_BLUEPRINT_BY_TITLE[p.title],title:p.title})});
       if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(String((j as {error?:string}).error??"Could not hide."));}
       b.textContent="Hidden ✓";b.disabled=true;
       window.alert("Hidden. Refresh the shop to see it gone (can take up to a minute).");}
     catch(err){window.alert(err instanceof Error?err.message:"Could not hide.");}}}
   style={{position:"absolute",top:36,left:6,zIndex:4,fontSize:11,fontWeight:700,padding:"4px 8px",borderRadius:12,
     border:"1px solid #8a1f3d",background:"rgba(255,255,255,.95)",color:"#8a1f3d",cursor:"pointer"}}>Hide product</button>}
 </div>
 {images.length>1 && !thumbnailGallery && !isWooden && !isShirt && !(p.category==="Ornaments" && (matchedPhoto.kind==="exact"||matchedPhoto.kind==="cropped")) &&
   p.title!=="Porcelain Square Magnet" && <div style={{display:"flex",justifyContent:"center",gap:12,alignItems:"center",minHeight:32}}>
   <button type="button" aria-label="Previous product photo" onClick={()=>setBrowsedPhoto({option,index:(photo+images.length-1)%images.length})}>Previous photo</button>
   <span style={{fontSize:13}}>Photo {photo+1} of {images.length}</span>
   <button type="button" aria-label="Next product photo" onClick={()=>setBrowsedPhoto({option,index:(photo+1)%images.length})}>Next photo</button>
 </div>}
 {isPuzzle&&<>
   <PuzzlePrintLayout option={option}/>
   <p style={{fontSize:12,color:"#66515a",margin:"2px 0 4px",lineHeight:1.4}}>
     Printify photographs show supplier product examples; the layout above
     reflects the exact horizontal or vertical puzzle you selected.
   </p>
 </>}
 {isShirt&&<p style={{fontSize:12,background:"#F4F2F0",color:"#604f55",
    borderRadius:8,padding:"8px 10px",margin:0,lineHeight:1.45}}>
    This is an actual Printify product photograph. We show your chosen shirt
    color below; the photo may show a different shade unless Printify has an
    exact match.
  </p>}
 {stylePicker ? <div>{stylePicker}</div> : null}<h3 className="novea-card-title" style={{fontSize:19,lineHeight:1.3,margin:0}}>{isWooden?"Wooden Ornament — 1 Piece":isOvalCeramic?"Ceramic Oval Ornament — 1 Piece":p.title==="Porcelain Square Magnet"?"Porcelain Square Magnet — 2″ × 2″":p.category==="Stickers"?"Personalized Stickers":p.title==="Medium Cotton Canvas Tote"?"Tote Bag":p.title==="Large Cotton Canvas Tote"?"Large Tote Bag":p.title}</h3>
 
 {!selectedApprovedOption&&<p role="status" style={{
   color:"#652c46",fontSize:13,fontWeight:700,margin:"2px 0"}}>
   {option} — supplier-listed option only. Exact manufacturing cost,
   U.S. shipping and retail price have not been approved.
   This selection cannot enter product checkout.
 </p>}
 {displayOptions.length>1&&<>
   <p className="novea-options-label">Choose size, color or style</p>
   <div className="novea-card-options">
     {p.category==="Ornaments"
       ?<select aria-label={"Select "+p.title+" shape or quantity"}
           value={option} onChange={e=>{setShopperChangedOption(true);setOption(e.target.value);setBrowsedPhoto(null);}}
           style={{display:"block",width:"100%",boxSizing:"border-box",borderRadius:8,
             border:"1px solid #b894a6",background:"#fff",color:"#393339",
             padding:"10px 12px",fontSize:14,minHeight:42}}>
           {[...displayOptions].sort((a,b)=>a.localeCompare(b,"en-US",{numeric:true}))
             .map(o=><option key={o} value={o}>{o}</option>)}
         </select>
       :<VariantSelectors product={{...p,options:displayOptions}}
          option={option} onChange={v=>{setShopperChangedOption(true);setOption(v);setBrowsedPhoto(null);}} />}
   </div>
 </>}
 {toteSizePicker && <div className="novea-tote-size-picker" style={{background:"#f9f3ed",border:"1px solid #e4d5ca",borderRadius:12,padding:"12px 14px",marginTop:8}}>{toteSizePicker}</div>}
 {cardDetails}
 <div className="novea-card-purchase">
 <p aria-live="polite" role="status" style={{fontSize:20,fontWeight:700,margin:0}}>
   {!selectedApprovedOption?"Price not approved":
     displayedPrice!==null?priceLabel(displayedPrice):
     priceLoading?"Checking current delivered price…":
       largeApparelSize?"Not available to order":"Price temporarily unavailable"}
   {isWooden&&<span style={{fontSize:13,fontWeight:600,marginLeft:8}}>for ONE ornament</span>}
 </p>
 {displayedPrice!==null&&<p style={{fontSize:12,margin:"4px 0 0",fontWeight:650,color:"#652C46"}}>Finished personalized product · No design fee</p>}<UsaBadge blueprintId={p.blueprintId}/>{/\brugs?\b/i.test(p.title)&&<p style={{fontSize:12,margin:"2px 0 0",color:"#652C46"}}>Shipping added at checkout</p>}
 {largeApparelSize&&!canOrder&&!priceLoading&&<p role="status" style={{
   fontSize:13,lineHeight:1.5,color:"#604F55",margin:"5px 0 0"
 }}>
   This size exists in the supplier catalog, but NOVÉA hasn't approved its
   final price and checkout yet. You can create and save a design for it.
 </p>}
 <div className="novea-card-action" style={{display:"flex",flexDirection:"column",gap:4}}>
   {live
     ?<Link href="/creative-studio/products/mouse-pad"
        className="novea-purchase-link">Customize for Free</Link>
     :selectedApprovedOption&&selectedVariantId
       ?<Link href={`/creative-studio/products/editor?variant=${encodeURIComponent(selectedVariantId)}`}
          className="novea-purchase-link">
          Customize for Free
        </Link>
       :<p style={{fontSize:13,color:"#604f55",margin:"4px 0"}}>
         This unpriced supplier choice is not orderable. Select an
         already-priced option to customize this product.
       </p>}
 </div>
 </div>
 </SharedCatalogCard>;
}
function CategoryCard({category}:{category:string}) {
 const styles=publishedProducts.filter(p=>p.category===category);
 const [selected,setSelected]=useState(0);
 const p=styles[selected];
 return <div style={{display:"flex",flexDirection:"column",minWidth:0,gap:8,height:"100%"}}><h2 style={{fontSize:26,margin:"0 0 4px"}}>{categoryName(category)}</h2><ProductCard key={category+":"+selected} product={p} stylePicker={styles.length>1?<label style={{fontSize:16,fontWeight:600}}>Choose a style<select value={selected} onChange={e=>setSelected(Number(e.target.value))} style={{display:"block",width:"100%",marginTop:6,fontSize:16,padding:10,border:"1px solid #bbb",borderRadius:8,background:"white",color:"#333"}}>{styles.map((item,i)=><option key={i} value={i}>{item.title}</option>)}</select></label>:null}/></div>;
}

/** Medium and Large use different real supplier SKUs, prices and photos.
 * A shared tile keeps the two sizes together without changing checkout identity.
 */
function ToteSizeGroupCard() {
  const [size,setSize]=useState<"Medium"|"Large">("Medium");
  const title=size==="Medium"?"Medium Cotton Canvas Tote":"Large Cotton Canvas Tote";
  const selected=publishedProducts.find(p=>p.title===title);
  if(!selected)return null;
  return <ProductCard key={title} product={selected} stylePicker={null}
    toteSizePicker={
      <label style={{display:"block",fontWeight:700,color:"#652C46"}}>
        Choose tote size
        <select aria-label="Choose tote bag size" value={size}
          onChange={event=>setSize(event.target.value as "Medium"|"Large")}
          style={{display:"block",width:"100%",padding:"11px 12px",marginTop:7,
            border:"1px solid #cdb9be",borderRadius:8,background:"#fff",
            fontSize:16,color:"#393339"}}>
          <option value="Medium">Medium — 13.25″ H × 12″ W</option>
          <option value="Large">Large — 16.5″ H × 14″ W</option>
        </select>
      </label>
    }
  />;
}

function FeaturedGiftCard({product}:{product:Product}) {
  return (
    <div style={{display:"flex",flexDirection:"column",minWidth:0,gap:8,height:"100%"}}>
      <p style={{fontSize:13,fontWeight:700,letterSpacing:"0.07em",textTransform:"uppercase",color:"#652C46",margin:"0 0 4px"}}>
        {product.category}
      </p>
      {product.specialty?<SpecialtyProductCard product={product}/>:<ProductCard product={product} stylePicker={null}/>}
    </div>
  );
}




/** Catalog previews do not enter the checkout/editor SKU path.
 * A supplier style/blueprint alone cannot authorize a Printify order.
 * Customers may save general artwork now, but cannot order this exact item.
 */
// Public catalog options are NOT purchase authorization. Each option needs
// its own supplier-verified print variant, U.S. shipping, and approved price.
/** Printify Blueprint 532 (Imagine Your Photos), six actual supplier sizes.
 * These display-only labels do NOT register an unapproved variant or price.
 * The 252-piece option below is the only NOVÉA approved exact SKU today.
 * Official supplier size guide: printify.com/app/products/532/generic-brand/jigsaw-puzzle-with-tin
 */
const TIN_PUZZLE_SIZE_OPTIONS=[
  "30 pieces / 10 × 8 inches",
  "110 pieces / 10 × 8 inches",
  "252 pieces / 14 × 11 inches",
  "500 pieces / 21 × 15.5 inches",
  "1,000 pieces / 30 × 20 inches",
  "2,000 pieces / 40 × 28 inches",
] as const;
const wrappingCatalogOptions:Record<string,string[]> = {
  "Gift Wrap Papers": [
    // Actual Printify product sizes (blueprint 1100). Only 30-inch options
    // currently have NOVÉA-approved exact variant IDs in the sale allowlist.
    "29 × 20 inches / Matte",
    "29 × 20 inches / Satin",
    "29 × 72 inches / Matte",
    "29 × 72 inches / Satin",
    "29 × 144 inches / Matte",
    "29 × 144 inches / Satin",
    "30 × 20 inches / Matte",
    "30 × 20 inches / Satin",
    "30 × 72 inches / Matte",
    "30 × 72 inches / Satin",
    "30 × 144 inches / Matte",
    "30 × 144 inches / Satin",
  ],
  "Gift Wrapping Paper Rolls, 1pc": [
    "28 × 39 inches / Satin",
    "28 × 79 inches / Satin",
  ],
  "Wrapping Papers": [
    "30 × 36 inches / Matte",
    "30 × 36 inches / Glossy",
    "30 × 72 inches / Matte",
    "30 × 72 inches / Glossy",
    "30 × 180 inches / Matte",
    "30 × 180 inches / Glossy",
  ],
};
function NewArrivalProductCard({product:p}:{product:Product}) {
  const cardDetails=useContext(CardDetailsContext);
  const babyStyle=BABY_KIDS_SALE_OPTIONS.find(v=>v.title===p.title);
  const [babyOptions,setBabyOptions]=useState<Array<{
    variantId:number;option:string;size:string;color:string;inStock:boolean;
  }>>([]);
  const [babyLoadError,setBabyLoadError]=useState("");
  useEffect(()=>{
    if(!babyStyle)return;
    let mounted=true;
    fetch("/api/baby-kids/catalog?style="+babyStyle.style,{cache:"no-store"})
      .then(r=>r.ok?r.json():Promise.reject(new Error("Supplier options unavailable.")))
      .then(data=>{
        if(!mounted)return;
        if(data.style!==babyStyle.style||
           data.blueprintId!==babyStyle.blueprintId||
           data.providerId!==babyStyle.providerId||
           !Array.isArray(data.variants))
          throw new Error("Supplier variant list changed.");
        const rows=data.variants.filter((v:{
          variantId:number;option:string;size:string;color:string;inStock:boolean;
        })=>Number.isSafeInteger(v.variantId)&&
           typeof v.option==="string"&&typeof v.size==="string"&&
           !!v.size&&typeof v.color==="string"&&!!v.color&&
           typeof v.inStock==="boolean");
        if(!rows.some((v:{variantId:number})=>v.variantId===babyStyle.variantId))
          throw new Error("The original verified size/color is unavailable.");
        setBabyOptions(rows);setBabyLoadError("");
      }).catch(()=>{if(mounted)setBabyLoadError("Additional supplier options are temporarily unavailable.");});
    return()=>{mounted=false};
  },[babyStyle?.style,p.title]);
  // All already-approved options are selectable. The previous three-option
  // cap hid real supplier sizes and device variations without justification.
  // Candle and paper-goods prices were owner-approved, but this selector
  // accidentally omitted their exact SKU list. That made genuinely approved
  // styles display "Price pending verification" with no checkout option.
  // Only registered, owner-priced variants may advance to live availability.
  const simpleApprovedChoices=SIMPLE_PROFIT_MAKERS.filter(v=>
    v.category==="Candles"||
    ["Hardcover Journal","Spiral Notebook","Gloss Poster"].includes(v.title));
  const baseChoices=[...simpleApprovedChoices,...EXPANSION_SELLABLE_OPTIONS,...NEXT_SCREEN_11_CANDIDATES,...FINAL_SIX_OPTIONS,...PHONE_CASE_OPTIONS,...BABY_KIDS_SALE_OPTIONS,...NEW_EIGHT_CANDIDATES.filter(v=>v.title!=="Apron (AOP)")]
    .filter(v=>v.title===p.title);
  // Supplier catalog sizes can exceed NOVÉA's approved/price-verified options.
  // Show only the explicitly registered options until each additional size
  // has its own complete U.S.-shipping-inclusive retail approval.
  const choices=baseChoices;
  const isGiftWrapPapers=p.title==="Gift Wrap Papers";
  const isTinPuzzle=p.title==="Jigsaw Puzzle with Tin";
  // Keep every registered, owner-approved variant available, but never
  // show unpriced or complex supplier combinations as shop selections.
  const configuredOptions=choices.map(v=>v.option);
  const supplierOptions=Array.from(new Set(configuredOptions)).sort((a,b)=>
    a.localeCompare(b,"en-US",{numeric:true,sensitivity:"base"}));
  const preferredId=verifiedPreferredVariant.get(p.title);
  const [selectedOptionName,setSelectedOptionName]=useState<string>(()=>
    choices.find(v=>v.variantId===preferredId)?.option??
      choices[0]?.option??supplierOptions[0]??"");
  const selectedOption=selectedOptionName||supplierOptions[0]||"";
  const approvedChoice=choices.find(v=>v.option===selectedOption);
  const selected=approvedChoice?.variantId??0;
  // An unverified 29-inch option must never carry a stale price, active
  // Customize button or approved SKU from the previously selected size.
  const selectedBaby=babyStyle;
  const currentBaby=parseBabyKidsSizeColor(selectedOption);
  const approvedBabyOptions=babyOptions.filter(v=>
    baseChoices.some(x=>x.variantId===v.variantId));
  const babySizes=Array.from(new Set(approvedBabyOptions.map(v=>v.size)))
    .sort(compareBabyKidsSizes);
  // Only show colors offered in this exact size; do not silently change size.
  const babyColors=Array.from(new Set(approvedBabyOptions
    .filter(v=>v.size===currentBaby.size).map(v=>v.color)))
    .sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:"base"}));
  function chooseBabyOption(size:string,color:string,prefer:"size"|"color"){
    const inStock= approvedBabyOptions.filter(v=>v.inStock);
    const exact=inStock.find(v=>v.size===size&&v.color===color);
    const alternative=prefer==="size"?
      inStock.find(v=>v.size===size):
      inStock.find(v=>v.color===color);
    const next=exact??alternative;
    if(next){
      setSelectedOptionName(next.option);
      setPhotoIndex(null);setPhotoFailed(false);
    }
  }
  const [photoFailed,setPhotoFailed]=useState(false);
  const [photoIndex,setPhotoIndex]=useState<number|null>(null);
  const hiddenPhotos=useContext(HiddenPhotosContext);
  // Owner 12/22: new-arrival cards respect hidden photos and "Make first" too.
  const allImages=usePrintifyGallery(p.title,p.images);
  const images=useMemo(()=>{const v=visiblePhotos(allImages,hiddenPhotos.keys,hiddenPhotos.first[p.title]);return v.length?v:allImages;},[allImages,hiddenPhotos.keys,hiddenPhotos.first,p.title]);
  const [price,setPrice]=useState<number|null>(null);
  const [checking,setChecking]=useState(true);
  const selectedBabyInStock=!babyStyle||babyOptions.length===0||
    approvedBabyOptions.some(v=>v.variantId===selected&&v.inStock);
  const selectedBabyOutOfStock=!!babyStyle&&babyOptions.length>0&&
    !approvedBabyOptions.some(v=>v.variantId===selected&&v.inStock);
  const fixedPriceReady=Boolean(approvedChoice&&selected>0&&price!==null&&selectedBabyInStock);
  // Never imply an exact variant-photo match for an extra unpriced SKU.
  const realSupplierMatch=approvedChoice
    ?photoForSelectedProduct(p.title,selectedOption,images,supplierOptions)
    :{url:images[0]??null,kind:"general" as const};
  const photo=photoIndex!==null&&images[photoIndex]?images[photoIndex]:
    realSupplierMatch.url||images[0];
  // Product browse reads NOVÉA's approved, shipping-included retail once.
  // The exact supplier/print/cost/stock check stays at purchase checkout,
  // not on every catalog card or color change.
  useEffect(()=>{
    let active=true;
    setPrice(displayPrices[String(selected)]??null);setChecking(Boolean(selected));
    if(!selected)return()=>{active=false};
    void approvedRetailPriceForVariant(selected).then(fixed=>{
      if(active)setPrice(fixed??displayPrices[String(selected)]??null);
    }).catch(()=>{/* No inferred or item-only price. */})
      .finally(()=>{if(active)setChecking(false);});
    return()=>{active=false};
  },[selected]);
  return <SharedCatalogCard>
    <div className="novea-specialty-image" style={{position:"relative"}}>
      {babyStyle
        ?<PrintifyShirtPreview name={p.title} option={selectedOption}
          variantId={selected} fallbackPhoto={photo??null}
          preferCatalogPhoto={photoIndex!==null} babyKids={true}/>
        :photo&&!photoFailed
        ?<img src={photo}
          alt={p.title+" — product photo"}
          loading="lazy" onError={()=>setPhotoFailed(true)}
          style={{width:"100%",height:"100%",objectFit:"contain",
            objectPosition:"center",maxWidth:"100%",maxHeight:"100%"}}/>
        :<p style={{fontSize:13,color:"#604f55",padding:18,textAlign:"center"}}>
          Supplier photograph temporarily unavailable
        </p>}
      <PhotoArrows count={images.length} index={photoIndex??0}
        onPick={i=>{setPhotoIndex(i);setPhotoFailed(false)}}/>
      {ownerBrowser()&&photo&&<>
        <button type="button" title="Owner only: hide this photo from shoppers"
          style={{position:"absolute",top:6,left:6,zIndex:4,fontSize:11,fontWeight:700,padding:"4px 8px",borderRadius:12,border:"1px solid #652c46",background:"rgba(255,255,255,.95)",color:"#652c46",cursor:"pointer"}}
          onClick={async e=>{e.stopPropagation();
            if(!window.confirm("Hide this photo from the shop?\n\nOnly the picture is hidden. The product, its price and options don't change, and you can bring it back from the admin page."))return;
            try{await hiddenPhotos.hide(photo,p.title);setPhotoIndex(null);}
            catch(err){window.alert(err instanceof Error?err.message:"Could not hide the photo.");}}}>Hide photo</button>
        <button type="button" title="Owner only: show this photo first"
          style={{position:"absolute",top:6,right:6,zIndex:4,fontSize:11,fontWeight:700,padding:"4px 8px",borderRadius:12,border:"1px solid #2F5E3B",background:"rgba(255,255,255,.95)",color:"#2F5E3B",cursor:"pointer"}}
          onClick={async e=>{e.stopPropagation();
            if(!window.confirm("Make this the first photo for "+p.title+"?\n\nOnly the photo order changes. The product, its price and options don't change."))return;
            try{await hiddenPhotos.makeFirst(photo,p.title);setPhotoIndex(null);window.alert("Done. This photo is now first.");}
            catch(err){window.alert(err instanceof Error?err.message:"Could not save.");}}}>Make first</button>
      </>}
    </div>
    <h3>{p.title}</h3>
    <p style={{fontSize:13,color:"#795b68",fontWeight:600}}>{p.brand}</p>
    {selectedOption&&<p style={{fontSize:12,color:"#604f55"}}>
      Selected: {selectedOption}. Real supplier photo;
      {realSupplierMatch.kind==="exact"
        ?" photograph matched to the chosen option."
        :" example may depict another color, finish or option."}
    </p>}
    
    {babyStyle&&babyOptions.length>0&&<div style={{display:"grid",
      gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:10}}>
      <label style={{display:"block",fontSize:14,fontWeight:600}}>
        Size
        <select aria-label={"Size for "+p.title} value={currentBaby.size}
          onChange={e=>chooseBabyOption(e.target.value,currentBaby.color,"size")}
          style={{display:"block",width:"100%",padding:10,marginTop:5,
            border:"1px solid #cbbcc3",borderRadius:8,background:"#fff",color:"#333"}}>
          {babySizes.map(size=>{
            const inStock=babyOptions.some(v=>v.size===size&&v.inStock);
            return <option key={size} value={size} disabled={!inStock}>
              {size}{!inStock?" — Out of stock":""}
            </option>;
          })}
        </select>
      </label>
      <label style={{display:"block",fontSize:14,fontWeight:600}}>
        Color
        <select aria-label={"Color for "+p.title} value={currentBaby.color}
          onChange={e=>chooseBabyOption(currentBaby.size,e.target.value,"color")}
          style={{display:"block",width:"100%",padding:10,marginTop:5,
            border:"1px solid #cbbcc3",borderRadius:8,background:"#fff",color:"#333"}}>
          {babyColors.map(color=>{
            const inStock=babyOptions.some(v=>
              v.size===currentBaby.size&&v.color===color&&v.inStock);
            return <option key={color} value={color} disabled={!inStock}>
              {color}{!inStock?" — Out of stock":""}
            </option>;
          })}
        </select>
      </label>
    </div>}
    {selectedBabyOutOfStock&&<p role="status" style={{fontSize:13,
      fontWeight:700,color:"#8d3f56"}}>
      Out of stock — choose an available size or color.
    </p>}
    {babyStyle&&babyLoadError&&<p role="status" style={{fontSize:12,
      color:"#775464"}}>{babyLoadError}</p>}
    {!babyStyle&&supplierOptions.length>1&&<SplitOptionPicker
      rows={supplierOptions.map(option=>({id:option,label:option}))} value={selectedOption}
      fallbackLabel={isTinPuzzle?"Choose puzzle size":"Choose size and finish"}
      onChange={option=>{setSelectedOptionName(option);setPhotoIndex(null);setPhotoFailed(false);}}/>}
    {!babyStyle&&supplierOptions.length===1&&<p style={{fontSize:13,margin:"2px 0"}}>{supplierOptions[0]}</p>}
    {!approvedChoice&&!isTinPuzzle&&!isGiftWrapPapers&&<p role="status"
      style={{fontSize:13,color:"#652C46",fontWeight:700,margin:"4px 0"}}>
      This supplier option is shown for browsing only. NOVÉA has not
      approved its exact U.S. manufacturing, shipping or retail price;
      it cannot be ordered or sent to this product's checkout.
    </p>}
    {isTinPuzzle&&!approvedChoice&&<p role="status" style={{fontSize:13,
      color:"#652C46",fontWeight:700,margin:"4px 0"}}>
      This size is available in Printify's catalog, but its exact NOVÉA
      manufacturing cost, U.S. shipping and retail price are not approved.
      It cannot be ordered yet.
    </p>}
    {wrappingCatalogOptions[p.title]&&<p style={{fontSize:12,margin:"0 0 6px",
      lineHeight:1.45,color:"#604f55"}}>
      {p.title==="Gift Wrap Papers"
        ?"100% paper · Matte or satin · Water-resistant · Recyclable · Assembled in the USA from globally sourced parts."
        :p.title==="Gift Wrapping Paper Rolls, 1pc"
          ?"95 gsm recyclable paper · Smooth satin finish · One-sided full-color print."
          :"90 gsm fine-art paper · Matte or glossy · One-sided print. White margins and a QR code may appear with the SPOKE supplier."}
      {!approvedChoice&&<strong style={{display:"block",marginTop:5}}>
        Price and ordering for this size/finish are not yet supplier-verified.
      </strong>}
    </p>}
    {NEXT_SCREEN_11_CANDIDATES.some(v=>v.variantId===selected&&v.printPositions.length>1)&&<p style={{fontSize:12,color:"#604f55",margin:"6px 0"}}>Your approved artwork prints on both sides of this bag.</p>}
    {cardDetails}
    <div className="novea-specialty-bottom">
      <p className="novea-specialty-price" aria-live="polite">
        {!approvedChoice?"Price pending verification":
          price!==null?priceLabel(price):
          checking?"Checking approved price…":"Price not currently available"}
      </p>
      {price!==null&&<p className="novea-specialty-status" style={{fontWeight:700,color:"#652C46"}}>Finished personalized product · No design fee</p>}<UsaBadge blueprintId={p.blueprintId}/>{/\brugs?\b/i.test(p.title)&&<p style={{fontSize:12,margin:"2px 0 0",color:"#652C46"}}>Shipping added at checkout</p>}
      {price!==null&&!fixedPriceReady&&<p className="novea-specialty-status">Availability is checked again before payment.</p>}
      {fixedPriceReady
        ?null
        :<p className="novea-specialty-status">
          {selectedBabyOutOfStock?"Out of stock":
            !approvedChoice
              ?"Ordering unavailable until this size/finish has a verified price."
              :"This option has no approved shipping-included price."}
        </p>}
      {(!approvedChoice||selectedBabyOutOfStock||!!babyStyle&&!selectedBabyInStock)
        ?<p style={{fontSize:12,color:"#604f55",margin:"4px 0"}}>
          {selectedBabyOutOfStock?"This option is out of stock. Choose another available size or color.":
            !!babyStyle&&!selectedBabyInStock?"Checking current supplier inventory…":
            isTinPuzzle
            ?"Select the approved 252-piece puzzle to customize."
            :isGiftWrapPapers
            ?"Choose one of the existing 30-inch gift-wrap options to customize."
            :"Choose a priced option above to customize this product. "+
              "Unpriced options are not orderable yet."}
        </p>
        :<Link className="novea-purchase-link"
          href={"/creative-studio/products/editor?variant="+selected+
               (selectedBaby?"&babyStyle="+selectedBaby.style:"")}>
          Customize for Free
        </Link>}
    </div>
  </SharedCatalogCard>;
}

/** Non-orderable styles are displayed as simple previews, never as a
 * technical supplier audit or an apparently selectable checkout SKU. */
function SpecialtyProductCard({product:p}:{product:Product}){
  const cardDetails=useContext(CardDetailsContext);
  const hiddenPhotos=useContext(HiddenPhotosContext);
  // Owner 12/22: specialty cards respect hidden photos and "Make first" too.
  const allImages=usePrintifyGallery(p.title,p.images);
  const images=useMemo(()=>{const v=visiblePhotos(allImages,hiddenPhotos.keys,hiddenPhotos.first[p.title]);return v.length?v:allImages;},[allImages,hiddenPhotos.keys,hiddenPhotos.first,p.title]);
  const productId=p.blueprintId??LEGACY_BLUEPRINT_BY_TITLE[p.title];
  const [galleryIndex,setGalleryIndex]=useState<number|null>(null);
  const [photoFailed,setPhotoFailed]=useState(false);
  const choices=compactSpecialtyOptions(
    p.title,SPECIALTY_SALE_OPTIONS.filter(v=>v.title===p.title));
  const [selected,setSelected]=useState(()=>
    choices.find(v=>v.variantId===verifiedPreferredVariant.get(p.title))?.variantId
      ??choices[0]?.variantId??0);
  const variant=choices.find(x=>x.variantId===selected);
  const info=shopperInfo(p.title);
  useEffect(()=>{setGalleryIndex(null);setPhotoFailed(false)},[selected]);
  // The shape photo is a Printify photo too: the owner can hide it or pick
  // another photo first, and then the card opens on the regular photos.
  const shapeUrl=hasRealOrnamentPhoto(p.title)&&variant?realOrnamentPicture(p.title,variant.option)?.url??null:null;
  const useShapePhoto=!!shapeUrl&&!hiddenPhotos.keys.has(photoKey(shapeUrl))&&!hiddenPhotos.first[p.title];
  // Genuine owner-approved fixed retail is available immediately from the
  // existing static SKU list. No supplier API call to view a product.
  // Checkout independently confirms exact supplier cost and availability.
  return <SharedCatalogCard>
    <div className="novea-specialty-image" style={{position:"relative"}}>
      {photoFailed
        ?<p role="status" style={{fontSize:13,padding:18,textAlign:"center",color:"#604f55"}}>
          Supplier photograph temporarily unavailable
        </p>
        :galleryIndex!==null&&images[galleryIndex]
          ?<img src={images[galleryIndex]}
            alt={p.title+" — product photo "+(galleryIndex+1)}
            loading="lazy" onError={()=>setPhotoFailed(true)}/>
          :useShapePhoto&&variant
            ?<RealOrnamentPhoto title={p.title} option={variant.option}/>
            :images[0]
              ?<img src={images[0]} alt={p.title+" supplier product photo"}
                loading="lazy" onError={()=>setPhotoFailed(true)}/>
              :<p>Supplier photograph unavailable</p>}
      <PhotoArrows count={images.length} index={galleryIndex??0}
        onPick={i=>{setGalleryIndex(i);setPhotoFailed(false)}}/>
      {ownerBrowser()&&(()=>{
        // Every photo can be hidden or put first, the shape photo included.
        const url=galleryIndex!==null?images[galleryIndex]:useShapePhoto?shapeUrl??undefined:images[0];
        const pill={position:"absolute" as const,zIndex:4,fontSize:11,fontWeight:700,padding:"4px 8px",borderRadius:12,background:"rgba(255,255,255,.95)",cursor:"pointer"};
        return <>
          {url&&<button type="button" title="Owner only: hide this photo from shoppers" style={{...pill,top:6,left:6,border:"1px solid #652c46",color:"#652c46"}}
            onClick={async e=>{e.stopPropagation();
              if(!window.confirm("Hide this photo from the shop?\n\nOnly the picture is hidden. The product, its price and options don't change, and you can bring it back from the admin page."))return;
              try{await hiddenPhotos.hide(url,p.title);setGalleryIndex(null);}
              catch(err){window.alert(err instanceof Error?err.message:"Could not hide the photo.");}}}>Hide photo</button>}
          {url&&<button type="button" title="Owner only: show this photo first" style={{...pill,top:6,right:6,border:"1px solid #2F5E3B",color:"#2F5E3B"}}
            onClick={async e=>{e.stopPropagation();
              if(!window.confirm("Make this the first photo for "+p.title+"?\n\nOnly the photo order changes. The product, its price and options don't change."))return;
              try{await hiddenPhotos.makeFirst(url,p.title);setGalleryIndex(null);window.alert("Done. This photo is now first.");}
              catch(err){window.alert(err instanceof Error?err.message:"Could not save.");}}}>Make first</button>}
          {typeof productId==="number"&&<button type="button" title="Owner only: hide this whole product from the shop" style={{...pill,top:36,left:6,border:"1px solid #8a1f3d",color:"#8a1f3d"}}
            onClick={async e=>{e.stopPropagation();const b=e.currentTarget;
              if(!window.confirm("Hide "+p.title+" from the shop?\n\nNothing is deleted. Its prices and photos stay saved, and you can show it again from NOVÉA Management."))return;
              try{const {data}=await supabase.auth.getSession();const token=data.session?.access_token;
                if(!token)throw new Error("Sign in to NOVÉA Management first, then come back to the shop.");
                const r=await fetch("/api/hidden-photos",{method:"POST",cache:"no-store",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
                  body:JSON.stringify({action:"hideProduct",id:productId,title:p.title})});
                if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(String((j as {error?:string}).error??"Could not hide."));}
                b.textContent="Hidden ✓";b.disabled=true;
                window.alert("Hidden. Refresh the shop to see it gone (can take up to a minute).");}
              catch(err){window.alert(err instanceof Error?err.message:"Could not hide.");}}}>Hide product</button>}
        </>;})()}
    </div>

    <h3>{customerProductName(p.title)}</h3>
    
    {choices.length>1?<>
      <label style={{fontSize:13,fontWeight:700,color:"#652C46"}} htmlFor={"specialty-"+p.blueprintId}>
        Choose size or style
      </label>
      <select id={"specialty-"+p.blueprintId} value={selected}
        style={{padding:"10px",border:"1px solid #ba95a6",borderRadius:8,maxWidth:"100%",width:"100%"}}
        onChange={e=>setSelected(Number(e.target.value))}>
        {p.title==="Double-Sided Metal Ornaments"
          ?<>
            <optgroup label="Ornament and ribbon">
              {choices.filter(x=>!x.option.includes("White Gift Packaging"))
                .map(x=><option key={x.variantId} value={x.variantId}>
                  {x.option.split(" / ")[0]} · {priceLabel(x.retailCents)}
                </option>)}
            </optgroup>
            <optgroup label="Ornament, ribbon and white gift packaging">
              {choices.filter(x=>x.option.includes("White Gift Packaging"))
                .map(x=><option key={x.variantId} value={x.variantId}>
                  {x.option.split(" / ")[0]} · {priceLabel(x.retailCents)}
                </option>)}
            </optgroup>
          </>
          :p.title==="Engraved Leatherette Ornament"
            ?["Round","Oval","Tree"].map(shape=>
              <optgroup key={shape} label={shape+" shape"}>
                {choices.filter(x=>x.option.startsWith(shape+" / "))
                  .map(x=><option key={x.variantId} value={x.variantId}>
                    {x.option.split(" / ")[1]} · {priceLabel(x.retailCents)}
                  </option>)}
              </optgroup>)
            :choices.map(x=><option key={x.variantId} value={x.variantId}>{x.option}</option>)
        }
      </select>
    </>:<p className="novea-single-option">Style: {choices[0]?.option??"One size"}</p>}
    <div className="novea-specialty-bottom">
      {p.title==="Double-Sided Metal Ornaments"&&variant&&
        <p className="novea-specialty-status">
          {variant.option.includes("White Gift Packaging")
            ?"Includes one ornament, hanging ribbon and optional white gift packaging."
            :"Includes one ornament and a hanging ribbon. Gift packaging is optional."}
        </p>}
      {variant?.printPositions.length===2&&
        <p className="novea-specialty-status">Same personalized design on both sides.</p>}
      {p.title==="Engraved Leatherette Ornament"&&
        <p className="novea-specialty-status">Laser engraving is monochrome, not full-color printing.</p>}
      {cardDetails}
      <p aria-live="polite" className="novea-specialty-price">
        {variant
          ?priceLabel(verifiedCatalogPrices.get(selected)??variant.retailCents):"Price not approved"}
      </p>
      {variant&&<p className="novea-specialty-status" style={{fontWeight:700,color:"#652C46"}}>Finished personalized product · No design fee</p>}<UsaBadge blueprintId={p.blueprintId}/>{/\brugs?\b/i.test(p.title)&&<p style={{fontSize:12,margin:"2px 0 0",color:"#652C46"}}>Shipping added at checkout</p>}
      {variant&&<p className="novea-specialty-status">
        Supplier availability is confirmed at checkout.
      </p>}
      <Link className="novea-purchase-link"
        href={"/creative-studio/products/editor?variant="+selected}>
        Customize for Free
      </Link>
    </div>
  </SharedCatalogCard>;
}

// Storefront-only organization: preserve the exact original category on each
// product for supplier options, artwork dimensions, checkout and fulfillment.
// Consolidate 21+ supplier-facing categories into 12 understandable groups
// without deleting, suppressing, reclassifying at the supplier, or repricing.
// Short, customer-facing browse labels only. Original category remains on
// every product for print layouts, supplier options, pricing and fulfillment.
// Categorizing a product never removes it or changes its checkout status.
// These eleven concise categories organize EVERY listing; changing category
// placement never changes approved prices, Printify variants or checkout.
const categorySequence:string[] = [
  "Accessories",
  "Art",
  "Bags",
  "Candles",
  "Clothing",
  "Games",
  "Hats", // Owner 1/1: hats and caps in their own group.
  "Home",
  "Jewelry",
  "Kids",
  "Ornaments",
  "Pets",
  "Stationery",
  "Tech"
];
// Broad upstream supplier categories (especially "Other Gifts") are not
// accurate shopper destinations. Route each of NOVÉA's existing 22 supplier
// "Other Gifts" styles by the actual product, rather than adding a catch-all.
const giftStyleCategoryByBlueprintId:Record<number,string>={
  785:"Stationery",  // Greeting cards
  2048:"Clothing",   // Unisex sweatshort
  5616:"Hats",// Cap
  5121:"Bags",       // Collapsible cooler
  5117:"Bags",       // Cube cooler
  5603:"Hats",// Trucker hat
  12677:"Home",      // Flask / drinkware
  5118:"Bags",       // 12-can cooler
  4805:"Bags",       // 18-can cooler
  482:"Home",        // Insulated bottle
  5119:"Bags",       // 24-can cooler
  5072:"Bags",       // Rucksack
  3628:"Clothing",   // Fleece vest
  928:"Art",         // Hanging acrylic print
  961:"Art",         // Triptych acrylic print
  1303:"Home",       // Tabletop sign
  5360:"Home",       // Dome acrylic sign
  5361:"Home",       // Rectangular table sign
  5617:"Hats",// Trucker hat
  5285:"Hats",// Visor
  5063:"Bags",       // Sling bag
  2957:"Accessories" // Bracelet
};
const originalToShopCategory:Record<string,string>={
  "Art":"Art",
  "Bags":"Bags",
  "Kids":"Kids",
  "Home":"Home",
  "Pets":"Pets",
  "Stationery":"Stationery",
  "Tech":"Tech",
  "Games":"Games",
  "Accessories":"Accessories",
  "Keychains":"Accessories",
  "Stickers":"Accessories",
  "Magnets":"Accessories",
  "Baby & Kids":"Kids",
  "Tote Bags":"Bags",
  "Candles":"Candles",
  "Clothing":"Clothing",
  "T-Shirts":"Clothing",
  "Drinkware":"Home",
  "Coasters":"Home",
  "Home Decor":"Home",
  "Kitchen & Dining":"Home",
  "Games & Gifts":"Games",
  "Puzzles":"Games",
  "Ornaments":"Ornaments",
  "Other Gifts":"Accessories",
  "Gifts":"Home",
  "Pet Accessories":"Pets",
  "Phone Cases & Accessories":"Tech",
  "Mouse Pads":"Tech",
  "Journals & Notebooks":"Stationery",
  "Gift Wrap & Packaging":"Stationery",
  "Wall Art & Posters":"Art",
  "Accessories & Keychains":"Accessories",
  "Bags & Totes":"Bags",
  "Games & Puzzles":"Games",
  "Home & Kitchen":"Home",
  "Ornaments & Gifts":"Ornaments",
  "Phone & Tech":"Tech",
  "Stationery & Gift Wrap":"Stationery",
  "Stickers & Magnets":"Accessories"
};
const storefrontCategory = (product:Product):string => {
  const name=product.title;
  // Anything made for pets (incl. pet hoodies/tees) goes to Pets; military-style
  // "dog tag" jewelry is not a pet product.
  // Owner 12/24: a Jewelry button. Keychain charms stay keychains.
  if (/\b(?:necklaces?|bracelets?|earrings?|pendants?|cufflinks?|anklets?|lockets?|bangles?|jewelry|jewellery|dog tags?)\b/i.test(name)||
      (/\bcharms?\b/i.test(name)&&!/\bkey ?(?:chain|ring)/i.test(name))) return "Jewelry";
  if (/\b(?:dogs?|cats?|pets?|pupp(?:y|ies))\b/i.test(name) && !/\bdog tags?\b/i.test(name)) return "Pets";
  if (/\bornaments?\b/i.test(name)) return "Ornaments";
  // Anything made for babies or kids (blankets, loveys, bodysuits...)
  // belongs in Kids before the general Home/Bags rules can claim it.
  if (/\b(?:baby|babies|infants?|toddlers?|kids?|youth|child|children|lovey|newborns?)\b/i.test(name)) return "Kids";
  if (/\bbean bag\b/i.test(name)) return "Home"; // a chair cover, not a bag
  // Keychains, magnets and stickers are always Accessories, whichever
  // supplier record (older or newer) the card comes from.
  if (/\b(?:key ?chains?|key ?rings?|magnets?|stickers?)\b/i.test(name)) return "Accessories";
  if (/\b(?:wall decals?|wall art|posters?|canvas prints?|framed prints?|acrylic prints?|art prints?|metal prints?|wall tapestr(?:y|ies))\b/i.test(name)) return "Art";
  if (/\b(?:puzzles?|jigsaw|playing cards|board games?)\b/i.test(name)) return "Games";
  if (/\b(?:candles?)\b/i.test(name)) return "Candles";
  if (/\b(?:phone cases?|mouse pads?|phone grips?|tablet cases?|tablet folios?|airpods? cases?)\b/i.test(name)) return "Tech";
  if (/\b(?:journals?|notebooks?|greeting cards?|wrapping paper|gift wrap|calendars?)\b/i.test(name)) return "Stationery";
  if (/\b(?:totes?|backpacks?|rucksacks?|duffel bags?|lunch bags?|cooler bags?)\b/i.test(name)) return "Bags";
  if (/\b(?:mugs?|tumblers?|drinkware|coasters?|pillows?|pillowcases?|pillow cases?|blankets?|curtains?|aprons?|bath mats?|water bottles?)\b/i.test(name)) return "Home";
  if (/\b(?:caps?|hats?|beanies?|visors?|snapbacks?|truckers?|gramps|flatbill)\b/i.test(name) && !/\b(?:bottle|pen|lens|wheel|hub)\b/i.test(name)) return "Hats";
  if (/\b(?:tee|t-shirt|shirts?|hoodies?|sweatshirts?|bodysuits?|onesies?|leggings?|raglan|pullover|poncho|polo|jersey|jackets?|vests?|sweatshorts?|shorts|crew|crewneck|henley|sweaters?|pants|joggers?|tank tops?|socks?|tech[- ]shell|soft[- ]shell|windbreakers?|parkas?|coats?|fleece)\b/i.test(name) && !/\b(?:bags?|cases?|ornaments?|keychains?|stickers?)\b/i.test(name)) {
    return /\b(?:baby|infant|toddler|kids?|youth|children|child)\b/i.test(name)||product.category==="Baby & Kids"||product.category==="Kids"?"Kids":"Clothing";
  }
  return giftStyleCategoryByBlueprintId[product.blueprintId??0] ?? originalToShopCategory[product.category] ?? "Home";
};
const pageSizeOptions=[12,24,48,60,72,"all"] as const;
type PageSize=typeof pageSizeOptions[number];
type CatalogSort="featured"|"price-low"|"price-high"|"name-asc"|"name-desc";
type PriceFilter="all"|"under-40"|"under-20"|"20-to-35"|"35-plus";
// Shoppers see each category from lowest to highest price by default.
// Owner 12/28: products show by category first (was lowest price first).
const DEFAULT_SORT:CatalogSort="featured";
const catalogSortOptions:CatalogSort[]=["featured","price-low","price-high","name-asc","name-desc"];
const priceFilterOptions:PriceFilter[]=["all","under-40","under-20","20-to-35","35-plus"];
const nameComparer=new Intl.Collator("en-US",{numeric:true,sensitivity:"base"});



const verifiedCatalogPrices=new Map<number,number>();

// Approved selling prices and supplier availability are different questions.
// A transient Printify/checkout check must not erase an owner's approved
// shipping-included price from a product card. This endpoint returns ONLY
// explicitly approved retail amounts; it never authorizes a purchase.
type ApprovedPrices={
  prices:Record<string,number>;
  itemPrices:Record<string,number>;
};
let approvedRetailIndex:Promise<ApprovedPrices>|null=null;
function getApprovedPrices():Promise<ApprovedPrices>{
 if(!approvedRetailIndex){
   approvedRetailIndex=fetch("/api/catalog-retail-prices",{cache:"no-store"})
     .then(async response=>{
       if(!response.ok)throw new Error("Approved prices unavailable.");
       const data=await response.json();
       if(!data||typeof data.prices!=="object"||Array.isArray(data.prices)||
          !data.itemPrices||typeof data.itemPrices!=="object"||Array.isArray(data.itemPrices))
         throw new Error("Invalid approved price index.");
       return {prices:data.prices as Record<string,number>,
         itemPrices:data.itemPrices as Record<string,number>};
     }).catch(()=>{
       approvedRetailIndex=null; // Allow retry after temporary fetch failure.
       return {prices:{},itemPrices:{}};
     });
 }
 return approvedRetailIndex;
}
function approvedRetailPriceForVariant(variantId:number):Promise<number|null>{
 if(!Number.isSafeInteger(variantId)||variantId<=0)return Promise.resolve(null);
 return getApprovedPrices().then(data=>{
   const cents=data.prices[String(variantId)];
   return Number.isSafeInteger(cents)&&cents>0?cents:null;
 });
}
function approvedItemPriceForVariant(variantId:number):Promise<number|null>{
 if(!Number.isSafeInteger(variantId)||variantId<=0)return Promise.resolve(null);
 return getApprovedPrices().then(data=>{
   const cents=data.itemPrices[String(variantId)];
   return Number.isSafeInteger(cents)&&cents>0?cents:null;
 });
}

/**
 * A single in-flight, current-supplier verification per SKU, even when a
 * catalog tile and its independent availability guard mount together.
 * No result is permanently cached here; checkout still re-verifies live.
 */
type LiveProductAvailability={
 available?:boolean;variantId?:number;itemPriceCents?:number;
 includedBasicUSShipping?:boolean;reason?:string;
};
const pendingLiveAvailability=new Map<number,Promise<LiveProductAvailability|null>>();
function checkLiveProductAvailability(id:number):Promise<LiveProductAvailability|null>{
 const existing=pendingLiveAvailability.get(id);
 if(existing)return existing;
 const task=fetch("/api/merch-availability?variantId="+id,{
   cache:"no-store"
 }).then(response=>response.ok?
   response.json() as Promise<LiveProductAvailability>:
   null
 ).catch(()=>null).finally(()=>pendingLiveAvailability.delete(id));
 pendingLiveAvailability.set(id,task);
 return task;
}

// If the first real SKU is temporarily unavailable, keep the style for sale
// when a different already-reviewed SKU passes the same strict live checks.
const verifiedPreferredVariant=new Map<string,number>();
/** Sort against exactly the shipping-included quoted/verified retail price,
 * NEVER the lower item-only base price previously used here. */
function catalogRetailPrice(p:Product,allInPrices:Record<string,number>):number|null {
 if(p.browseOnly)return browsingPrice(p)?.cents??null;
 const id=p.title==="Personalized Mouse Pad"?71923:
    verifiedPreferredVariant.get(p.title)??firstSaleOption(p);
 if(!id)return null;
 const cents=verifiedCatalogPrices.get(id)??allInPrices[String(id)];
 return Number.isSafeInteger(cents)&&cents>0?cents:null;
}


/** Read-only supplier and checkout check before displaying a merchandise card.
 * A database registration by itself is not authorization to sell a variant. */
function firstSaleOption(product:Product):number|null{
 if(product.title==="Personalized Mouse Pad")return null; // separate live checkout
 if(product.pendingReview)return [...SIMPLE_PROFIT_MAKERS.filter(v=>
    (["Hardcover Journal","Spiral Notebook","Gloss Poster"].includes(v.title)||v.category==="Candles")),
   ...EXPANSION_SELLABLE_OPTIONS,
   ...NEXT_SCREEN_11_CANDIDATES,...FINAL_SIX_OPTIONS,...PHONE_CASE_OPTIONS,
   ...BABY_KIDS_SALE_OPTIONS,
   ...NEW_EIGHT_CANDIDATES.filter(v=>v.title!=="Apron (AOP)"),
  ]
   .find(v=>v.title===product.title)?.variantId??null;
 if(product.specialty)return compactSpecialtyOptions(product.title,
   SPECIALTY_SALE_OPTIONS.filter(v=>v.title===product.title))[0]?.variantId??null;
 const chosen=compactOptions(product)[0];
 const id=variantIds[product.title]?.[product.options.indexOf(chosen)];
 return id&&Number.isSafeInteger(Number(id))?Number(id):null;
}
/** Never infer a purchasable SKU from a style name. Try a few actual
 * approved variants so an unavailable first choice does not erase a style. */
function candidateSaleOptions(product:Product):number[]{
  if(product.title==="Personalized Mouse Pad")return [];
  const ids=product.pendingReview
    ?[...SIMPLE_PROFIT_MAKERS.filter(v=>
       (["Hardcover Journal","Spiral Notebook","Gloss Poster"].includes(v.title)||v.category==="Candles")),
      ...EXPANSION_SELLABLE_OPTIONS,...NEXT_SCREEN_11_CANDIDATES,
       ...FINAL_SIX_OPTIONS,...PHONE_CASE_OPTIONS,...BABY_KIDS_SALE_OPTIONS,
       ...NEW_EIGHT_CANDIDATES.filter(v=>v.title!=="Apron (AOP)"),
       ]
      .filter(v=>v.title===product.title).map(v=>v.variantId)
    :product.specialty
      ?compactSpecialtyOptions(product.title,
         SPECIALTY_SALE_OPTIONS.filter(v=>v.title===product.title))
        .map(v=>v.variantId)
      :product.category==="T-Shirts"
        ?product.options.map((option,i)=>({
          id:Number(variantIds[product.title]?.[i]),option
        })).sort((a,b)=>{
          // The first five live-availability probes must represent common
          // primary sizes/colors, not unverified 2XL+ options. This does
          // NOT limit the size/color selectors customers can browse.
          const score=(v:string)=>{
            const [size,color]=v.split(" / ");
            const sizeOrder=["S","M","L","XL","XS","2XL","3XL","4XL","5XL"];
            const sizeRank=sizeOrder.indexOf(size?.toUpperCase()??"");
            const colorRank=/^Black$/i.test(color??"")?0:
              /^White$/i.test(color??"")?1:
              /^Navy$/i.test(color??"")?2:3;
            return (sizeRank>=0?sizeRank:10)*4+colorRank;
          };
          return score(a.option)-score(b.option);
        }).map(v=>v.id)
        :compactOptions(product).map(option=>
          Number(variantIds[product.title]?.[product.options.indexOf(option)]));
  const preferred=verifiedPreferredVariant.get(product.title);
  return [...new Set([preferred,...ids])].filter(
    (id):id is number=>Number.isSafeInteger(id)&&typeof id==="number"&&id>0
  ).slice(0,5);
}
/** A browsable card never exposes a purchase link before approval. */

type SupplierPublicDetails={
  blueprintId:number;title:string;description:string|null;
  brand?:string;model?:string|null;
  features?:Array<{title:string;details:string}>;
  care?:string[];images?:string[];
};
/** Product details are fetched on explicit View Product click only.
 * Never hold up the 400-product shop while contacting Printify.
 * Unapproved products have NO inferred prices or checkout routes.
 */
function BrowseOnlyProductDetails({product}:{product:Product}){
  const quote=browsingPrice(product);
  const [details,setDetails]=useState<SupplierPublicDetails|null>(null);
  const [loading,setLoading]=useState(true);
  const [selectedImage,setSelectedImage]=useState(0);
  const [readyOptions,setReadyOptions]=useState<Array<{
    variantId:number;option:string;priceCents:number
  }>>([]);
  const [selectedOptionId,setSelectedOptionId]=useState<number|null>(null);
  const [optionsLoading,setOptionsLoading]=useState(false);
  const [selectedLive,setSelectedLive]=useState(false);
  const [selectedOut,setSelectedOut]=useState(false);
  const [selectedLiveLoading,setSelectedLiveLoading]=useState(false);
  useEffect(()=>{
    const id=product.blueprintId;
    const controller=new AbortController();
    setReadyOptions([]);setSelectedOptionId(null);setSelectedLive(false);
    if(!id)return()=>controller.abort();
    setOptionsLoading(true);
    void fetch("/api/expansion-catalog-options?blueprintId="+id,{
      signal:controller.signal,cache:"no-store"
    }).then(r=>r.ok?r.json():null).then(data=>{
      if(controller.signal.aborted||!Array.isArray(data?.options))return;
      const valid=(data.options as Array<{
        variantId:number;option:string;priceCents:number
      }>).filter(p=>Number.isSafeInteger(p.variantId)&&p.variantId>0&&
        Number.isSafeInteger(p.priceCents)&&p.priceCents>=599&&
        p.priceCents%100===99&&typeof p.option==="string");
      // Keep all supplier-quoted options visible. Verifying 20+ options
      // simultaneously rate-limits Printify and hides otherwise eligible
      // products. Confirm only the selected size/color before allowing edit.
      if(!controller.signal.aborted){
        setReadyOptions(valid);
        setSelectedOptionId(valid[0]?.variantId??null);
      }
    }).catch(()=>{/* Never infer a purchasable supplier option. */})
      .finally(()=>{if(!controller.signal.aborted)setOptionsLoading(false);});
    return()=>controller.abort();
  },[product.blueprintId]);
  useEffect(()=>{
    const selected=readyOptions.find(p=>p.variantId===selectedOptionId);
    const controller=new AbortController();
    setSelectedLive(false);setSelectedOut(false);
    if(!selected)return()=>controller.abort();
    setSelectedLiveLoading(true);
    void fetch("/api/merch-availability?variantId="+selected.variantId,{
      signal:controller.signal,cache:"no-store"
    }).then(r=>r.ok?r.json():null).then(data=>{
      if(!controller.signal.aborted&&data?.available===false)setSelectedOut(true);
      if(!controller.signal.aborted)setSelectedLive(
        data?.available===true&&data.variantId===selected.variantId&&
        data.includedBasicUSShipping===true&&
        data.itemPriceCents===selected.priceCents);
    }).catch(()=>{/* An unavailable supplier option cannot be purchased. */})
      .finally(()=>{if(!controller.signal.aborted)setSelectedLiveLoading(false);});
    return()=>controller.abort();
  },[readyOptions,selectedOptionId]);
  useEffect(()=>{
    const id=product.blueprintId;
    const controller=new AbortController();
    setDetails(null);setSelectedImage(0);setLoading(true);
    if(!id){setLoading(false);return()=>controller.abort();}
    void fetch("/api/public-product-details?v=3&blueprintId="+id,{
      cache:"default",signal:controller.signal
    }).then(async r=>{
      if(!r.ok)throw Error("Supplier details unavailable.");
      const record=await r.json() as SupplierPublicDetails;
      if(record.blueprintId!==id)throw Error("Wrong product details.");
      if(!controller.signal.aborted)setDetails(record);
    }).catch(()=>{/* Keep catalog photo; never fabricate specifications. */})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[product.blueprintId]);
  const hiddenPhotos=useContext(HiddenPhotosContext);
  const ownMockups=usePulledMockups(product.blueprintId);
  // Owner 12/27: Hide photo and Make first work on her own mockup photos too.
  const gallery=visiblePhotos([...ownMockups,...skipOwnerHiddenPhoto(product.title,uniquePhotos((details?.images?.length?details.images:product.images).filter(src=>typeof src==="string"&&
    src.startsWith("https://images.printify.com/"))))],hiddenPhotos.keys,firstFor(hiddenPhotos,product.title,product.blueprintId));
  const chosen=Math.min(selectedImage,Math.max(0,gallery.length-1));
  const chosenReady=readyOptions.find(p=>p.variantId===selectedOptionId);
  return <div className="novea-browse-detail">
    <div className="novea-browse-detail-gallery">
      {gallery[chosen]
        ?<img src={gallery[chosen]} alt={customerProductName(product.title)+" supplier product photo "+(chosen+1)}
          loading="lazy"/>
        :<p>Supplier photograph under review.</p>}
      {gallery.length>1&&<div className="novea-browse-detail-thumbs"
        aria-label="Additional supplier product photos">
        {gallery.map((url,i)=><button key={url} type="button"
          onClick={()=>setSelectedImage(i)} aria-pressed={i===chosen}
          aria-label={"Show product photo "+(i+1)}>
          <img src={url} alt="" loading="lazy"/>
        </button>)}
      </div>}
    </div>
    <div className="novea-browse-detail-copy">
      <p className="novea-product-category">{storefrontCategory(product)}</p>
      <h3>{customerProductName(product.title)}</h3>
      {chosenReady?<p className="novea-browse-detail-quote">
        <strong>{"$"+(chosenReady.priceCents/100).toFixed(2)}</strong>
      </p>:quote&&<p className="novea-browse-detail-quote">
        <strong>{"$"+(quote.cents/100).toFixed(2)}</strong>
        <span>Select an available priced option to customize.</span>
      </p>}
      {readyOptions.length>0&&<div style={{display:"grid",gap:9,margin:"14px 0"}}>
        {readyOptions.length>1&&<SplitOptionPicker
          rows={readyOptions.map(p=>({id:String(p.variantId),label:p.option}))}
          value={String(selectedOptionId??"")} fallbackLabel="Choose size, color or option"
          onChange={id=>setSelectedOptionId(Number(id))}/>}
        {selectedLiveLoading&&<p style={{fontSize:13}}>Confirming this supplier option…</p>}
        {selectedOut&&<p role="status" style={{fontSize:13,fontWeight:700,color:"#8d3f56"}}>This size/color isn't available right now. Please choose another.</p>}
        {chosenReady&&product.blueprintId&&!selectedOut&&!selectedLiveLoading&&<Link
          href={"/creative-studio/products/editor?variant="+chosenReady.variantId+
            "&blueprintId="+product.blueprintId}
          className="novea-purchase-link">
          Customize for Free
        </Link>}
        {chosenReady&&product.blueprintId&&!selectedOut&&designForMockup(gallery[chosen])&&<button type="button" className="novea-purchase-link"
          style={{background:"#fff",color:"#652c46",border:"2px solid #652c46"}}
          onClick={async()=>{try{await startWithDesign(designForMockup(gallery[chosen]) as string);}catch{/* open plain */}
            window.location.assign("/creative-studio/products/editor?variant="+chosenReady.variantId+"&blueprintId="+product.blueprintId);}}>
          ✨ Customize this design</button>}
      </div>}
      {optionsLoading&&<p style={{fontSize:13}}>Checking exact U.S. supplier options…</p>}
      {!quote&&!chosenReady&&<p className="novea-browse-detail-quote">Price being researched · not yet orderable.</p>}
      {details?.brand&&details.brand!=="Generic brand"&&
        <p><strong>Brand:</strong> {details.brand}</p>}
      {details?.model&&<p><strong>Model:</strong> {details.model}</p>}
      {loading&&<p role="status">Loading product specifications…</p>}
      {details?.description&&<section>
        <h4>Product details</h4>
        <p style={{whiteSpace:"pre-line"}}>{noAop(details.description)}</p>
      </section>}
      {!!details?.features?.length&&<section>
        <h4>Features</h4>
        <ul>{details.features.map((feature,i)=><li key={i}>
          <strong>{feature.title}</strong>{feature.details?": "+feature.details:""}
        </li>)}</ul>
      </section>}
      {!!details?.care?.length&&<section>
        <h4>Care</h4>
        <ul>{details.care.map((line,i)=><li key={i}>{line}</li>)}</ul>
      </section>}
      {!loading&&!details?.description&&!details?.features?.length&&
        <p>Detailed supplier specifications are not available for this style.</p>}
      {!chosenReady&&<p className="novea-browse-pending">
        {quote?.kind==="public"?"This estimate is based on starting prices. Actual NOVÉA manufacturing and shipping charges may differ. ":""}
        {quote?.kind==="owner"?"The NOVÉA owner cost audit supplied the lowest price for this style, not the full size/color price schedule. ":""}
        NOVÉA will enable customization and checkout only after the exact
        U.S. supplier option, manufacturing cost and finished price are approved.
      </p>}
    </div>
  </div>;
}
/** Owner 1/1: cards open on the lowest price. Only sizes/finishes of the FIRST color or style are
 *  compared, so the picture that shows first never changes. Clothing keeps White / Small first. */
function cheapestFirst<T extends {variantId:number;option:string;priceCents:number}>(rows:T[]):T[]{
 if(rows.length<2)return rows;
 const split=splitOptionColumns(rows.map(v=>({id:String(v.variantId),label:v.option})));
 const cols=split?lookColumns(split):[];
 const sameLook=!split&&(singleColumnKind(rows.map(v=>v.option))==="Size"||rows.every(v=>FINISH_VALUE.test(v.option.trim())));
 const look=(i:number)=>split?split.parts[i].filter((_,c)=>cols[c]).join(" / "):sameLook?"":rows[i].option;
 const first=look(0);
 return rows.map((v,i)=>({v,i,own:look(i)===first?0:1}))
   .sort((a,b)=>a.own-b.own||(a.own===0?a.v.priceCents-b.v.priceCents:0)||a.i-b.i).map(x=>x.v);
}
function BrowseOnlyProductCard({product,onView}:{product:Product;onView:()=>void}){
  const cardDetails=useContext(CardDetailsContext);
 const quote=browsingPrice(product);
 const [optionsRequested,setOptionsRequested]=useState(false);
 const cardRef=useRef<HTMLElement|null>(null);
 useEffect(()=>{const node=cardRef.current;if(!node)return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setOptionsRequested(true);observer.disconnect();}},{rootMargin:"200px"});observer.observe(node);return()=>observer.disconnect();},[]);
 const garment=["Clothing","Kids"].includes(storefrontCategory(product))&&!/\bsocks?\b/i.test(product.title); // Socks sit in Clothing but have no shirt-style preview.
 const [details,setDetails]=useState<SupplierPublicDetails|null>(null);
 const [options,setOptions]=useState<Array<{variantId:number;option:string;priceCents:number;variantPhoto?:string}>>([]);
 const [selected,setSelected]=useState<number|null>(null);
 const [photo,setPhoto]=useState<number|null>(null);
 const [loading,setLoading]=useState(false);
 // Printify photo of each exact option (sample design), when available.
 const [optionPhotosRaw,setOptionPhotos]=useState<Record<string,string>>({});
 const hiddenPhotos=useContext(HiddenPhotosContext);
 const optionPhotos=visibleOptionPhotos(optionPhotosRaw,hiddenPhotos.keys);
 const [photosPending,setPhotosPending]=useState(false);
 // Real product photo first; an option's (sometimes illustrated) preview
 // only takes over once the shopper actually picks an option.
 const [userPicked,setUserPicked]=useState(false);
 useEffect(()=>{
   if(!optionsRequested||!product.blueprintId)return;
   const c=new AbortController();setLoading(true);
   const id=product.blueprintId;
   void Promise.all([
     fetch("/api/public-product-details?v=3&blueprintId="+id,{signal:c.signal}).then(r=>r.ok?r.json():null).catch(()=>null),
     fetch("/api/expansion-catalog-options?blueprintId="+id,{signal:c.signal}).then(r=>r.ok?r.json():null).catch(()=>null),
     fetch("/api/option-photos?blueprintId="+id,{signal:c.signal}).then(r=>r.ok?r.json():null).catch(()=>null)
   ]).then(([d,o,p])=>{
     if(c.signal.aborted)return;
     if(p?.photos&&typeof p.photos==="object")setOptionPhotos(product.title in SKIP_FIRST_PHOTOS?{}:safeOptionPhotos(p.photos));
     setPhotosPending(p?.pending===true);
     if(d?.blueprintId===id)setDetails(d);
     const rows=Array.isArray(o?.options)?o.options.filter((v:{variantId:number;option:string;priceCents:number})=>Number.isSafeInteger(v.variantId)&&typeof v.option==="string"&&Number.isSafeInteger(v.priceCents)&&v.priceCents>0):[];
     setOptions(rows);setSelected(previous=>rows.some(v=>v.variantId===previous)?previous:(garment?rows:cheapestFirst(rows))[0]?.variantId??null);
   }).finally(()=>{if(!c.signal.aborted)setLoading(false)});
   return()=>c.abort();
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[optionsRequested,product.blueprintId]);
 // While NOVÉA makes this product's option photos, check back briefly so
 // the picture starts following the selection without a page reload.
 useEffect(()=>{
   if(!photosPending||!product.blueprintId)return;
   const id=product.blueprintId;let tries=0,active=true;
   const timer=window.setInterval(()=>{
     tries++;
     void fetch("/api/option-photos?blueprintId="+id).then(r=>r.ok?r.json():null).then(p=>{
       if(!active||!p)return;
       if(p.photos&&typeof p.photos==="object")setOptionPhotos(product.title in SKIP_FIRST_PHOTOS?{}:safeOptionPhotos(p.photos));
       if(p.pending!==true)setPhotosPending(false);
     }).catch(()=>{});
     if(tries>=10){window.clearInterval(timer);setPhotosPending(false);}
   },25000);
   return()=>{active=false;window.clearInterval(timer);};
 },[photosPending,product.blueprintId]);
 // Once the real-photo list arrives it replaces the saved photo, which can
 // be one of Printify's flat drawings.
 const ownMockups=usePulledMockups(product.blueprintId);
 const fullGallery=visiblePhotos([...ownMockups,...skipOwnerHiddenPhoto(product.title,uniquePhotos(details?.images?.length?details.images:product.images))],hiddenPhotos.keys,firstFor(hiddenPhotos,product.title,product.blueprintId));
 // Owner 12/22 (Bib Apron): only one option is for sale and its photo was picked
 // from the catalog BY COLOR, so the other catalog photos show colors that
 // can't be bought. Show just the photo of the one that can.
 const soleColorPhoto=options.length===1&&!hiddenPhotos.noColor.has(product.title)?optionPhotos[String(options[0].variantId)]:undefined;
 const gallery=soleColorPhoto&&/\/c-[0-9a-f]{20}\.[a-z]+$/i.test(photoKey(soleColorPhoto))&&!hiddenPhotos.keys.has(photoKey(soleColorPhoto))?[soleColorPhoto]:fullGallery;
 // Hidden photos never show, color photos included (display only).
 const shownOptionPhotos=hiddenPhotos.noColor.has(product.title)?{}:visibleOptionPhotos(optionPhotos,hiddenPhotos.keys);
 // Owner's "Make first" photo is always arrow stop 1 (gallery or color photo).
 // Owner 12/31: with no newer "Make first" pick, her newest Printify design opens first (before the color photo).
 const ownFirstUrl=ownMockups.find(u=>fullGallery.includes(u));
 // Owner 1/1: a design that matches the search beats both.
 const searchPhoto=pulledSearchPhoto(ownMockups.filter(u=>fullGallery.includes(u)),useContext(PulledSearchContext));
 const firstKey=(searchPhoto?photoKey(searchPhoto):undefined)??firstFor(hiddenPhotos,product.title,product.blueprintId)??(ownFirstUrl?photoKey(ownFirstUrl):undefined);
 const firstUrl=firstKey?[...gallery,...Object.values(shownOptionPhotos)].find(u=>photoKey(u)===firstKey):undefined;
 const [copyCodes,setCopyCodes]=useState<Record<string,string>>({});
 const galleryList=gallery.join("|");
 useEffect(()=>{
   let active=true;
   void Promise.all(gallery.map(async u=>{
     try{const b=await crypto.subtle.digest("SHA-1",new TextEncoder().encode(u));
       return [u,[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("").slice(0,20)] as const;}
     catch{return [u,""] as const;}
   })).then(r=>{if(active)setCopyCodes(Object.fromEntries(r));});
   return()=>{active=false;};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[galleryList]);
 const pin=firstUrl?1:0;
 const rest=firstUrl?gallery.filter(u=>photoKey(u)!==firstKey):gallery;
 const chosen=options.find(v=>v.variantId===selected);
 // Ask Printify (through the same check checkout uses) whether the chosen
 // size/color can be made BEFORE the shopper spends time designing it.
 const [badIds,setBadIds]=useState<number[]>([]);
 const [stock,setStock]=useState<{id:number;state:"checking"|"ok"|"out";reason?:string}|null>(null);
 useEffect(()=>{
   if(!chosen)return;
   let active=true;const id=chosen.variantId;
   setStock({id,state:"checking"});
   void checkLiveProductAvailability(id).then(r=>{
     if(!active)return;
     // Only a definite "no" blocks; a network hiccup never does.
     setStock({id,state:r&&r.available===false?"out":"ok",reason:r?.reason});
     // Truly unorderable options leave the dropdown (owner still sees why).
     if(r&&r.available===false&&!ownerBrowser())setBadIds(b=>b.includes(id)?b:[...b,id]);
   });
   return()=>{active=false;};
 },[chosen?.variantId]);
 const stockState=chosen&&stock?.id===chosen.variantId?stock.state:"checking";
 // Open on an option that can actually be ordered: clothing prefers White in
 // Small, then White, then Small; everything else opens on its lowest price.
 const [defaultPicked,setDefaultPicked]=useState(false);
 const [nothingOrderable,setNothingOrderable]=useState(false);
 // Set the moment the shopper touches anything, so the automatic pick never
 // overrides their choice (a ref is read live inside the async loop).
 const touched=useRef(false);
 if(userPicked)touched.current=true;
 // Owner 12/31: the look (color/style) shown when the card opened; a size-only change keeps that photo.
 const startLook=useRef<string|null>(null);
 useEffect(()=>{
   if(defaultPicked||userPicked||options.length<2)return;
   let active=true;
   const parts=(o:string)=>o.split("/").map(x=>x.trim().toLowerCase());
   const isWhite=(o:string)=>parts(o).some(x=>x==="white");
   const isSmall=(o:string)=>parts(o).some(x=>x==="s"||x==="small");
   const rank=(o:string)=>garment?(isWhite(o)&&isSmall(o)?0:isWhite(o)?1:isSmall(o)?2:3):0;
   const order=(garment?[...options]:cheapestFirst(options)).map((v,i)=>({v,i})).sort((a,b)=>rank(a.v.option)-rank(b.v.option)||a.i-b.i)
     .map(x=>x.v).slice(0,8);
   void (async()=>{
     let found=false;
     for(const v of order){
       const r=await checkLiveProductAvailability(v.variantId);
       if(!active||touched.current)return;
       if(!r||r.available!==false){setSelected(v.variantId);found=true;break;}
       setBadIds(b=>b.includes(v.variantId)?b:[...b,v.variantId]);
     }
     if(active&&!found&&order.length)setNothingOrderable(true);
     if(active)setDefaultPicked(true);
   })();
   return()=>{active=false;};
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[options,userPicked,defaultPicked]);
 const cents=chosen?.priceCents??quote?.cents;
 // Owner 12/31 (all products): sizes and finishes look the same, so changing only
 // those never swaps the photo. Only a different color/style gets a new photo.
 const lookSplit=splitOptionColumns(options.map(v=>({id:String(v.variantId),label:v.option})));
 const lookCols=lookSplit?lookColumns(lookSplit):[];
 const sizeOnlyOptions=!lookSplit&&(singleColumnKind(options.map(v=>v.option))==="Size"||options.every(v=>FINISH_VALUE.test(v.option.trim())));
 const lookOf=(v:typeof options[number]):string=>{
   if(sizeOnlyOptions)return "";
   if(!lookSplit)return v.option;
   const i=options.indexOf(v);
   return i<0?v.option:lookSplit.parts[i].filter((_,c)=>lookCols[c]).join(" / ");
 };
 if(chosen&&!userPicked)startLook.current=lookOf(chosen);
 const sameLook=!!chosen&&startLook.current!==null&&lookOf(chosen)===startLook.current;
 const matched=chosen&&!sizeOnlyOptions?photoForSelectedProduct(product.title,chosen.option,gallery):null;
 // Option photos are real product photos (drawings are filtered out), so
 // the picture matches the selected color/style; every size of it shares one photo.
 const optionPhoto=(()=>{
   if(!chosen||sizeOnlyOptions)return undefined;
   const k=lookOf(chosen);
   const twin=shownOptionPhotos[String(chosen.variantId)]?chosen:options.find(o=>lookOf(o)===k&&shownOptionPhotos[String(o.variantId)]);
   const first=options.find(o=>lookOf(o)===k&&shownOptionPhotos[String(o.variantId)]);
   return first?shownOptionPhotos[String(first.variantId)]:twin?shownOptionPhotos[String(twin.variantId)]:undefined;
 })();
 // Only real photos: Printify's own option previews can be flat drawings.
 const exactPhoto=optionPhoto||(matched?.kind==="exact"?matched.url:null);
 // Owner's first photo (or newest design) stays until the shopper picks a different color/style.
 const ownerFirst=!!firstKey&&(!userPicked||sameLook);
 // When options have their own photos, each thumbnail IS an option: tapping
 // it selects that size/shape/color, so the price and label change too.
 // One arrow stop per COLOR/STYLE: different sizes look identical, so
 // repeated sizes are skipped (a 24-size pet hoodie isn't 24 photos).
 const optionThumbs=(()=>{
   const split=splitOptionColumns(options.map(v=>({id:String(v.variantId),label:v.option})));
   const sizesOnly=!split&&singleColumnKind(options.map(v=>v.option))==="Size";
   const finishOnly=!split&&options.every(v=>FINISH_VALUE.test(v.option.trim()));
   const cols=split?lookColumns(split):[];
   const look=(i:number)=>split?split.parts[i].filter((_,c)=>cols[c]).join(" / "):sizesOnly||finishOnly?"":options[i].option;
   const seenUrl=new Set<string>(),seenLook=new Set<string>();
   const keep=options.filter((v,i)=>{
     const url=shownOptionPhotos[String(v.variantId)];
     if(!url||seenUrl.has(url))return false;
     const k=look(i);
     if(seenLook.has(k))return false;
     seenUrl.add(url);seenLook.add(k);return true;});
   // When only sizes differ, browse the regular product photos instead.
   return keep.length>1?keep:[];
 })();
 // Owner 12/22: the first arrow stop (color photo) must not repeat as the next
 // stop, or "next" looks stuck. Drop that same photo from the photos after it.
 const stopKey=(optionThumbs.length||(exactPhoto&&!rest.includes(exactPhoto)))&&exactPhoto?photoKey(exactPhoto):null;
 // A color photo can be NOVÉA's stored copy of a regular photo (its file name is
 // a code made from the original's address), so skip that original too.
 const copyCode=stopKey?stopKey.split("/").pop()?.replace(/^c-/,"").replace(/\.[a-z]+$/,""):null;
 const steps=(optionThumbs.length||copyCode)&&stopKey?rest.filter(u=>photoKey(u)!==stopKey&&!(copyCode&&copyCodes[u]===copyCode)):rest;
 // -2 = the chosen color/style photo, picked with the arrows (owner 12/22: with a
 // "Make first" photo, null meant "start over" and the next arrow never moved).
 const shownPhoto=photo===-1?firstUrl:photo===-2?(exactPhoto||gallery[0]):photo===null?(ownerFirst&&firstUrl?firstUrl:(exactPhoto||gallery[0])):steps[photo];
 const selectedPhotoUrl=chosen?shownOptionPhotos[String(chosen.variantId)]:undefined;
 // Nothing can be ordered: shoppers don't see the card (owner still does).
 if(nothingOrderable&&!ownerBrowser())return null;
 return <SharedCatalogCard cardRef={cardRef}>
   <div style={{position:"relative"}}>
   {ownerBrowser()&&shownPhoto&&<button type="button" title="Owner only: hide this photo from shoppers"
     onClick={async e=>{e.stopPropagation();
       if(!window.confirm("Hide this photo from the shop?\n\nOnly the picture is hidden. The product, its price and options don't change, and you can bring it back from the admin page."))return;
       try{await hiddenPhotos.hide(shownPhoto,product.title);setPhoto(null);}
       catch(err){window.alert(err instanceof Error?err.message:"Could not hide the photo.");}}}
     style={{position:"absolute",top:6,left:6,zIndex:4,fontSize:11,fontWeight:700,padding:"4px 8px",borderRadius:12,
       border:"1px solid #652c46",background:"rgba(255,255,255,.95)",color:"#652c46",cursor:"pointer"}}>Hide photo</button>}
   {ownerBrowser()&&shownPhoto&&<button type="button" title="Owner only: show this photo first"
     onClick={async e=>{e.stopPropagation();
       if(!window.confirm("Make this the first photo for "+product.title+"?\n\nOnly the photo order changes. The product, its price and options don't change."))return;
       try{await hiddenPhotos.makeFirst(shownPhoto,product.title);setPhoto(null);window.alert("Done. This photo is now first.");}
       catch(err){window.alert(err instanceof Error?err.message:"Could not save.");}}}
     style={{position:"absolute",top:6,right:6,zIndex:4,fontSize:11,fontWeight:700,padding:"4px 8px",borderRadius:12,
       border:"1px solid #2F5E3B",background:"rgba(255,255,255,.95)",color:"#2F5E3B",cursor:"pointer"}}>Make first</button>}
   {ownerBrowser()&&(Object.keys(optionPhotos).length>0||hiddenPhotos.noColor.has(product.title))&&<button type="button"
     title="Owner only: turn the per-color photos on or off for this product"
     onClick={async e=>{e.stopPropagation();const off=!hiddenPhotos.noColor.has(product.title);
       if(!window.confirm(off?"Turn OFF color photos for "+product.title+"?\n\nThe card will show only the product's regular photos. Only the photos change; the product, price and options don't.":"Turn color photos back ON for "+product.title+"?"))return;
       try{await hiddenPhotos.setColorPhotos(product.title,!off);setPhoto(null);}
       catch(err){window.alert(err instanceof Error?err.message:"Could not save.");}}}
     style={{position:"absolute",bottom:6,left:6,zIndex:4,fontSize:11,fontWeight:700,padding:"4px 8px",borderRadius:12,
       border:"1px solid #8a5a00",background:"rgba(255,255,255,.95)",color:"#8a5a00",cursor:"pointer"}}>
     {hiddenPhotos.noColor.has(product.title)?"Color photos: OFF":"Color photos: ON"}</button>}
   {ownerBrowser()&&product.blueprintId!=null&&<button type="button" title="Owner only: hide this whole product from the shop"
     onClick={async e=>{e.stopPropagation();const btn=e.currentTarget;
       if(!window.confirm("Hide "+product.title+" from the shop?\n\nNothing is deleted. Its prices and photos stay saved, and you can show it again from NOVÉA Management."))return;
       try{const {data}=await supabase.auth.getSession();const token=data.session?.access_token;
         if(!token)throw new Error("Sign in to NOVÉA Management first, then come back to the shop.");
         const r=await fetch("/api/hidden-photos",{method:"POST",cache:"no-store",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
           body:JSON.stringify({action:"hideProduct",id:product.blueprintId,title:product.title})});
         if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(String((j as {error?:string}).error??"Could not hide."));}
         btn.textContent="Hidden ✓";btn.disabled=true;
         window.alert("Hidden. Refresh the shop to see it gone (can take up to a minute).");}
       catch(err){window.alert(err instanceof Error?err.message:"Could not hide.");}}}
     style={{position:"absolute",top:36,left:6,zIndex:4,fontSize:11,fontWeight:700,padding:"4px 8px",borderRadius:12,
       border:"1px solid #8a1f3d",background:"rgba(255,255,255,.95)",color:"#8a1f3d",cursor:"pointer"}}>Hide product</button>}
   <button className="novea-specialty-image" style={{position:"relative",height:190,width:"100%",borderRadius:10,overflow:"hidden",padding:0,border:0,background:"#f5f2ee"}} type="button" onClick={()=>onView()}>
     {garment&&chosen&&photo===null?<PrintifyShirtPreview key={chosen.variantId} name={product.title} option={chosen.option} variantId={chosen.variantId} fallbackPhoto={shownPhoto??null} exactColorPhoto={!!exactPhoto}/>:shownPhoto&&<img src={shownPhoto} loading="lazy" alt={customerProductName(product.title)} style={{width:"100%",height:"100%",objectFit:"contain"}}/>}
   </button>
   {(()=>{
     // Arrow stops: ONE photo for the chosen color/style (the dropdown picks
     // the color), then the product's other photos (owner, 12/21).
     const split=splitOptionColumns(options.map(v=>({id:String(v.variantId),label:v.option})));
     const sizesOnly=!split&&singleColumnKind(options.map(v=>v.option))==="Size";
     const finishOnly=!split&&options.every(v=>FINISH_VALUE.test(v.option.trim()));
     const cols=split?lookColumns(split):[];
     const lookOf=(o:string)=>split?o.split(" / ").map(x=>x.trim()).filter((_,c)=>cols[c]).join("/"):sizesOnly||finishOnly?"":o;
     const sizeOf=(o:string)=>split?o.split(" / ").map(x=>x.trim()).filter((_,c)=>split.names[c]?.startsWith("Size")).join("/"):"";
     // Owner 12/28: her "Make first" photo was also the color photo, so the
     // same picture showed twice (and hiding one hid both). Show it once.
     const colorStops=optionThumbs.length&&!(firstUrl&&exactPhoto&&photoKey(exactPhoto)===firstKey)?1:0;
     const lead=colorStops===0&&exactPhoto&&!rest.includes(exactPhoto)&&photoKey(exactPhoto)!==firstKey?1:0;
     const count=pin+colorStops+lead+steps.length;
     const index=photo===-1||(photo===null&&ownerFirst&&firstUrl)?0:photo===-2?pin:photo!==null?pin+colorStops+lead+photo:
       pin+(colorStops?0:lead?0:Math.max(0,steps.indexOf(shownPhoto??"")));
     return <PhotoArrows count={count} index={index} onPick={k=>{
       if(k<pin){setPhoto(-1);return;}
       const i=k-pin;
       if(i<colorStops+lead)setPhoto(colorStops+lead?-2:null);
       else setPhoto(i-colorStops-lead);
     }}/>;
   })()}
   </div>
   {chosen&&!exactPhoto&&options.length>1&&<p style={{fontSize:11,margin:"4px 0",color:"#604F55"}}>Photo shows one available color or style. You'll get the option you choose.</p>}

   <h3 className="novea-card-title">{customerProductName(product.title)}</h3>
   
   
   {loading&&options.length===0&&<p role="status" style={{fontSize:12}}>Loading options…</p>}
   {options.length>1&&<SplitOptionPicker rows={options.filter(v=>!badIds.includes(v.variantId)||v.variantId===selected).map(v=>({id:String(v.variantId),label:v.option}))}
     value={String(selected??"")} fallbackLabel={garment?"Size / Color":"Size / Style"}
     onChange={id=>{setSelected(Number(id));setPhoto(null);setUserPicked(true);}}/>}
   {cardDetails}
   <div className="novea-card-purchase"><p className="novea-specialty-price">{cents?"$"+(cents/100).toFixed(2):"Price temporarily unavailable"}</p>
   {cents&&<><p style={{fontSize:12,fontWeight:700,margin:"4px 0"}}>Finished personalized product · No design fee</p><UsaBadge blueprintId={product.blueprintId}/>{/\brugs?\b/i.test(product.title)&&<p style={{fontSize:12,margin:"2px 0 0",color:"#652C46"}}>Shipping added at checkout</p>}</>}
   {chosen&&stockState==="out"?<>
       <p role="status" style={{fontSize:13,fontWeight:700,color:"#8d3f56",margin:"4px 0"}}>This size/color isn't available right now. Please choose another.</p>
       {ownerBrowser()&&<p style={{fontSize:11,color:"#777",margin:"0 0 4px"}}>Owner note: {({printify_changed_this_option:"Printify changed this option (print size or it's gone)",printify_cost_went_up:"Printify's cost went up, so profit would be under $5",printify_price_template_issue:"Printify price template problem",couldnt_reach_printify:"Couldn't reach Printify right now (try again later)"} as Record<string,string>)[stock?.reason??""]??stock?.reason??"unknown"}</p>}
       <button type="button" className="novea-purchase-link" disabled style={{opacity:.5,cursor:"not-allowed"}}>Customize for Free</button></>
     :chosen&&stockState==="checking"?<button type="button" className="novea-purchase-link" disabled style={{opacity:.7,cursor:"wait"}}>Checking availability…</button>
     :chosen&&designForMockup(shownPhoto)?<button type="button" className="novea-purchase-link" onClick={async()=>{
       // Owner 12/27: showing her mockup photo → start with that design.
       try{await startWithDesign(designForMockup(shownPhoto) as string);}catch{/* open plain */}
       window.location.assign("/creative-studio/products/editor?variant="+chosen.variantId+"&blueprintId="+product.blueprintId);}}>✨ Customize this design</button>
     :chosen?<Link className="novea-purchase-link" href={"/creative-studio/products/editor?variant="+chosen.variantId+"&blueprintId="+product.blueprintId}>Customize for Free</Link>:<button type="button" className="novea-purchase-link" onClick={()=>{setOptionsRequested(true);onView();}}>Customize for Free</button>}
 </div></SharedCatalogCard>;
}
/** Only NOVÉA's own public option-photo storage URLs are shown. */
/** One entry per photo: Printify serves the same photo at several addresses
 * (/api/catalog/ID?s=520, /ID…); its 24-character ID identifies it. */
/** True on the owner's own browsers (marked when Management is opened). */
/** Owner 12/24: the most giftable items lead the shop, in this order. */
const GIFT_FIRST=[/\bmugs?\b/i,/ornaments?\b/i,/blanket/i,/puzzle/i,/candle/i,/\bpet\b|\bdog\b/i,/\bbaby\b|onesie|bodysuit/i,/pillow/i,/tote/i,/tumbler|water bottle/i];
function giftRank(title:string){
  if(/\brugs?\b|\(aop\)/i.test(title))return GIFT_FIRST.length;
  const i=GIFT_FIRST.findIndex(re=>re.test(title));
  return i<0?GIFT_FIRST.length:i;
}
function ownerBrowser(){try{return localStorage.getItem("novea-owner-browser")==="1";}catch{return false;}}
function uniquePhotos(list:readonly string[]):string[]{
  const seen=new Set<string>();
  return list.filter(src=>{
    if(!src)return false;
    const key=src.match(/[0-9a-f]{24}/i)?.[0]?.toLowerCase()??src;
    if(seen.has(key))return false;seen.add(key);return true;
  });
}
function safeOptionPhotos(raw:unknown):Record<string,string>{
 const safe:Record<string,string>={};
 if(!raw||typeof raw!=="object")return safe;
 for(const [k,v] of Object.entries(raw as Record<string,unknown>))
   if(/^\d+$/.test(k)&&typeof v==="string"&&
     /^https:\/\/[a-z0-9.-]+\/storage\/v1\/object\/public\/novea-option-photos\//.test(v))safe[k]=v;
 return safe;
}
/** Customer product listings must never depend on a Printify response
 * just to appear. Product components and checkout retain separate
 * approved-SKU and financial validation before any purchase.
 */
/** Supplier description as plain paragraphs (supplier text may carry HTML). */
function descriptionParagraphs(rawIn:string|undefined):string[]{
  const raw=rawIn?noAop(rawIn):rawIn;
  if(!raw)return [];
  const text=raw.replace(/<\s*br\s*\/?>/gi,"\n").replace(/<\/(?:p|li|div|h[1-6])>/gi,"\n\n")
    .replace(/<li[^>]*>/gi,"• ").replace(/<[^>]+>/g,"")
    .replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,"\"").replace(/&#0?39;|&apos;/g,"'")
    .replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&rsquo;/g,"’").replace(/&ldquo;|&rdquo;/g,"\"");
  return text.split(/\n\s*\n/).map(s=>s.replace(/\s+/g," ").trim()).filter(s=>s.length>1);
}
/** "Product details ▾" under every product card (owner, 12/18: buyable
 * products showed no description). Loads the supplier's description,
 * features and care only when a shopper opens it. */
function ProductDetailsDropdown({text,blueprintId}:{text?:string;blueprintId?:number}){
  const own=descriptionParagraphs(text);
  const [loaded,setLoaded]=useState<null|"loading"|"none"|{
    paragraphs:string[];features:Array<{title:string;details:string}>;care:string[]}>(null);
  if(!blueprintId&&own.join(" ").length<20)return null;
  function load(){
    if(loaded||!blueprintId)return;
    setLoaded("loading");
    fetch("/api/public-product-details?text=1&blueprintId="+blueprintId)
      .then(r=>r.ok?r.json():null)
      .then((d:{description?:string|null;features?:Array<{title:string;details:string}>;care?:string[]}|null)=>{
        const paragraphs=descriptionParagraphs(d?.description??"");
        const features=Array.isArray(d?.features)?d!.features.filter(f=>f?.title):[];
        const care=Array.isArray(d?.care)?d!.care.filter(Boolean):[];
        setLoaded(paragraphs.length||features.length||care.length?{paragraphs,features,care}:"none");
      }).catch(()=>setLoaded("none"));
  }
  const body=loaded&&typeof loaded==="object"?loaded:null;
  const paragraphs=body?.paragraphs.length?body.paragraphs:own;
  return <details className="novea-product-details"
    onToggle={e=>{if((e.currentTarget as HTMLDetailsElement).open)load();}}>
    <summary>Product details <span aria-hidden="true">▾</span></summary>
    <div className="novea-product-details-panel">
      {loaded==="loading"&&!own.length&&<p>Loading details…</p>}
      {paragraphs.map((s,i)=><p key={i}>{s}</p>)}
      {body&&body.features.length>0&&<ul>{body.features.map((f,i)=>
        <li key={i}><b>{f.title}</b>{f.details?": "+f.details:""}</li>)}</ul>}
      {body&&body.care.length>0&&<p><b>Care:</b> {body.care.join(" · ")}</p>}
      {loaded==="none"&&!own.length&&<p>Details aren't available right now. Questions? Email noveaprintables@gmail.com.</p>}
    </div>
  </details>;
}
/** Supplier photos the owner asked to drop from the start of a product's
 * photos (they show almost nothing: a clear ornament or blank sticker on
 * white, a template drawing). Keyed by product name → how many to skip.
 * At least one photo always stays. Every product listed here (even with 0)
 * also skips its per-option photos, which for them are blank templates. */
const SKIP_FIRST_PHOTOS:Record<string,number>={
  "Custom Cut Acrylic Ornament":1,   // 12/18
  "Die-Cut Magnets":1,               // fridge shot, 12/18
  "Custom Shape Magnets":1,          // blank white square, 12/18
  "Die-Cut Vinyl Stickers":1,        // laptop with no sticker, 12/18
  "Holographic Die-Cut Stickers":1,  // skateboard with no sticker, 12/18
  "Custom Shaped Ornament":1,        // ribbon only, 12/18
  "Frosted Acrylic Ornament":2,      // template drawing + blank, 12/18
  "Ribbon":1,                        // white ribbon on white, 12/18
  "Acrylic Keychain":0,              // only its blank template option photos, 12/18
  "Holographic Makeup Bag":0,         // template option photos, 12/18
  "Custom Cut Standee":2,            // clear base shots, 12/18
  "Frosted Glass Coffee Mug, 11oz":1, // print template drawing, 12/18
};
function skipOwnerHiddenPhoto(title:string,photos:string[]):string[]{
  const n=Math.min(SKIP_FIRST_PHOTOS[title]??0,photos.length-1);
  return n>0?photos.slice(n):photos;
}
/** Paper/print finishes (Matte, Glossy…) don't change how a supplier photo
 * looks, so — like sizes — they never get their own photo stop (owner, 12/18). */
const FINISH_VALUE=/^(?:matte|glossy|gloss|satin|luster|lustre|semi[- ]?gloss(?:y)?|metallic|pearl|silk|velvet|archival|uncoated|coated|holographic|transparent|clear|white vinyl|clear vinyl|holographic vinyl)(?:\s+(?:paper|finish|photo paper|vinyl))?$/i;
/** Which split columns change the look: not sizes, not finish-only columns. */
function lookColumns(split:{names:string[];parts:string[][]}):boolean[]{
  return split.names.map((name,c)=>!name.startsWith("Size")&&
    !split.parts.every(row=>FINISH_VALUE.test((row[c]??"").trim())));
}
function VerifiedCatalogCard({children}:{children:React.ReactNode}){
  return <div className="novea-product-grid-item" data-listing-status="visible">{children}</div>;
}
function normalizeCatalogSearch(value:string){
 return value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
}
function matchesCatalogSearch(p:Product,query:string){
 const normalized=simplerSearch(query);
 if(normalized==="art")return storefrontCategory(p)==="Art";
 const aliases=[[/\b(?:tee|shirt|t shirt|tshirt)\b/,"tee tees shirt shirts tshirt tshirts clothing"],[/\b(?:mug|cup|tumbler)\b/,"coffee cup cups mug mugs drinkware"],[/\b(?:tote|bag)\b/,"tote totes bag bags"],[/\b(?:phone|iphone|samsung|galaxy)\b/,"phone mobile cellphone"],[/\b(?:puzzle|jigsaw)\b/,"puzzle puzzles jigsaw games"],[/\b(?:hoodie|sweatshirt)\b/,"hoodie hoodies sweatshirt sweatshirts"],[/\b(?:ornament|bauble)\b/,"ornament ornaments christmas bauble"],
   // Everyday words shoppers type → the products they mean.
   [/\b(?:tote|bag|backpack|duffel|cinch)\b/,"groceries grocery shopping market beach carry school gym travel"],
   [/\b(?:mug|cup|tumbler|bottle|flask|stein)\b/,"coffee tea drink drinks water beer wine hot cold"],
   [/\b(?:pet|dog|cat|collar|leash|bandana)\b/,"dog dogs cat cats pet pets puppy kitten"],
   [/\b(?:baby|infant|toddler|kids?|youth|onesie|bodysuit)\b/,"baby babies kid kids child children toddler newborn"],
   [/\b(?:poster|canvas|print|tapestry|acrylic|frame)\b/,"wall art decor picture photo"],
   [/\b(?:pillow|blanket|towel|rug|mat|curtain)\b/,"home decor cozy bedroom living room"],
   [/\b(?:apron|cutting board|tray|placemat|napkin|towel)\b/,"kitchen cooking baking grill bbq"],
   [/\b(?:journal|notebook|card|sticker)\b/,"school office writing notes paper"],
   [/\b(?:cap|hat|beanie|visor|trucker)\b/,"hat hats cap caps head"],
   [/\b(?:case|mouse|laptop|airpod|phone)\b/,"tech phone computer desk"],
   [/\b(?:candle)\b/,"candle candles scent scented relax"],
   // Owner 12/23: "shoe"/"shoes" found nothing; sneakers and clogs did.
   [/\b(?:sneakers?|shoes?|clogs?|slides?|flip flops?|sandals?|slippers?|boots?|high tops?|loafers?|footwear)\b/,"shoe shoes footwear sneaker sneakers"],
   [/\b(?:hoodies?|sweatshirts?|crewnecks?|tank tops?|tanks?|jackets?|pullovers?|polos?|jerseys?|leggings|joggers|sweatpants|shorts|pajamas?|socks?)\b/,"clothing clothes apparel"],
   // Owner 12/24: everyday words for jewelry and more.
   [/\b(?:necklaces?|bracelets?|earrings?|charms?|pendants?|rings?|anklets?|lockets?|chokers?|bangles?|cuffs?|dog tags?)\b/,"jewelry jewellery jewel jewels accessory accessories"],
   [/\b(?:hoodies?|sweatshirts?|crewnecks?|pullovers?|quarter zip)\b/,"sweater sweaters jumper"],
   [/\b(?:pouch|pouches|wallets?|purses?|clutch|makeup bag|cosmetic|toiletry|fanny pack|crossbody|bags?)\b/,"purse purses handbag handbags wallet"],
   [/\b(?:keychains?|keyrings?|key chains?|key ring)\b/,"keychain keychains key chain accessory"],
   [/\b(?:ornaments?)\b/,"christmas holiday tree decoration xmas"],
   [/\b(?:magnets?)\b/,"fridge refrigerator"],
   [/\b(?:stickers?|decals?)\b/,"sticker stickers decal decals laptop car"],
   [/\b(?:puzzles?|games?|playing cards)\b/,"game games toy toys family"],
   [/\b(?:blankets?|throws?|quilts?|comforters?|duvets?|sheets?|pillowcases?)\b/,"bedding bed blanket throw"],
   [/\b(?:bottles?|tumblers?|flasks?|thermos)\b/,"water bottle drinkware"],
   [/\b(?:calendars?|planners?|notebooks?|journals?)\b/,"stationery planner"],
   [/\b(?:caps?|hats?|beanies?|visors?|bucket)\b/,"hat hats cap caps beanie"],
   [/\b(?:aprons?)\b/,"apron aprons cooking"],
   [/\b(?:shirts?|tees?|tops?|blouses?)\b/,"top tops"] ] as const;
 let hay=normalizeCatalogSearch([customerProductName(p.title),customerProductName(p.title)===p.title.replace(/\bWindow\s+(?=Tie[- ]?Dye)/i,"")?"":p.title,storefrontCategory(p),p.category,p.brand??"",...p.options].join(" "));
 for(const [pattern,words] of aliases)if(pattern.test(hay))hay+=" "+words;
 // Owner 1/1: jewelry shows for Valentine searches.
 if(storefrontCategory(p)==="Jewelry")hay+=" valentine";
 // Owner 12/28: "pet" found "comPETitor". Words must START with what was typed.
 const words=hay.split(/\s+/).filter(Boolean);
 const has=(t:string)=>words.some(w=>w.startsWith(t));
 return normalized.split(/\s+/).filter(Boolean).every(term=>has(term)|| (term.length>3&&term.endsWith("s")&&has(term.slice(0,-1))));
}
export default function KeepsakeProducts() {
 const [category,setCategory]=useState("All");
 const [searchQuery,setSearchQuery]=useState("");
 const [narrow,setNarrow]=useState(false);
 const [isOwnerView,setIsOwnerView]=useState(false);
 useEffect(()=>{setIsOwnerView(ownerBrowser());},[]);
 useEffect(()=>{setNarrow(window.matchMedia("(max-width:700px)").matches);},[]);
 // Owner 12/28: products with her own designs also match the design's name (e.g. "valentine").
 const pulledDesigns=usePulledDesigns();
 const searchedDesigns=searchQuery.trim()?pulledDesigns.filter(d=>pulledMatch(pulledNames(d),searchQuery)):[];
 const searchedBlueprints=new Set(searchedDesigns.map(d=>d.blueprintId));
 const designMatch=(p:Product)=>!!p.blueprintId&&searchedBlueprints.has(p.blueprintId);
 const [sortOrder,setSortOrder]=useState<CatalogSort>(DEFAULT_SORT);
 const [sortPicked,setSortPicked]=useState(false);
 const [priceFilter,setPriceFilter]=useState<PriceFilter>("all");
 const [perPage,setPerPage]=useState<PageSize>(24); // owner 12/22: fewer pages
 const [page,setPage]=useState(1);
 const [retailPrices,setRetailPrices]=useState<Record<string,number>>({});
 const [priceStatus,setPriceStatus]=useState<"idle"|"loading"|"ready"|"error">("idle");
 const [priceRetry,setPriceRetry]=useState(0);
 const [viewingProduct,setViewingProduct]=useState<Product|null>(null);
 const [fromStudio,setFromStudio]=useState(false);
 const [designMoved,setDesignMoved]=useState(false);
 // Only publicly sanitized style and retail proposal data; no private costs.
 const [ownerCatalog,setOwnerCatalog]=useState<Array<{
   blueprintId:number;title:string;category:string;brand:string;image:string;
   priceFromCents:number|null;quotedOptions:number
 }>>([]);
 const [serverHidden,setServerHidden]=useState<number[]>([]);
 const extraStyles=NOV_PUBLIC_288_STYLES.filter(p=>!isHiddenProduct(p.blueprintId)&&!isHiddenTitle(p.title)&&!serverHidden.includes(p.blueprintId));
 useEffect(()=>{
   const controller=new AbortController();
   const fetchPrices=()=>{
     void fetch("/api/expansion-catalog",{
       signal:controller.signal,cache:"no-store"
     }).then(response=>response.ok?response.json():null).then(data=>{
       if(controller.signal.aborted||!data?.available||!Array.isArray(data.items))return;
       if(Array.isArray(data.hiddenIds))setServerHidden(data.hiddenIds.filter((x:unknown)=>Number.isSafeInteger(x)));
       const items=data.items.filter((p:Record<string,unknown>)=>
         Number.isSafeInteger(p.blueprintId)&&typeof p.title==="string"&&
         typeof p.category==="string"&&typeof p.image==="string"&&
         (p.priceFromCents===null||Number.isSafeInteger(p.priceFromCents)));
       setOwnerCatalog(items);
     }).catch(()=>{/* Keep all fixed catalog styles when records are unavailable. */});
   };
   fetchPrices();
   window.addEventListener("novea-owner-pricing-synced",fetchPrices);
   return()=>{
     controller.abort();
     window.removeEventListener("novea-owner-pricing-synced",fetchPrices);
   };
 },[]);
 const [showBackToTop,setShowBackToTop]=useState(false);
 useEffect(()=>{
   const onScroll=()=>setShowBackToTop(window.scrollY>500);
   onScroll();
   window.addEventListener("scroll",onScroll,{passive:true});
   return()=>window.removeEventListener("scroll",onScroll);
 },[]);
 useEffect(()=>{
   if(!viewingProduct)return;
   function closeOnEscape(event:KeyboardEvent){if(event.key==="Escape")setViewingProduct(null);}
   document.addEventListener("keydown",closeOnEscape);
   const previousOverflow=document.body.style.overflow;
   document.body.style.overflow="hidden";
   return ()=>{document.removeEventListener("keydown",closeOnEscape);document.body.style.overflow=previousOverflow;};
 },[viewingProduct]);
 const needRetailPrices=sortOrder==="price-low"||sortOrder==="price-high"||priceFilter!=="all";
 // Price sorting is not displayed until the full across-page price index
 // has loaded. Otherwise a $11.99 product can appear after $18.99.
 useEffect(()=>{
   if(!needRetailPrices)return;
   const controller=new AbortController();
   let active=true;
   setPriceStatus("loading");
   async function loadShippingIncludedPrices(){
     try{
       const response=await fetch("/api/catalog-retail-prices",{
         cache:"no-store",signal:controller.signal,
       });
       if(!response.ok)throw new Error("Retail prices unavailable");
       const result=await response.json();
       if(!result||typeof result.prices!=="object"||!result.prices)
         throw new Error("Retail prices unavailable");
       const prices:Record<string,number>={};
       for(const [id,value] of Object.entries(result.prices as Record<string,unknown>)){
         if(/^\d+$/.test(id)&&Number.isSafeInteger(value)&&
           typeof value==="number"&&value>0)prices[id]=value;
       }
       // Load fixed, approved NOVÉA prices without contacting Printify.
       // A shopper sorting prices must not initiate hundreds of catalog checks.
       if(active){
         for(const [id,cents] of verifiedCatalogPrices)prices[String(id)]=cents;
         setRetailPrices(prices);
         setPriceStatus("ready");
       }
     }catch{
       if(active)setPriceStatus("error");
     }
   }
   void loadShippingIncludedPrices();
   return()=>{active=false;controller.abort();};
 },[needRetailPrices,priceRetry]);
 // All 288 additional styles appear in the same categories and pagination
 // as existing products. Supplier checks never remove a product listing.
 // Keep the existing medium/large tote as the owner's one grouped tile.
 const ownerQuotedByBlueprint=new Map(ownerCatalog.map(p=>[p.blueprintId,p]));
 const originalBlueprints=new Set(extraStyles.map(p=>p.blueprintId));
 // Never auto-remove any original listing when supplier selection changes.
 const retiredUnpricedBlueprints=new Set<number>([993,11385,1522,1618,785,830,1666,1619,5378,952,535,11388,894,1613,974,5657,1658,1045,1301,1011,1667,1481,1620,994,764,857,1434,1140,1117,771,2736,713,1130,1025,1628,1218,968,917,1676,1352,494,1361,1239,493,1125,442,986,441,12578,2021,1194,1303,618,2031,1683,1092,475,554,1685,67,1494,895,965,1191,1625,1185,1033,1017,1067]);
 const browseAdditions:Product[]=extraStyles.filter(p=>!retiredUnpricedBlueprints.has(p.blueprintId)).map(p=>{
   const quoted=ownerQuotedByBlueprint.get(p.blueprintId);
   return {
     category:p.category,title:p.title,brand:p.brand,images:[p.image],
     blueprintId:p.blueprintId,options:[],browseOnly:true,
     ownerQuotedPriceCents:quoted?.priceFromCents??undefined,
     ownerQuotedOptions:quoted?.quotedOptions,
     description:"Personalize this product with your own artwork."
   };
 });
 function replacementShopCategory(title:string):string{
  const name=title.toLowerCase();
  if(/kids|youth|baby|lovey/.test(name))return "Kids";
  if(/poster/.test(name))return "Art";
  if(/calendar|stationery|journal|notebook|card(?! holder)/.test(name))return "Stationery";
  if(/backpack|duffel|tote|cinch/.test(name))return "Bags";
  if(/candle/.test(name))return "Candles";
  if(/pillow/.test(name))return "Home";
  if(/\b(?:shorts?|hoodie|tee|t-shirt|shirt|polo|fleece|jacket|vest|jersey|rugby|pullover|henley|crew|sweater)\b/.test(name))return "Clothing";
  if(/\b(?:phone|cases?|airpods?|laptop|mouse|tablet)\b/.test(name))return "Tech";
  if(/sticker|decal|bracelet|charm|\bcaps?\b|\bhats?\b/.test(name))return "Accessories";
  return "Home";
}
// An older product that moved onto the newer system stays in the SAME
// shop category it was always in.
const olderCardCategory=new Map<number,string>();
for(const p of publishedProducts){
  const id=p.blueprintId??LEGACY_BLUEPRINT_BY_TITLE[p.title];
  if(typeof id==="number"&&!olderCardCategory.has(id))olderCardCategory.set(id,p.category);
}
// Include replacement supplier products in the same shop, no separate page.
 const syncedReplacementNames=new Set(ownerCatalog
   .filter(p=>!originalBlueprints.has(p.blueprintId))
   .map(p=>p.title.trim().toLocaleLowerCase("en-US")));
 const confirmedReplacementAdditions:Product[]=ownerCatalog
   .filter(p=>!originalBlueprints.has(p.blueprintId))
   .map(p=>({
     category:olderCardCategory.get(p.blueprintId)??replacementShopCategory(p.title),title:p.title,brand:p.brand,
     images:p.image?[p.image]:[],blueprintId:p.blueprintId,
     options:[],browseOnly:true,
     ownerQuotedPriceCents:p.priceFromCents??undefined,
     ownerQuotedOptions:p.quotedOptions,
     description:"Personalize this product with your own artwork."
   }));
 // Publicly show all 63 *named* owner-quoted replacement prices immediately,
 // even before the browser's exact Printify IDs are synchronized. Do not make
 // up blueprint IDs or unrelated supplier photos. Replace these fallback cards
 // once real catalog metadata reaches NOVÉA's production endpoint.
 const awaitingMetadata:Product[]=NOV_OWNER_AUDIT_UNMATCHED
   .filter(p=>!syncedReplacementNames.has(p.title.trim().toLocaleLowerCase("en-US")))
   .map(p=>({
     category:replacementShopCategory(p.title),title:p.title,
     images:[],options:[],browseOnly:true,
     ownerQuotedPriceCents:p.retailCents,ownerQuotedOptions:p.quotedSkuCount,
     description:"Owner-audited, basic U.S.-shipping-included fixed-price proposal. Supplier photo and exact selectable options remain pending."
   }));
 // When an older one-option card and a newer full-color card are the SAME
 // Printify item, show only the newer card (all sizes/colors, same layout).
 const newerSellable=new Set(ownerCatalog.map(p=>p.blueprintId));
 const hasNewerTwin=(p:Product)=>{
   const id=p.blueprintId??LEGACY_BLUEPRINT_BY_TITLE[p.title];
   return typeof id==="number"&&newerSellable.has(id);
 };
 const catalogDisplayProducts:Product[]=[
   ...publishedProducts.filter(p=>p.title!=="Large Cotton Canvas Tote"&&!hasNewerTwin(p)),
   ...browseAdditions,...confirmedReplacementAdditions
 ];
 const organizedCategories=categorySequence.filter(c=>
   catalogDisplayProducts.some(p=>storefrontCategory(p)===c));
 // Counts match what shoppers can actually see (hidden products excluded).
 // Owner 12/22: older cards are matched by their Printify item number too.
 const hiddenId=(p:Product)=>{const id=p.blueprintId??LEGACY_BLUEPRINT_BY_TITLE[p.title];return typeof id==="number"&&serverHidden.includes(id);};
 const shownCatalog=catalogDisplayProducts.filter(p=>!hiddenId(p));
 const totalCatalogStyles=shownCatalog.length;
 // Owner 12/23: when the owner opens the shop, save the exact list of cards
 // shoppers see, so the logo finder checks the same products (no more, no less).
 const shopListKey=shownCatalog.map(p=>p.title).join("|");
 const [shopListNote,setShopListNote]=useState("");
 useEffect(()=>{
   if(!ownerBrowser()||shownCatalog.length===0)return;
   const list=shownCatalog.map(p=>({title:p.title,blueprintId:p.blueprintId??LEGACY_BLUEPRINT_BY_TITLE[p.title]??null,image:p.images?.[0]??""}));
   const sig=String(list.length)+":"+shopListKey.length;
   try{if(sessionStorage.getItem("novea-shop-list-sent")===sig){setShopListNote(`✓ Logo finder list matches this shop (${list.length} cards)`);return;}}catch{/* send anyway */}
   const t=setTimeout(()=>{void (async()=>{
     try{
       const {data}=await supabase.auth.getSession();const token=data.session?.access_token;if(!token)return;
       const r=await fetch("/api/hidden-photos",{method:"POST",cache:"no-store",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
         body:JSON.stringify({action:"saveShopList",list})});
       if(r.ok){setShopListNote(`✓ Logo finder list updated (${list.length} cards)`);try{sessionStorage.setItem("novea-shop-list-sent",sig);}catch{/* fine */}}
       else{const j=await r.json().catch(()=>({}));setShopListNote("Logo finder list not saved: "+String((j as {error?:string}).error??("HTTP "+r.status)));}
     }catch(err){setShopListNote("Logo finder list not saved: "+(err instanceof Error?err.message:"error"));}
   })();},6000);
   return ()=>clearTimeout(t);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[shopListKey]);
 const sortedProducts=catalogDisplayProducts
   .filter(p=>!hiddenId(p))
   .filter(p=>category==="All"||storefrontCategory(p)===category)
   .filter(p=>matchesCatalogSearch(p,searchQuery)||designMatch(p))
   .filter(p=>{
     if(!needRetailPrices||priceFilter==="all")return true;
     const cents=catalogRetailPrice(p,retailPrices);
     if(cents===null)return false; // Only explicit price-range filtering.

     if(priceFilter==="under-20")return cents<2000;
     if(priceFilter==="under-40")return cents<4000;
     if(priceFilter==="20-to-35")return cents>=2000&&cents<3500;
     return cents>=3500;
   })
   .sort((a,b)=>{
     const cat=categorySequence.indexOf(storefrontCategory(a))-
       categorySequence.indexOf(storefrontCategory(b));
     const byName=nameComparer.compare(customerProductName(a.title),customerProductName(b.title));
     if(sortOrder==="name-asc")return byName;
     if(sortOrder==="name-desc")return -byName;
     if(sortOrder==="price-low"||sortOrder==="price-high"){
       // Price sorting is across everything, including on "All" (owner, 12/16).
       const pa=catalogRetailPrice(a,retailPrices),pb=catalogRetailPrice(b,retailPrices);
       if(pa===null&&pb===null)return cat||byName;
       if(pa===null)return 1;
       if(pb===null)return -1;
       const diff=sortOrder==="price-low"?pa-pb:pb-pa;
       return diff||byName;
     }
     // Preserve all products and category groupings; price-quoted styles
     // appear before unpriced discovery styles within each category.
     if(sortOrder==="featured"&&cat===0){
       // Owner 1/1: similar items stay together (all hats, then all keychains…).
       const c=storefrontCategory(a),type=typeRank(c,a.title)-typeRank(c,b.title);
       if(type)return type;
       const aQuoted=catalogRetailPrice(a,retailPrices)!==null;
       const bQuoted=catalogRetailPrice(b,retailPrices)!==null;
       if(aQuoted!==bQuoted)return aQuoted?-1:1;
     }
     return cat||byName;
   });
 // Owner 12/24: the shop opens (All, no search, sort not picked) on the most
 // giftable items first (a mug, an ornament, a blanket…), then
 // everything else in the usual order.
 const filteredProducts=(()=>{
   // Owner 1/1: in a search, her own matching designs come first; for Valentine's, heart jewelry next.
   if(!sortPicked&&searchQuery.trim()){
     const hearts=/\bvalentine\b/.test(simplerSearch(searchQuery));
     const rank=(p:Product)=>designMatch(p)?0:hearts&&/\bheart/i.test(p.title)?1:2;
     return [...sortedProducts].sort((a,b)=>rank(a)-rank(b));
   }
   if(sortPicked||category!=="All"||searchQuery.trim()||priceFilter!=="all")return sortedProducts;
   const buckets:Array<typeof sortedProducts>=GIFT_FIRST.map(()=>[]);
   const rest:typeof sortedProducts=[];
   for(const p of sortedProducts){const r=giftRank(p.title);(r<GIFT_FIRST.length?buckets[r]:rest).push(p);}
   // Owner 1/1: one of each up front, then every kind stays together (was mixed all the way through).
   return [...buckets.flatMap(b=>b.slice(0,1)),...buckets.flatMap(b=>b.slice(1)),...rest];
 })();
 // Owner 1/1: her matching designs with no full card above still show, as their own tile.
 const carded=new Set(shownCatalog.filter(p=>p.browseOnly).map(p=>p.blueprintId));
 const ownTiles=category==="All"&&priceFilter==="all"&&!fromStudio?searchedDesigns.filter(d=>d.showInShop!==false&&d.mockups[0]&&
   !(d.blueprintId&&carded.has(d.blueprintId))):[];
 const priceResultsReady=true; // Listings remain visible while prices load.
 const effectivePageSize=perPage==="all"?Math.max(1,filteredProducts.length):perPage;
 const totalPages=Math.max(1,Math.ceil(filteredProducts.length/effectivePageSize));
 const currentPage=Math.min(Math.max(1,page),totalPages);
 const first=(currentPage-1)*effectivePageSize;
 const pageProducts=priceResultsReady?filteredProducts.slice(first,first+effectivePageSize):[];
 // Owner 12/22: short page list (1 … 4 5 6 … 21), not every page number.
 const pages:Array<number|"gap">=[];
 for(let n=1;n<=totalPages;n++){
   if(n===1||n===totalPages||Math.abs(n-currentPage)<=1)pages.push(n);
   else if(pages[pages.length-1]!=="gap")pages.push("gap");
 }

 useEffect(()=>{
   function syncFromUrl(){
     const params=new URLSearchParams(window.location.search);
     setFromStudio(params.get("fromStudio")==="1");setDesignMoved(params.get("unavailable")==="1");
     // Owner 12/29 (option A): "Add to cart" from the gift picker opens the
     // first matching product straight away, at the add-to-cart step.
     if(params.get("fromStudio")==="1"&&params.get("quick")==="1"){
       let tries=0;const t=setInterval(()=>{
         const a=document.querySelector<HTMLAnchorElement>("a.novea-purchase-link[href*='editor?variant=']");
         if(a){clearInterval(t);window.location.replace(a.getAttribute("href")+"&quick=1");}
         else if(++tries>160)clearInterval(t);
       },250);
     }
     // Site-wide header search sends ?q=… here.
     const q=params.get("q");
     if(q!==null)setSearchQuery(q.slice(0,80));
     const rawSize=params.get("perPage");
     const requestedSize=rawSize==="all"?"all":Number(rawSize);
     // Older shared links with 10/20/40 stay valid and round up to full rows.
     const normalizedSize=requestedSize===10?12:
       requestedSize===20?24:requestedSize===40?48:requestedSize;
     setPerPage(pageSizeOptions.includes(normalizedSize as PageSize)
       ?normalizedSize as PageSize:24);
     const requestedSort=params.get("sort") as CatalogSort;
     setSortOrder(catalogSortOptions.includes(requestedSort)?requestedSort:DEFAULT_SORT);
     setSortPicked(catalogSortOptions.includes(requestedSort));
     const requestedPrice=params.get("price") as PriceFilter;
     setPriceFilter(priceFilterOptions.includes(requestedPrice)?requestedPrice:"all");
     const selected=params.get("category");
     // Legacy shared URLs use the old supplier category names; direct
     // them into the new customer-facing group, not an empty category.
     setCategory(selected&&categorySequence.some(c=>c===selected)?selected:
       selected&&originalToShopCategory[selected]?originalToShopCategory[selected]:"All");
     const requested=Number(params.get("page"));
     setPage(Number.isSafeInteger(requested)&&requested>0?requested:1);
   }
   syncFromUrl();
   window.addEventListener("popstate",syncFromUrl);
   if(new URLSearchParams(window.location.search).has("category")){
     window.requestAnimationFrame(()=>document.getElementById("product-results")?.scrollIntoView({block:"start"}));
   }
   return ()=>window.removeEventListener("popstate",syncFromUrl);
 },[]);

 function changePageSize(size:PageSize){
   // Do not jump the viewport when the shopper changes the number of cards.
   if(size===perPage)return;
   setPerPage(size);
   setPage(1);
   const url=new URL(window.location.href);
   if(size===24)url.searchParams.delete("perPage");
   else url.searchParams.set("perPage",String(size));
   url.searchParams.delete("page");
   window.history.replaceState(null,"",url.toString());
 }
 function backToTop(){
   const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
   window.scrollTo({top:0,behavior:reduceMotion?"auto":"smooth"});
 }
 function changeFilters(nextSort:CatalogSort,nextPrice:PriceFilter){
   if(nextSort!==sortOrder)setSortPicked(true);
   setSortOrder(nextSort);setPriceFilter(nextPrice);setPage(1);
   const url=new URL(window.location.href);
   if(nextSort===DEFAULT_SORT)url.searchParams.delete("sort");
   else url.searchParams.set("sort",nextSort);
   if(nextPrice==="all")url.searchParams.delete("price");
   else url.searchParams.set("price",nextPrice);
   url.searchParams.delete("page");
   window.history.pushState(null,"",url.toString());
   window.requestAnimationFrame(()=>
     document.getElementById("product-results")?.scrollIntoView({behavior:"smooth",block:"start"}));
 }
 // Keep the address bar's ?q= in step with the search box, so an old search
 // (e.g. from a homepage product link) never comes back after it's cleared.
 useEffect(()=>{
   const url=new URL(window.location.href);
   const q=searchQuery.trim();
   if((url.searchParams.get("q")??"")===q)return;
   if(q)url.searchParams.set("q",q);else url.searchParams.delete("q");
   window.history.replaceState(window.history.state,"",url.toString());
 },[searchQuery]);
 function navigate(nextCategory:string,nextPage:number){
   const targetPage=nextCategory!==category?1:Math.max(1,nextPage);
   setCategory(nextCategory);
   setPage(targetPage);
   const url=new URL(window.location.href);
   if(nextCategory==="All")url.searchParams.delete("category");
   else url.searchParams.set("category",nextCategory);
   if(targetPage===1)url.searchParams.delete("page");
   else url.searchParams.set("page",String(targetPage));
   url.hash="";
   window.history.pushState(null,"",url.toString());
   window.requestAnimationFrame(()=>document.getElementById("product-results")?.scrollIntoView({behavior:"smooth",block:"start"}));
 }

  // Photos the owner hid from the shop (display only), plus her Hide button.
  const [hiddenPhotoKeys,setHiddenPhotoKeys]=useState<Set<string>>(new Set());
  const [firstPhotos,setFirstPhotos]=useState<Record<string,string>>({});
  const [firstAt,setFirstAt]=useState<Record<string,string>>({});
  const [noColorTitles,setNoColorTitles]=useState<Set<string>>(new Set());
  useEffect(()=>{
    fetch("/api/hidden-photos",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{
      if(Array.isArray(d?.noColor))setNoColorTitles(new Set(d.noColor.filter((x:unknown)=>typeof x==="string")));
      if(d?.first&&typeof d.first==="object")setFirstPhotos(Object.fromEntries(Object.entries(d.first as Record<string,unknown>).filter(([,k])=>typeof k==="string")) as Record<string,string>);
      if(d?.firstAt&&typeof d.firstAt==="object")setFirstAt(Object.fromEntries(Object.entries(d.firstAt as Record<string,unknown>).filter(([,k])=>typeof k==="string")) as Record<string,string>);
      if(Array.isArray(d?.keys))setHiddenPhotoKeys(new Set(d.keys.filter((k:unknown)=>typeof k==="string")));
    }).catch(()=>{/* nothing hidden */});
  },[]);
  const hiddenPhotosApi:HiddenPhotosApi={keys:hiddenPhotoKeys,hide:async(url,title)=>{
    const {data}=await supabase.auth.getSession();
    const token=data.session?.access_token;
    if(!token)throw new Error("Sign in to NOVÉA Management first, then come back to the shop.");
    const r=await fetch("/api/hidden-photos",{method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({action:"hide",url,title})});
    if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(String((j as {error?:string}).error??"Could not hide the photo."));}
    setHiddenPhotoKeys(prev=>new Set([...prev,photoKey(url)]));
  },first:firstPhotos,firstAt,makeFirst:async(url,title)=>{
    const {data}=await supabase.auth.getSession();
    const token=data.session?.access_token;
    if(!token)throw new Error("Sign in to NOVÉA Management first, then come back to the shop.");
    const r=await fetch("/api/hidden-photos",{method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({action:"first",url,title})});
    if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(String((j as {error?:string}).error??"Could not save."));}
    setFirstPhotos(prev=>({...prev,[title]:photoKey(url)}));setFirstAt(prev=>({...prev,[title]:new Date().toISOString()}));
  },noColor:noColorTitles,setColorPhotos:async(title,on)=>{
    const {data}=await supabase.auth.getSession();
    const token=data.session?.access_token;
    if(!token)throw new Error("Sign in to NOVÉA Management first, then come back to the shop.");
    const r=await fetch("/api/hidden-photos",{method:"POST",cache:"no-store",
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({action:on?"color":"nocolor",title})});
    if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(String((j as {error?:string}).error??"Could not save."));}
    setNoColorTitles(prev=>{const n=new Set(prev);if(on)n.delete(title);else n.add(title);return n;});
  }};
 return <PulledOffContext.Provider value={fromStudio}><PulledSearchContext.Provider value={searchQuery}><HiddenPhotosContext.Provider value={hiddenPhotosApi}><main className="novea-shop">
   <nav className="novea-breadcrumb" aria-label="Breadcrumb">
     <Link href="/">Home</Link><span aria-hidden="true">/</span>
     <Link href="/creative-studio">Creative Studio</Link><span aria-hidden="true">/</span>
     <span aria-current="page">Products</span>
   </nav>
   <header className="novea-shop-head">
     <h1>Shop personalized gifts</h1>
     <p>Free customization · Most items ship free · Pay only when you order</p>
     {fromStudio&&<p role="status" className="novea-studio-message">{designMoved?"That exact product isn't available right now, but the design is ready. Pick a product to put it on.":"Your Creative Studio artwork is ready. Pick the product you'd like to personalize."}</p>}
   </header>
   {/* Owner 12/27: New designs row removed; her mockups still show on each product. */}
   <nav className="novea-chips" aria-label="Shop by category">
     {/* Categories first; All / price buttons start their own line below. */}
     {/* Owner 12/24: no counts on the buttons (small numbers looked empty). */}
     {[...organizedCategories.map(c=>({value:c,label:categoryName(c)})),
       {value:"__break",label:""},
       {value:"All",label:"All"},
       {value:"under-20",label:"Under $20"},{value:"under-40",label:"Under $40"}
     ].map(chip=>{
       if(chip.value==="__break")return <span key="break" className="novea-chip-break" aria-hidden="true"/>;
       const current=category==="All"&&(priceFilter==="under-20"||priceFilter==="under-40")?priceFilter:category;
       return <button type="button" key={chip.value} aria-pressed={current===chip.value}
         className={current===chip.value?"novea-chip novea-chip-on":"novea-chip"}
         onClick={()=>{setSearchQuery("");const value=chip.value;if(value==="under-20"||value==="under-40"){navigate("All",1);changeFilters(sortOrder,value);}else{navigate(value,1);changeFilters(sortOrder,"all");}}}>
         {chip.label}</button>;
     })}
   </nav>
   {/* Owner 12/22: one search bar (the one at the top of every page). */}
   {searchQuery&&<p role="status" style={{textAlign:"center",margin:"0 0 14px",fontWeight:600,color:"#652c46"}}>
     Results for “{searchQuery}” · <button type="button" onClick={()=>{setSearchQuery("");setPage(1);}}
       style={{background:"none",border:0,color:"#652c46",textDecoration:"underline",fontWeight:700,cursor:"pointer",padding:0,font:"inherit"}}>Clear search</button></p>}
   <section id="product-results" className="novea-category" aria-label={category==="All"?"All personalized products":category}>
     <div className="novea-section-title">
       <div>
         {category!=="All"&&<h2>{categoryName(category)}</h2>}
         <p role="status" aria-live="polite">
           {priceResultsReady
             // Owner 12/28: the product count shows to the owner only; shoppers see the page number.
             ?`${isOwnerView?`${filteredProducts.length} product${filteredProducts.length===1?"":"s"}`:""}${totalPages>1?`${isOwnerView?" · ":""}page ${currentPage} of ${totalPages}`:""}`
             :"Loading prices…"}
         </p>
         {shopListNote&&<p style={{fontSize:12,color:shopListNote.startsWith("✓")?"#2F5E3B":"#8a1f3d",margin:"2px 0 0"}}>Owner: {shopListNote}</p>}
       </div>
       {category!=="All"&&<button type="button" onClick={()=>navigate("All",1)}>View all products </button>}
     </div>
     {/* Owner 12/28: on phones the sort and filter boxes fold into one button. */}
     <details className="novea-filter-fold" open={!narrow}>
     <summary className="novea-filter-summary">Sort &amp; filter</summary>
     <div className="novea-filter-bar" aria-label="Product filters and sorting">
       <label>Sort by
         <select aria-label="Sort products" value={sortOrder}
           onChange={event=>changeFilters(event.target.value as CatalogSort,priceFilter)}>
           <option value="featured">Featured · Category</option>
           <option value="price-low">Price: Low to High</option>
           <option value="price-high">Price: High to Low</option>
           <option value="name-asc">Name: A to Z</option>
           <option value="name-desc">Name: Z to A</option>
         </select>
       </label>
       <label>Price
         <select aria-label="Filter products by price" value={priceFilter}
           onChange={event=>changeFilters(sortOrder,event.target.value as PriceFilter)}>
           <option value="all">All prices</option>
           <option value="under-20">Under $20</option>
           <option value="under-40">Under $40</option>
           <option value="20-to-35">$20 to $34.99</option>
           <option value="35-plus">$35 and up</option>
         </select>
       </label>
       <label>Items per page
         <select aria-label="Items per page" value={perPage}
           onChange={event=>changePageSize(event.target.value==="all"?"all":Number(event.target.value) as PageSize)}>
           {pageSizeOptions.map(size=><option key={size} value={size}>{size==="all"?"All products":size+" products"}</option>)}
         </select>
       </label>
       {(sortOrder!==DEFAULT_SORT||priceFilter!=="all")&&
         <button type="button" onClick={()=>changeFilters(DEFAULT_SORT,"all")}>Clear filters</button>}
     </div>
     </details>
     {needRetailPrices&&priceStatus==="error"&&
       <div className="novea-empty-results" role="alert">
         Accurate prices couldn't be checked. No incorrect price order is being shown.
         <button type="button" onClick={()=>setPriceRetry(n=>n+1)}
           style={{marginLeft:10,padding:9,borderRadius:8}}>Try again</button>
       </div>}

     {priceResultsReady&&filteredProducts.length===0&&ownTiles.length===0&&<p role="status" className="novea-empty-results">
       {category!=="All"&&priceFilter==="all"&&!searchQuery.trim()
         ?"No products are listed in this category."
         :"No matching products. Try a shorter search or clear filters."}
       {" "}<button type="button" className="novea-chip" style={{marginLeft:8}}
         onClick={()=>{setSearchQuery("");navigate("All",1);changeFilters(sortOrder,"all");}}>
         Show all products</button>
     </p>}
     <div className="novea-product-grid">
       {currentPage===1&&<OwnDesignTiles designs={ownTiles}/>}
       {pageProducts.map(p=>p.browseOnly
         ?<div key={"browse-"+(p.blueprintId??"audited-"+p.title)} className="novea-product-grid-item"
           data-checkout-status="disabled">
             <div className="novea-product-slot">
               {category==="All"&&<span className="novea-product-category">{categoryName(storefrontCategory(p))}</span>}
               
               <CardDetailsContext.Provider value={<ProductDetailsDropdown text={p.description} blueprintId={p.blueprintId}/>}>
               <BrowseOnlyProductCard product={p} onView={()=>setViewingProduct(p)}/>
               </CardDetailsContext.Provider>
             </div>
           </div>
         :<VerifiedCatalogCard key={"sale-"+p.title}>
         <div className="novea-product-slot">
           {category==="All"&&<span className="novea-product-category">{categoryName(storefrontCategory(p))}</span>}
           
           <CardDetailsContext.Provider value={<ProductDetailsDropdown text={p.description} blueprintId={p.blueprintId}/>}>
           {p.title==="Medium Cotton Canvas Tote"
             ?<ToteSizeGroupCard/>
             :p.pendingReview?<NewArrivalProductCard product={p}/>
             :p.specialty?<SpecialtyProductCard product={p}/>
             :<ProductCard product={p} stylePicker={null}/>}
           </CardDetailsContext.Provider>
         </div>
       </VerifiedCatalogCard>)}
     </div>
     {viewingProduct&&<div className="novea-product-dialog-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setViewingProduct(null);}}>
       <section className={"novea-product-dialog"+(viewingProduct.browseOnly?" novea-expanded-dialog":"")} role="dialog" aria-modal="true"
         aria-label={"View product: "+customerProductName(viewingProduct.title)}>
         <div className="novea-product-dialog-header">
           <div><strong>{customerProductName(viewingProduct.title)}</strong><p>View genuine supplier photos, read the details and select an option before customizing. No payment is taken here.</p></div>
           <button type="button" autoFocus onClick={()=>setViewingProduct(null)} aria-label="Close product view">✕ Close</button>
         </div>
         <div className={"novea-product-dialog-content"+(viewingProduct.browseOnly?" novea-expanded-dialog-content":"")}>
           {viewingProduct.browseOnly
             ?<BrowseOnlyProductDetails product={viewingProduct}/>
             :<>
               <div className="novea-product-dialog-description">
                 <h3>About this product</h3>
                 <p>{shopperInfo(viewingProduct.title)?.summary??viewingProduct.description}</p>
                 {shopperInfo(viewingProduct.title)?.material&&
                   <p><strong>Material:</strong> {shopperInfo(viewingProduct.title)?.material}</p>}
                 <p>Check the selected option and fixed shipping-included price.
                   You can customize for free before deciding whether to order.</p>
               </div>
               {viewingProduct.title==="Medium Cotton Canvas Tote"
                 ?<ToteSizeGroupCard/>
                 :viewingProduct.pendingReview?<NewArrivalProductCard product={viewingProduct}/>
                 :viewingProduct.specialty?<SpecialtyProductCard product={viewingProduct}/>
                 :<ProductCard product={viewingProduct} stylePicker={null}/>}
             </>}
         </div>
       </section>
     </div>}
     {priceResultsReady&&totalPages>1&&<nav className="novea-pagination" aria-label="Product pages">
       <button type="button" disabled={currentPage===1}
         onClick={()=>navigate(category,currentPage-1)}> Previous</button>
       {pages.map((n,i)=>n==="gap"?<span key={"gap"+i} aria-hidden="true" style={{alignSelf:"center",padding:"0 4px"}}>…</span>:
         <button type="button" key={n} aria-current={n===currentPage?"page":undefined}
         className={n===currentPage?"active":""}
         aria-label={"Page "+n} onClick={()=>navigate(category,n)}>{n}</button>)}
       <button type="button" disabled={currentPage===totalPages}
         onClick={()=>navigate(category,currentPage+1)}>Next </button>
     </nav>}

   </section>
   <p className="novea-note">Your price and order are double-checked before you pay. Photos may not show the exact color, size or shape you pick.</p>
   <footer className="novea-footer">Questions? <a href="mailto:noveaprintables@gmail.com">Contact NOVÉA ODELIS</a></footer>
   {showBackToTop&&!viewingProduct&&
     <button type="button" className="novea-back-to-top"
       aria-label="Back to top of product shop" onClick={backToTop}>
       Back to Top
     </button>}
   <style>{`
      .novea-shop{max-width:1200px;margin:auto;padding:25px 18px 60px;color:#393531}
      .novea-shop{font-family:Arial,sans-serif}
      .novea-shop-head{padding:18px 0 6px}
      .novea-shop-head h1{margin:0;font:700 clamp(26px,3.4vw,36px) Georgia,serif;color:#652c46}
      .novea-shop-head>p{margin:6px 0 0;color:#2F6B3E;font-weight:700;font-size:14px}
      .novea-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:12px 0 14px}
      @media (max-width:640px){.novea-chips{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}.novea-chips::-webkit-scrollbar{display:none}}
      .novea-chip{flex:0 0 auto;border:1px solid #D9CCD2;background:#fff;color:#3B2A31;border-radius:20px;padding:9px 14px;font:700 14px Arial,sans-serif;cursor:pointer;min-height:40px}
      .novea-chip:hover{border-color:#652c46}
      .novea-chip-on{background:#652c46;border-color:#652c46;color:#fff}
      .novea-chip-break{flex-basis:100%;height:0}
      @media (max-width:640px){.novea-chip-break{display:none}}
      .novea-shop *{box-sizing:border-box}
      .novea-breadcrumb{display:flex;gap:9px;align-items:center;flex-wrap:wrap;color:#69565e;font-size:14px;font-weight:600;padding:3px 0;min-height:35px}
      .novea-breadcrumb a{color:#652c46;text-decoration:none}
      .novea-breadcrumb [aria-current="page"]{font-weight:800;color:#3d3037}
      .novea-hero{background:#F4F1EE;text-align:center;padding:34px 18px;border-radius:16px;margin:18px 0}
      .novea-eyebrow{font-size:12px;letter-spacing:.12em;font-weight:800;color:#80546b;margin:0 0 10px}
      .novea-hero h1{font:normal clamp(29px,4vw,43px) Georgia,serif;color:#652c46;margin:0 0 12px}
      .novea-hero>p:not(.novea-eyebrow){line-height:1.65;max-width:700px;margin:0 auto}
      .novea-hero .novea-finished-price-note{max-width:800px!important;margin:16px auto 0!important;padding:12px 16px;border:1px solid #d9c5c1;border-radius:10px;background:#fffdfb;color:#593449;font-size:14px}
      .novea-studio-message{background:white;padding:12px;border-radius:10px;margin-top:15px!important}
      .novea-free-shipping{display:block;color:#247A43;letter-spacing:.025em;font-size:clamp(15px,2vw,18px);margin-top:12px}
      .novea-instructions{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;border:1px solid #E6E1DD;background:#F4F2F0;padding:13px;border-radius:12px;margin-bottom:23px}
      .novea-instructions>span{display:grid;grid-template-columns:28px minmax(0,1fr) 28px;align-items:center;gap:6px;padding:6px 12px;font-size:14px;text-align:center}
      .novea-instructions>span::after{content:"";display:block;width:28px}
      .novea-instructions>span>span{text-align:center;min-width:0}
      .novea-instructions b{width:25px;height:25px;border-radius:50%;background:#eadce5;color:#652c46;display:grid;place-items:center}
      .novea-shop-categories{display:block;width:min(100%,390px);margin:0 auto 25px;font-size:15px;font-weight:700;color:#652c46}
      .novea-shop-categories select{display:block;width:100%;font-size:16px;min-height:48px;padding:11px 12px;margin-top:7px;background:white;color:#393531;border:1px solid #bda8b0;border-radius:10px}
      .novea-category-label{display:flex;align-items:center;gap:8px}
      .novea-budget{scroll-margin-top:18px;background:#F4F2F0;border:1px solid #E6E1DD;border-radius:15px;padding:20px 22px;margin:0 0 38px;display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap}
      .novea-budget h2,.novea-section-title h2{font:normal clamp(24px,3vw,33px) Georgia,serif;color:#652c46;margin:0 0 8px}
      .novea-budget p:last-child{margin:0;font-size:14px;color:#604f55;line-height:1.55}
      .novea-budget-links{display:flex;gap:8px;flex-wrap:wrap}
      .novea-budget-links button,.novea-section-title button,.novea-all{border:1px solid #b68fa1;background:white;border-radius:24px;color:#652c46;padding:11px 15px;min-height:43px;font-weight:700;cursor:pointer}
      .novea-category{margin:26px 0 43px}
      .novea-section-title{display:flex;justify-content:space-between;gap:15px;align-items:end;flex-wrap:wrap;margin:0 0 18px}
      .novea-section-title p{font-size:13px;color:#604f55;margin:0}
      .novea-filter-summary{display:none}
      @media (max-width:700px){.novea-filter-summary{display:inline-block;cursor:pointer;list-style:none;margin:0 0 10px;padding:9px 16px;border:2px solid #652C46;border-radius:20px;color:#652C46;font-weight:700}
        .novea-filter-summary::-webkit-details-marker{display:none}}
      .novea-filter-bar{display:flex;flex-wrap:wrap;gap:12px;align-items:end;margin:0 0 21px;padding:14px;background:#F4F2F0;border:1px solid #E6E1DD;border-radius:12px}
      .novea-filter-bar label{display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:750;color:#652c46;flex:1 1 190px;max-width:320px}
      .novea-filter-bar select{width:100%;font-size:16px;min-height:44px;border:1px solid #bda8b0;background:#fff;color:#393531;border-radius:9px;padding:9px 12px}
      .novea-filter-bar button{font-size:14px;font-weight:700;min-height:44px;border:1px solid #bda8b0;border-radius:9px;background:#fff;color:#652c46;padding:9px 13px;cursor:pointer}
      .novea-empty-results{padding:22px;background:#fbf6f3;border:1px solid #E6E1DD;border-radius:10px;line-height:1.55}
      .novea-preview-section{margin:0 0 28px;padding:18px;border:1px solid #E6E1DD;border-radius:15px;background:#F4F2F0;scroll-margin-top:18px}
      .novea-preview-section>h2{font:normal clamp(24px,3vw,32px) Georgia,serif;color:#652c46;margin:0 0 10px}
      .novea-preview-section>p{font-size:14px;line-height:1.6;max-width:780px;color:#604f55;margin:0 0 19px}
      .novea-preview-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
      .novea-preview-card{min-width:0;border:1px solid #e1d8d2;border-radius:13px;background:#fff;padding:14px;display:flex;flex-direction:column;gap:7px}
      .novea-preview-photo{height:210px;display:flex;justify-content:center;align-items:center;background:#f6f3ee;border-radius:9px;padding:8px}
      .novea-preview-photo img{display:block;max-height:100%;max-width:100%;width:100%;height:100%;object-fit:contain;object-position:center}
      .novea-preview-card h3{font-size:18px;line-height:1.32;color:#652c46;margin:4px 0 0}
      .novea-preview-card p{font-size:13px;line-height:1.45;color:#685a60;margin:0}
      .novea-preview-card .novea-preview-limited{margin-top:auto;font-weight:700;color:#735c67}
      .novea-preview-choices{border:1px solid #bda8b0;border-radius:9px;background:#fffdfb;
        color:#652c46;font-weight:700;font-size:13px;padding:10px;cursor:pointer;min-height:44px}
      .novea-preview-choices:disabled{opacity:.65;cursor:wait}
      .novea-preview-choices-label{font-size:13px;font-weight:700;color:#652c46}
      .novea-preview-select{width:100%;border:1px solid #bda8b0;border-radius:9px;
        padding:10px;font-size:14px;min-height:44px;background:white;color:#393531}
      .novea-preview-option-note{font-size:12px;line-height:1.45;color:#66515a}
      @media(max-width:900px){.novea-preview-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media(max-width:580px){.novea-preview-grid{grid-template-columns:minmax(0,1fr)}.novea-preview-photo{height:240px}}
      .novea-view-product{border:1px solid #652c46;border-radius:9px;background:#652c46;color:#fff;font-size:14px;font-weight:700;padding:12px;min-height:44px;cursor:pointer;order:2}
      .novea-view-product:hover,.novea-view-product:focus-visible{background:#864663}
      .novea-product-dialog-backdrop{position:fixed;inset:0;background:rgba(32,22,29,.72);z-index:2000;display:flex;align-items:center;justify-content:center;padding:14px}
      .novea-product-dialog{background:#fffdfb;color:#393531;border-radius:16px;width:min(760px,100%);max-height:calc(100dvh - 28px);overflow:auto;box-shadow:0 24px 75px rgba(0,0,0,.3)}
      .novea-product-dialog-header{position:sticky;top:0;z-index:4;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:15px 18px;background:#f7f0ed;border-bottom:1px solid #e1d4d8}
      .novea-product-dialog-header strong{font-size:19px;color:#652c46}
      .novea-product-dialog-header p{font-size:12px;line-height:1.5;margin:4px 0 0}
      .novea-product-dialog-header button{flex-shrink:0;border:1px solid #bda8b0;border-radius:9px;background:#fff;color:#652c46;font-weight:700;padding:10px;min-height:44px;cursor:pointer}
      .novea-product-dialog-content{max-width:550px;margin:auto;padding:16px}
      .novea-expanded-dialog{width:min(1020px,100%)}
      .novea-expanded-dialog-content{max-width:100%}
      .novea-product-dialog-description{background:#f9f5ef;padding:15px;border-radius:10px;margin-bottom:15px;line-height:1.55;font-size:14px}
      .novea-product-dialog-description h3{margin:0 0 8px;color:#652c46}
      .novea-product-dialog-description p{margin:0 0 9px}
      .novea-product-dialog-description p:last-child{margin-bottom:0}
      .novea-product-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:stretch}
      .novea-product-grid-item{min-width:0;display:flex;align-self:stretch}

      .novea-browse-detail{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:19px;padding:4px;align-items:start}
      .novea-browse-detail-gallery>img{display:block;width:100%;height:auto;max-height:540px;object-fit:contain;object-position:center;background:#faf8f7;border-radius:9px}
      .novea-browse-detail-thumbs{display:flex;gap:7px;overflow-x:auto;padding:9px 0}
      .novea-browse-detail-thumbs button{border:2px solid transparent;background:#f8f5f6;border-radius:8px;padding:4px;flex:0 0 66px;height:66px;cursor:pointer}
      .novea-browse-detail-thumbs button[aria-pressed="true"]{border-color:#985f84}
      .novea-browse-detail-thumbs img{width:100%;height:100%;object-fit:contain}
      .novea-browse-detail-copy h3{font-family:Georgia,serif;font-size:22px;line-height:1.3;margin:5px 0 12px;color:#453142}
      .novea-browse-detail-copy h4{font-size:15px;font-weight:700;margin:14px 0 7px;color:#513e4a}
      .novea-browse-detail-copy p,.novea-browse-detail-copy li{font-size:14px;line-height:1.65;color:#493943}
      .novea-browse-detail-copy ul{margin:7px 0 12px;padding-left:21px}
      .novea-browse-pending{border-top:1px solid #dfd1dc;padding-top:13px;margin-top:19px;color:#6a5261!important}
      @media(max-width:720px){.novea-browse-detail{grid-template-columns:1fr}.novea-browse-detail-gallery>img{max-height:330px}}

      .novea-supplier-quote{display:flex;flex-direction:column;gap:4px;margin:0 0 3px;border-top:1px solid #f0e9ec;padding-top:10px}
      .novea-supplier-quote strong{font-size:22px;color:#482d40;font-weight:750}
      .novea-supplier-quote .novea-quote-pending{font-size:14px;line-height:1.35;color:#725b6a;font-weight:700}
      .novea-supplier-quote span{font-size:12px;color:#725b6a;font-weight:700}
      .novea-supplier-quote small{font-size:11px;line-height:1.5;color:#5b7663}
      .novea-browse-detail-quote{margin:10px 0 14px!important;padding:12px;background:#fcf7f9;border:1px solid #e6dbe2;border-radius:9px}
      .novea-browse-detail-quote strong{font-size:22px;color:#563748;white-space:nowrap}
      .novea-browse-detail-quote span{display:block;font-size:13px;line-height:1.5;color:#68545f}
      .novea-browse-card{width:100%;display:flex;flex-direction:column;min-width:0;
        border:1px solid #e2d4dc;border-radius:12px;background:#fff;overflow:hidden}
      .novea-browse-photo{display:flex;align-items:center;justify-content:center;
        padding:13px;background:#f7f6f3;border:0;width:100%;height:232px;
        color:#624c5a;cursor:pointer}
      .novea-browse-photo img{display:block;width:100%;height:100%;
        max-width:100%;max-height:100%;object-fit:contain;object-position:center}
      .novea-browse-body{display:flex;flex-direction:column;gap:12px;
        flex:1;padding:16px}
      .novea-browse-body h3{font-family:Georgia,serif;font-size:19px;
        color:#42333d;line-height:1.3;margin:0;flex:1}
      .novea-browse-view{padding:13px 12px;border-radius:9px;
        background:#eadce5;border:1px solid #b596a8;color:#3b2836;
        font-size:14px;font-weight:700;cursor:pointer}
      .novea-browse-view:hover,.novea-browse-view:focus-visible{
        background:#dec9d5;text-decoration:underline}
      .novea-browse-dialog-photo img{display:block;width:100%;max-height:510px;
        object-fit:contain;object-position:center;background:#faf7f6;border-radius:10px}
      .novea-browse-dialog-photo p{font-size:14px;line-height:1.6;
        padding:10px 5px;color:#69545e}
      .novea-product-slot{width:100%;min-width:0;display:flex;flex-direction:column;gap:8px;align-self:stretch;position:relative}
      .novea-product-slot>article{width:100%;height:auto!important;min-height:0!important;max-height:none;flex:1 1 auto!important}
      .novea-product-slot>.novea-view-product{margin-top:auto;flex-shrink:0}
      .novea-product-category{color:#80546b;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:0 3px}
      .novea-pagination{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px;margin:30px 0 12px}
      .novea-pagination button{border:1px solid #bda8b0;background:white;color:#652c46;border-radius:10px;min-width:44px;min-height:44px;padding:8px 13px;font-size:14px;font-weight:700;cursor:pointer}
      .novea-pagination button.active{background:#652c46;color:white;border-color:#652c46}
      .novea-pagination button:disabled{opacity:.42;cursor:not-allowed}
      #product-results{scroll-margin-top:18px}

      .novea-specialty-card{background:white;border:1px solid #ded8d1;border-radius:16px;padding:16px;width:100%;min-width:0;flex:1;display:flex;flex-direction:column;gap:9px}
      .novea-specialty-image{height:190px;width:100%;min-height:190px;max-height:190px;flex:0 0 190px;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#f5f2ee;border-radius:10px;box-sizing:border-box}
      .novea-specialty-image>img{position:absolute;inset:12px;width:calc(100% - 24px);height:calc(100% - 24px);max-width:calc(100% - 24px);max-height:calc(100% - 24px);min-width:0;min-height:0;object-fit:contain;object-position:center;display:block}
      .novea-specialty-placeholder{font-size:64px}
      .novea-specialty-card h3{font-size:20px;line-height:1.3;color:#652c46;margin:0}
      .novea-specialty-card p{font-size:14px;color:#604f55;line-height:1.5;margin:0}
      .novea-specialty-card .novea-specialty-option{font-weight:700;color:#652c46}
      .novea-specialty-bottom{display:flex;flex-direction:column;gap:6px;margin-top:auto;padding-top:8px}
      .novea-specialty-card .novea-specialty-price{font-weight:700;font-size:19px;color:#652c46}
      .novea-visible-details{background:#faf8f5;border-radius:9px;padding:10px 12px}
      .novea-visible-details strong{display:block;color:#652c46;margin-bottom:4px;font-size:14px}
      .novea-visible-details p{margin:0;color:#604f55;font-size:14px;line-height:1.5}
      .novea-product-slot .novea-specialty-card{flex:1 1 auto}
      .novea-card-title{min-height:50px;max-height:52px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
      .novea-specialty-card h3{min-height:52px;max-height:52px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
      .novea-selected-option{display:block;min-height:19px;max-height:38px;overflow:hidden}
      .novea-product-details{position:relative;border:1px solid #e6d8d3;border-radius:9px;background:#fcf8f4;flex:0 0 auto}
      .novea-product-details summary{cursor:pointer;color:#652c46;padding:10px 12px;font-size:14px;font-weight:700;list-style-position:inside;display:flex;justify-content:space-between;align-items:center;gap:10px}
      .novea-product-details summary:focus-visible{outline:3px solid #a0708e;outline-offset:2px}
      .novea-product-details[open] summary span{transform:rotate(180deg)}
      .novea-product-details-panel{position:absolute;top:calc(100% + 3px);left:0;right:0;max-height:315px;overflow-y:auto;overscroll-behavior:contain;background:#fffdfb;border:1px solid #ccb5bf;border-radius:9px;padding:12px 14px;box-shadow:0 9px 22px rgba(54,27,43,.18);z-index:6;color:#493b44;font-size:13px;line-height:1.5}
      .novea-product-details-panel p{margin:0 0 10px}
      .novea-product-details-panel p:last-child{margin-bottom:0}
      .novea-product-details-panel .novea-product-summary{font-weight:600;color:#52384b}
      .novea-product-details-panel ul{margin:6px 0 12px;padding-left:22px}
      .novea-product-details-panel li{margin-bottom:5px}
      .novea-product-details-panel a{color:#652c46;font-weight:700;text-decoration:underline}
      .novea-product-slot:has(.novea-product-details[open]){z-index:8}
      .novea-options-label{font-size:13px;color:#652c46;font-weight:700;margin:0}
      .novea-card-options{max-height:none;min-height:45px;overflow:visible}
      .novea-card-options label{font-size:14px!important}
      .novea-card-options select{font-size:14px!important;padding:8px!important}
      .novea-card-purchase{margin-top:auto;display:flex;flex-direction:column;gap:7px;padding-top:10px;flex-shrink:0}
      .novea-card-action{padding-top:0}
      .novea-card-action a{font-size:14px;font-weight:700}
      .novea-purchase-link{font-family:inherit;font-weight:700;font-size:14px;display:block;width:100%;box-sizing:border-box;text-align:center;text-decoration:none;background:#652c46;color:#fff!important;border:1px solid #652c46;border-radius:8px;padding:12px 10px;min-height:44px;line-height:1.35;cursor:pointer}
      .novea-purchase-link:hover{background:#864663;color:#fff!important}
      .novea-specialty-card select{font-size:14px!important}
      .novea-specialty-card .novea-single-option{font-size:13px;color:#652c46;font-weight:700;margin:3px 0}
      .novea-specialty-card p.novea-specialty-status{font-size:12px}

      .novea-specialty-card .novea-specialty-status{font-size:12px}
      .novea-specialty-contact{display:block;padding:12px;text-align:center;font-size:14px;font-weight:700;color:white;text-decoration:none;background:#652c46;border-radius:8px}
      .novea-specialty-contact:hover{background:#854260;color:white}
      .novea-specialty-design{display:block;text-align:center;padding:9px;color:#652c46;border:1px solid #ba95a6;border-radius:8px;text-decoration:none;font-weight:700;font-size:13px}
      .novea-specialty-design:hover{background:#F4F1EE}
      .novea-note{font-size:13px;line-height:1.55;color:#604f55}
      .novea-footer{text-align:center;border-top:1px solid #E6E1DD;padding:22px;font-size:14px}
      .novea-back-to-top{position:fixed;right:clamp(14px,3vw,28px);bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:1200;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:10px 17px;border:1px solid #652c46;border-radius:24px;background:#652c46;color:#fff;font-size:14px;font-weight:750;box-shadow:0 5px 18px rgba(46,24,36,.25);cursor:pointer}
      .novea-back-to-top:hover,.novea-back-to-top:focus-visible{background:#854260;outline-offset:3px}
      @media(max-width:580px){.novea-back-to-top{bottom:calc(14px + env(safe-area-inset-bottom,0px));right:12px;min-height:44px;padding:9px 14px;font-size:13px}}
      .novea-footer a{color:#652c46}
      .novea-photo-arrow{position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:34px;height:34px;border-radius:50%;border:1px solid #d9cfd4;background:rgba(255,255,255,.92);color:#3d2a33;font-size:24px;line-height:28px;padding:0;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.12)}
      .novea-photo-arrow-left{left:6px}.novea-photo-arrow-right{right:6px}
      .novea-photo-arrow:hover{background:#fff;border-color:#652c46}
      .novea-photo-arrow:focus-visible{outline:3px solid #652c46;outline-offset:2px}
      .novea-photo-count{position:absolute;bottom:6px;right:8px;z-index:3;background:rgba(255,255,255,.88);color:#3d2a33;font-size:11px;font-weight:700;padding:2px 7px;border-radius:10px;pointer-events:none}
      .novea-photo-thumbnails{display:flex;align-items:center;gap:8px;max-width:100%;overflow-x:auto;scrollbar-width:thin;padding:6px 2px 10px}
      .novea-photo-thumbnails button{flex:0 0 57px;width:57px;height:57px;border:2px solid #dfd0d8;background:#fff;border-radius:8px;padding:4px;cursor:pointer}
      .novea-photo-thumbnails button[aria-pressed="true"]{border-color:#652c46;box-shadow:0 0 0 1px #652c46}
      .novea-photo-thumbnails img{display:block;width:100%;height:100%;object-fit:contain}
      .novea-photo-thumbnails button:focus-visible{outline:3px solid #652c46;outline-offset:2px}
      @media(max-width:580px){.novea-photo-thumbnails button{flex-basis:52px;width:52px;height:52px}}
      @media(max-width:950px){.novea-product-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media(max-width:580px){.novea-product-grid{grid-template-columns:minmax(0,1fr)}.novea-hero{padding:25px 14px}.novea-instructions{display:grid;grid-template-columns:minmax(0,1fr);justify-items:stretch;gap:5px;max-width:480px;margin-left:auto;margin-right:auto;text-align:center}.novea-instructions>span{width:100%;padding:9px 7px;font-size:14px;line-height:1.45;min-width:0}.novea-instructions b{justify-self:center}.novea-budget{padding:17px}}
   `}</style>
 </main></HiddenPhotosContext.Provider></PulledSearchContext.Provider></PulledOffContext.Provider>;
}
