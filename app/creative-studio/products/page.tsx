"use client";
import { useState } from "react";
import Link from "next/link";
type Product = {category:string;title:string;images:string[];description:string;options:string[]};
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
  {
    "category": "Mouse Pads",
    "title": "Personalized Mouse Pad",
    "images": [],
    "description": "Create a personalized 9 × 8 inch rectangular mouse pad.",
    "options": [
      "9 × 8 inches"
    ]
  },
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
  }
];
const variantIds: Record<string, string[]> = {"Soapstone Car Coaster": ["105476", "105477"], "Ceramic Coaster": ["109346", "109347"], "MDF Square Coaster": ["118108"], "Cork Back Coaster": ["71689", "74633"], "Corkwood Coaster Set": ["72872"], "Hardboard Coasters with Cork Bottom (Set of 4)": ["149519"], "Acrylic Keychain": ["243784", "243785", "243786"], "Heart Keychain": ["147910"], "Keyring Tag": ["72762"], "Rectangle Photo Keyring": ["74997"], "Round Stainless Steel Keychain": ["149194"], "Square Keychain": ["148390"], "Magnets": ["62034", "62035", "62036"], "Personalized Mouse Pad": ["71923"], "Acrylic Ornament with Ribbon": ["99089"], "Aluminum Ornaments, 1pc": ["76255", "76256"], "Ceramic Ornament, 1-Pack": ["69368", "69369"], "Ceramic Ornament, 4 Shapes": ["68983", "69370", "74403", "74404"], "Ceramic Ornaments, 1-Side Print": ["111948", "111949", "111950", "111951"], "Glass Ornaments": ["102659", "102660", "102661", "102662", "103042"], "Wooden Ornaments": ["72960", "72961", "72962", "72963", "72964", "72965"], "Puzzle (110, 252, 520, 1014-piece)": ["87917", "87919", "87920", "87921", "87922", "87923", "87924", "87925"], "Kiss-Cut Stickers": ["45747", "45748", "45749", "45750", "45751", "45752", "45753", "45754"], "Cotton Canvas Tote": ["242375", "242376", "242377", "242378", "242379", "242380"], "Cotton Canvas Tote Bag": ["101409"], "Large Cotton Canvas Tote": ["242352", "242353"], "Medium Cotton Canvas Tote": ["242348", "242349", "242351"]};
const categories = Array.from(new Set(products.map(p=>p.category))).sort();
function optionFields(p:Product, value:string):Record<string,string> {
 if(p.category==="Puzzles") { const m=value.match(/^(\d+) pcs \(([^)]+)\)$/); if(m)return {"Piece count":m[1],Orientation:m[2]}; }
 if(p.category==="Stickers") {const [Size,Finish]=value.split(" / ");return {Size,Finish};}
 if(p.category==="Magnets") return {Shape:"Square",Size:value};
 if(p.category==="Tote Bags") {const [a,b]=value.split(" / ");return a.toLowerCase()==="one size"?{Size:a,Color:b}:{Color:a,Size:b};}
 if(p.title==="Soapstone Car Coaster") {const [Size,Quantity]=value.split(" / ");return {Size,Quantity};}
 if(p.title==="Glass Ornaments") {const [Quantity,Shape,Size]=value.split(" / ");return {Shape,Size,Quantity};}
 if(p.title==="Cork Back Coaster") {const [Shape,Size,Material]=value.split(" / ");return {Shape,Size,Material};}
 if(p.options.length>1) {const [Shape,Size]=value.split(" / ");return {Shape,Size};}
 return {"Product specification":value};
}
function VariantSelectors({product:p,option,onChange}:{product:Product;option:string;onChange:(v:string)=>void}) {
 const fields=optionFields(p,option);
 const keys=Object.keys(fields);
 return <div style={{display:"grid",gap:8}}>{keys.map((key,index)=>{
 const candidates=p.options.filter(v=>keys.slice(0,index).every(k=>optionFields(p,v)[k]===fields[k]));
 const choices=Array.from(new Set(candidates.map(v=>optionFields(p,v)[key]))).filter(Boolean);
 return choices.length>1?<label key={key} style={{fontSize:16,fontWeight:600}}>{key}<select value={fields[key]} onChange={e=>{const matches=candidates.filter(v=>optionFields(p,v)[key]===e.target.value);const best=matches.find(v=>keys.slice(index+1).every(k=>optionFields(p,v)[k]===fields[k]))||matches[0];if(best)onChange(best);}} style={{display:"block",width:"100%",marginTop:4,fontSize:16,padding:10,border:"1px solid #bbb",borderRadius:8,background:"white",color:"#333"}}>{choices.map(v=><option key={v} value={v}>{v}</option>)}</select></label>:<p key={key} style={{margin:0,fontSize:16}}><strong>{key}:</strong> {fields[key]}</p>;
 })}</div>;
}
function SelectedProductView({p,option}:{p:Product;option:string}) {
 const f=optionFields(p,option);
 const round=/round|circle/.test(option.toLowerCase())||(/round|keyring tag|car coaster/.test(p.title.toLowerCase())&&!/square/.test(option.toLowerCase()));
 const oval=/oval/.test(option.toLowerCase());
 const color=(f.Color||"").toLowerCase(); const ink=color.includes("black")?"#252525":color.includes("navy")?"#253951":color.includes("royal")?"#3159a1":color.includes("red")?"#a62d38":color.includes("grey")?"#777b80":"#e4d5b7";
 const shape=option.toLowerCase(); const fill=p.category==="Mouse Pads"?"#e7e5e1":p.category==="Magnets"?"#fafafa":"#fffdf8";
 return <svg viewBox="0 0 280 210" role="img" aria-label={p.title+" "+option+" illustrative view"} style={{width:"100%",height:"100%",maxHeight:210}}>
 {p.category==="Tote Bags"?<><path d="M105 77 V49 Q105 18 140 18 Q175 18 175 49 V77" fill="none" stroke={ink} strokeWidth="12"/><path d="M70 70 H210 L201 182 Q140 196 79 182 Z" fill={color.includes("natural/")?"#e4d5b7":ink} stroke="#aaa"/><path d="M79 168 H201 L201 182 Q140 196 79 182 Z" fill={ink}/></>:<>
 {p.category==="Ornaments"&&<path d="M140 52 C100 0 180 0 140 52" fill="none" stroke="#aa9875" strokeWidth="3"/>}
 {p.category==="Keychains"&&<><circle cx="140" cy="25" r="17" fill="none" stroke="#a5a5a5" strokeWidth="6"/><path d="M140 42 V59" stroke="#999" strokeWidth="5"/></>}
 {shape.includes("star")?<polygon points="140,48 158,91 205,94 169,124 181,170 140,144 99,170 111,124 75,94 122,91" fill={fill} stroke="#aaa"/>:shape.includes("heart")?<path d="M140 175 C115 151 65 120 78 83 Q95 48 140 82 Q185 48 202 83 C215 120 165 151 140 175Z" fill={fill} stroke="#aaa"/>:shape.includes("snowflake")?<g stroke="#d2d2d2" strokeWidth="13" strokeLinecap="round">{[0,60,120].map(a=><path key={a} d="M140 48 V178 M126 65 L140 79 L154 65 M126 161 L140 147 L154 161" transform={`rotate(${a} 140 113)`}/>)}</g>:shape.includes("tree")?<path d="M140 47 L185 105 H165 L204 153 H153 V177 H127 V153 H76 L115 105 H95Z" fill={fill} stroke="#aaa"/>:shape.includes("stocking")?<path d="M111 53 H173 V127 Q173 179 105 179 Q64 179 72 147 Q77 130 111 130Z" fill={fill} stroke="#aaa"/>:shape.includes("bell")?<path d="M140 52 Q180 52 182 113 L201 151 H79 L98 113 Q100 52 140 52Z M128 151 Q140 184 152 151" fill={fill} stroke="#aaa"/>:round||oval?<ellipse cx="140" cy="113" rx={oval?47:62} ry="62" fill={fill} stroke="#aaa"/>:<rect x={shape.includes("vertical")?96: p.category==="Mouse Pads"?65:80} y="52" width={shape.includes("vertical")?88:p.category==="Mouse Pads"?150:120} height="120" rx={p.category==="Mouse Pads"?9:5} fill={fill} stroke="#aaa"/>}
 </>}
 </svg>;
}
function ProductCard({product:p,stylePicker}:{product:Product;stylePicker:React.ReactNode}) {
 const [photo,setPhoto]=useState(0);
 const [supplier,setSupplier]=useState(false);
 const images=Array.from(new Set(p.images));
 const [option,setOption]=useState(p.options[0] || "");
 const live=p.category==="Mouse Pads";
 return <article style={{background:"white",border:"1px solid #ded8d1",borderRadius:16,padding:18,minWidth:0,display:"flex",flexDirection:"column",flex:1,gap:12,fontSize:16}}>
 <div style={{height:230,width:"100%",position:"relative",background:"#f5f2ee",borderRadius:10,overflow:"hidden",display:"grid",placeItems:"center"}}>{supplier&&images.length>0?<img src={images[photo]} alt={p.title+" supplier product example"} loading="lazy" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"contain"}}/>:<SelectedProductView p={p} option={option}/>}</div>

 <div style={{textAlign:"center",fontSize:13}}>{supplier?"Supplier example — may show another variant":"Selected option — illustrative view"}</div><div style={{display:"flex",justifyContent:"center",gap:8}}><button type="button" aria-pressed={!supplier} onClick={()=>setSupplier(false)}>Selected option</button>{images.length>0&&<button type="button" aria-pressed={supplier} onClick={()=>setSupplier(true)}>Supplier photos</button>}</div><div style={{minHeight:32,display:"flex",justifyContent:"center",gap:10,alignItems:"center",visibility:supplier&&images.length>1?"visible":"hidden"}}><button type="button" aria-label="Previous supplier photo" onClick={()=>setPhoto(i=>(i+images.length-1)%images.length)}>‹</button><span style={{fontSize:16}}>Photo {photo+1} of {images.length}</span><button type="button" aria-label="Next supplier photo" onClick={()=>setPhoto(i=>(i+1)%images.length)}>›</button></div><div style={{minHeight:76}}>{stylePicker}</div><h3 style={{fontSize:20,margin:0,minHeight:48}}>{p.category==="Stickers"?"Personalized Stickers":p.title}</h3><p style={{fontSize:16,lineHeight:1.6,margin:0,minHeight:"4.8em",display:"-webkit-box",WebkitLineClamp:3,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{p.description}</p><details style={{fontSize:15,lineHeight:1.5}}><summary style={{cursor:"pointer"}}>Product details</summary><p>{p.description}</p></details>
 <div style={{minHeight:130}}><VariantSelectors product={p} option={option} onChange={v=>{setOption(v);setPhoto(0);setSupplier(false);}} /></div>
 <div style={{marginTop:"auto",paddingTop:8,display:"flex",flexDirection:"column",minHeight:100,justifyContent:"flex-end"}}>{live?<><Link href="/creative-studio/products/mouse-pad" style={{display:"block",textAlign:"center",background:"#536c7c",color:"white",padding:12,borderRadius:8}}>Personalize</Link><p style={{textAlign:"center",fontSize:14}}>$14.99 · Free US shipping</p></>:<><Link href={`/creative-studio/products/editor?variant=${encodeURIComponent(variantIds[p.title][p.options.indexOf(option)])}`} style={{display:"block",textAlign:"center",background:"#536c7c",color:"white",padding:12,borderRadius:8}}>Personalize</Link><p style={{textAlign:"center",fontSize:14}}>Design preview only — pricing pending</p></>}</div>
 </article>;
}
function CategoryCard({category}:{category:string}) {
 const styles=products.filter(p=>p.category===category);
 const [selected,setSelected]=useState(0);
 const p=styles[selected];
 return <div style={{display:"flex",flexDirection:"column",minWidth:0,gap:8,height:"100%"}}><h2 style={{fontSize:26,margin:"0 0 4px"}}>{category}</h2><ProductCard key={category+":"+selected} product={p} stylePicker={styles.length>1?<label style={{fontSize:16,fontWeight:600}}>Choose a style<select value={selected} onChange={e=>setSelected(Number(e.target.value))} style={{display:"block",width:"100%",marginTop:6,fontSize:16,padding:10,border:"1px solid #bbb",borderRadius:8,background:"white",color:"#333"}}>{styles.map((item,i)=><option key={i} value={i}>{item.title}</option>)}</select></label>:null}/></div>;
}
export default function KeepsakeProducts(){
 const [category,setCategory]=useState("All");
 return <main style={{maxWidth:1200,margin:"0 auto",padding:"28px 18px 60px",color:"#333"}}>
 <Link href="/creative-studio">← Back to Creative Studio</Link>
 <header style={{textAlign:"center",padding:"32px 12px",background:"#EEE5D8",borderRadius:16,margin:"20px 0"}}><h1 style={{fontSize:36,margin:"0 0 12px"}}>Create a Keepsake</h1><p>Choose a product. Make it yours.</p><p>Free US shipping on available keepsakes.</p></header>
 <nav aria-label="Product categories" style={{display:"flex",flexWrap:"wrap",justifyContent:"center",gap:8,marginBottom:28}}>{["All",...categories].map(c=><button key={c} onClick={()=>setCategory(c)} aria-pressed={category===c} style={{fontSize:16,padding:"10px 15px",border:"1px solid #a8b5bd",borderRadius:24,background:category===c?"#BFD3E3":"white",color:"#333",cursor:"pointer"}}>{c}</button>)}</nav>
 <p style={{fontSize:15,color:"#666"}}>Choose a style to view its supplier photographs. Photos are examples and may not show the exact selected size, shape or finish. New styles are coming soon.</p>
 <div className="keepsake-grid" style={{marginTop:24}}>{categories.filter(c=>category==="All"||category===c).map(c=><CategoryCard key={c} category={c}/>)}</div>
 <style jsx>{` .keepsake-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px; align-items:stretch; grid-auto-rows:1fr; } @media(max-width:900px){.keepsake-grid{grid-template-columns:repeat(2,minmax(0,1fr));}} @media(max-width:580px){.keepsake-grid{grid-template-columns:minmax(0,1fr);}} `}</style>
 </main>;
}
