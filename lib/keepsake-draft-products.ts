import "server-only";

// Retail price 0 denotes an internal, unpriced DRAFT; never activate such records.
// 20 merchandise styles have owner-approved starting prices (Dec 5, 2026)
// after supplier template cost / US catalog shipping review. Where variants differ,
// the listed price is only the lowest style price; variant-specific suggestions
// are in keepsake-proposed-retail.ts. They are NOT final checkout prices.
// Modeled margin before overhead/tax/surcharges/returns is >=$5 using illustrative
// 2.9% + $0.30 processing; actual profitability is NOT guaranteed.
// Approved styles register as ACTIVE. Checkout and production remain separately
// gated until actual shipping and fulfillment have been verified.
export const DRAFT_PRODUCTS: ReadonlyArray<{title:string;priceCents:number;description:string;category:string}> = [
  {
    "title": "Soapstone Car Coaster",
    "priceCents": 1699,
    "description": "Crafted from highly durable and absorbent soapstone, these car coasters blend custom looks and functionality in one neat package for every car. This must-have car accessory absorbs all moisture from your cold or hot en-route drinks and looks perfect in any car interior. Choose between 1pc, 2pcs, or 4pcs to match your commuting needs.",
    "category": "Coasters"
  },
  {
    "title": "Ceramic Coaster",
    "priceCents": 1499,
    "description": "These ceramic coasters come with a non-slip, cork backing and are perfect for enjoying hot or cold drinks while protecting your table from spilling accidents. They are easy to wipe clean and come in two shapes; round and square.",
    "category": "Coasters"
  },
  {
    "title": "MDF Square Coaster",
    "priceCents": 0,
    "description": "Crafted for durability and style, this coaster measures 9cm by 9cm with a thickness of 3.17mm, featuring a natural, raw back to prevent slipping. Perfect for safeguarding surfaces, it blends functionality with a touch of elegance.",
    "category": "Coasters"
  },
  {
    "title": "Cork Back Coaster",
    "priceCents": 1299,
    "description": "This personalized photo coaster helps you market yourself the right way or uplift any table with a custom touch. Each round and square coaster is made with a high-gloss, polyester-coated hardboard top, and features a genuine cork bottom to prevent sliding.",
    "category": "Coasters"
  },
  {
    "title": "Corkwood Coaster Set",
    "priceCents": 2099,
    "description": "For dazzling customers; upgrading any home’s décor, or promoting a business – this personalized coaster set makes it all happen. With each order you get 4x coasters that come in 1x size, are made with a high-gloss top and feature a cork back to prevent sliding.",
    "category": "Coasters"
  },
  {
    "title": "Hardboard Coasters with Cork Bottom (Set of 4)",
    "priceCents": 2699,
    "description": "These glossy photo coasters protect surfaces from hot or cold drinks. Each coaster has a cork back to prevent condensation, excessive heat, or scuffs. Customize them with photos, logos, or artwork. They're great for gallery shows, art competitions, parties, weddings, or retirement celebrations. Available in sets of 4.",
    "category": "Coasters"
  },
  {
    "title": "Acrylic Keychain",
    "priceCents": 1499,
    "description": "Add a personal touch to your everyday essentials with a custom acrylic keychain, available in three authentic shapes. Made from lightweight, durable acrylic with vibrant colors and a smooth finish, they’re perfect for showcasing your design, logo, or photo. Ideal for daily use, gifting, events, or brand promotion.",
    "category": "Keychains"
  },
  {
    "title": "Heart Keychain",
    "priceCents": 899,
    "description": "Meet the daily companion that’s as durable as it is personal. Forged in high-quality stainless steel, this keychain isn't just accessory-level; it's heirloom-level in its strength and detail. It keeps your essential keys tidy and easy to manage, while its slim, lightweight profile ensures it never weighs you down. The best part? Make it truly your own. Add a personal engraving—a date, a name, a word—to turn an everyday essential into a cherished, unforgettable piece.",
    "category": "Keychains"
  },
  {
    "title": "Keyring Tag",
    "priceCents": 1699,
    "description": "Tell any keyset apart thanks to these custom keyrings. Made with high-quality hardware fittings, a TPU cover, and a robust acrylic plate, they’re as durable as they are stylish. Attach this custom key ring to any keyset like a charm or onto a bag as a custom tag to help your items stand out in the crowd.",
    "category": "Keychains"
  },
  {
    "title": "Rectangle Photo Keyring",
    "priceCents": 1999,
    "description": "Set any keyset apart with a personalized keyring. Featuring a strong swivel joint and a dog-tag style frame, this personalized photo keyring has a rectangular shape and can accommodate all your custom prints and ideas.",
    "category": "Keychains"
  },
  {
    "title": "Round Stainless Steel Keychain",
    "priceCents": 899,
    "description": "This durable, high-quality stainless steel keychain is built for long-term use. Its precision craftsmanship features smooth edges and fine detailing. Keep your keys neat and secure, or use it to carry other small items like phone straps or tools. It's compact and lightweight, making it easy to carry in a pocket, wallet, or attached to a bag.",
    "category": "Keychains"
  },
  {
    "title": "Square Keychain",
    "priceCents": 899,
    "description": "The keychain blanks are made of high-quality, durable acrylic. They are resistant to breaking or deformation, durable for long-term use, and have a good viewing angle. Product Features: These transparent acrylic keychains are perfect for personalized keychains and tags. You can design your favorite pictures, create your favorite song keychains, or other fun keychains. They are perfect for your DIY projects and artwork, and can be a thoughtful gift for friends or family. Special Note: The size da",
    "category": "Keychains"
  },
  {
    "title": "Magnets",
    "priceCents": 1399,
    "description": "Want to get your message across? Great ideas deserve to be spread, and what easier way than using custom magnets anywhere where there is a metallic surface? These strong, fast holding magnets boldly broadcast your message for all to see, get yours today!",
    "category": "Magnets"
  },
  {
    "title": "Acrylic Ornament with Ribbon",
    "priceCents": 1899,
    "description": "Help your customers touch up their homes with gorgeous personalized holiday ornaments. Each ornament comes with its own festive ribbon for easy placement and is made with acrylic material for beautiful decorations that last.",
    "category": "Ornaments"
  },
  {
    "title": "Aluminum Ornaments, 1pc",
    "priceCents": 1499,
    "description": "Bring the magic this Holiday season by becoming an ornament maker in your own right. This customizable ornament comes with a cute red ribbon for hanging and is available in two different shapes. The print goes on the front side in vivid detail, while the brushed aluminum back adds a touch of elegance.",
    "category": "Ornaments"
  },
  {
    "title": "Ceramic Ornament, 1-Pack",
    "priceCents": 1299,
    "description": "Design your own Christmas decorations to make your tree hip, traditional, or funky to suit your unique style. This custom-made Christmas ornament can be the perfect heirloom to use year after year, generation after generation. The ceramic ornament is available in circle and oval shapes. Please note: For better printing results, please avoid intricate designs. Due to the small scale of the ornament, small texts and high-detail designs may turn out blurry.",
    "category": "Ornaments"
  },
  {
    "title": "Ceramic Ornament, 4 Shapes",
    "priceCents": 1299,
    "description": "Design your own set of Christmas decorations to make your tree hip, traditional, or funky to suit your unique style. These custom-made Christmas ornaments can be the perfect heirloom to use year after year, generation after generation. The ceramic ornaments are available in heart, star, snowflake, and round shapes for you to choose from.",
    "category": "Ornaments"
  },
  {
    "title": "Ceramic Ornaments, 1-Side Print",
    "priceCents": 0,
    "description": "The ornament features your personalized artwork, photos or logos vibrantly printed on one side. Complete with gold hanging cord, this lightweight ceramic ornament will not weigh down branches. Get ready for this holiday season!",
    "category": "Ornaments"
  },
  {
    "title": "Glass Ornaments",
    "priceCents": 2199,
    "description": "Create stunning decorations with your art on these blank glass ornaments. Available in 1, 5, 10, 25, and 50-piece bundles, you can satisfy all decorating needs for your customers. All ornaments are 100% glass, one size (3.5\"/ 88.9mm), and come with beveled edges and a gold ribbon for that extra flair. Your art is transformed into a high-quality print that is visible from one side. Please note: The design may appear slightly transparent and grainy on the final product. Darker and more saturated c",
    "category": "Ornaments"
  },
  {
    "title": "Wooden Ornaments",
    "priceCents": 1499,
    "description": "Our wooden accessories are printed using UV printing. Created to add a personal decorating touch to any space around the house, these personalized wooden ornaments are packed with rustic charm. Each ornament features a handy magnetic back for effortless placement on metal surfaces, and a stylish red ribbon for effortless hanging. Available in 6 whimsical shapes. Each piece will have unique grain, color, and texture variations. Small imperfections and subtle color differences between items or bat",
    "category": "Ornaments"
  },
  {
    "title": "Puzzle (110, 252, 520, 1014-piece)",
    "priceCents": 2499,
    "description": "Add your custom artwork on this puzzle and help spend quality time with friends and family over a game everyone will love. Each puzzle comes in a glossy finish and is available in both vertical and horizontal orientations to best fit your photos and art. Your ideas are printed and laminated on sturdy chipboard backing while each pack includes a reference print to easily put the puzzle together.",
    "category": "Puzzles"
  },
  {
    "title": "Kiss-Cut Stickers",
    "priceCents": 899,
    "description": "A kiss-cut provides you with the ultimate flexibility for implementing your vision—this method cuts the sticker into any shape you desire, while leaving the back intact so that it can be smoothly peeled off the page.",
    "category": "Stickers"
  },
  {
    "title": "Cotton Canvas Tote",
    "priceCents": 2199,
    "description": "Discover the perfect blend of style and functionality with our 12-ounce, 100% cotton canvas tote bag. Designed for everyday use, this durable bag features self-fabric handles that provide comfort and ease when carrying. The gusseted bottom offers additional depth, making it ideal for holding all your essentials. With dimensions of 13\" in height, 16\" in width, and 3.5\" in depth, this spacious tote provides approximately 592 cubic inches of storage. Please note, this bag is not intended for use by",
    "category": "Tote Bags"
  },
  {
    "title": "Cotton Canvas Tote Bag",
    "priceCents": 2199,
    "description": "This 100% cotton bag comes in one size – 15\" x 16\"– perfect for everyday wear. While the canvas material will show off your designs in great colors, it's durable and will last for years. The bag features 20\" handles (made from the same canvas), making it easy to carry even with a week's worth of shopping.",
    "category": "Tote Bags"
  },
  {
    "title": "Large Cotton Canvas Tote",
    "priceCents": 5499,
    "description": "Embrace style and convenience with these durable totes, perfect for the beach, shopping, or your next big event. With open tops, contrast handles, and bottoms, these bags offer a classic and fashionable look that never goes out of style. Crafted from a robust 15.5-ounce, 100% cotton canvas body, and equipped with an 11-ounce, 100% cotton canvas handle trim and bottom, these totes promise reliability and endurance. The sturdy, reinforced webbing handles ensure comfortable carrying, while the exte",
    "category": "Tote Bags"
  },
  {
    "title": "Medium Cotton Canvas Tote",
    "priceCents": 4499,
    "description": "Introducing the ultimate tote for your adventures, whether you're heading to the beach, hitting the shops, or attending events. These durable totes feature open tops, contrast handles, and bottoms, offering a timeless and stylish look that never goes out of style. Crafted with care, the body is made from robust 15.5-ounce 100% cotton canvas, while the handle trim and bottom use a lighter 11-ounce canvas for added durability. Sturdy, reinforced webbing handles ensure you can carry all your essent",
    "category": "Tote Bags"
  },
  {
    "title": "Porcelain Square Magnet",
    "priceCents": 1899,
    "description": "This personalized refrigerator magnet was created to brush up any home with a sweet personal touch. Whether it's decorating your kitchen or any wall around the house, this 2\" square magnet can take on any photo or design and depict it with beautifully vivid colors.  .:Coating produces great color reproduction   .:2\" square porcelain with a magnet mounted to the backside   .:Glossy finish ",
    "category": "Magnets"
  },
  {
    "title": "Die-Cut Magnet",
    "priceCents": 1099,
    "description": "These custom die-cut magnets bring that bit of extra personality to any space they’re placed on. Made with the die-cut technique, these magnets are flexible and highly durable. Choose between 5 different sizes of custom die-cut magnets and get the best fit for your decorating needs. Please note that the cut line on a printed product can look slightly different than in our mockups.   .:Custom die-cut magnets made with vinyl   .:Flexible and durable material   .:The custom die-cut magnets are suit",
    "category": "Magnets"
  },
  {
    "title": "Custom Shape Magnet",
    "priceCents": 1099,
    "description": " These custom die-cut magnets bring that bit of extra personality to any space they’re placed on. Made with the die-cut technique, these magnets are flexible and highly durable. Please note that the cut line on a printed product can look slightly different than in our mockups.   .:Custom die-cut magnets made with vinyl   .:Flexible and durable material   .:The custom die-cut magnets are suitable for outdoor use   .:Black backing   .:White border ",
    "category": "Magnets"
  },
  {
    "title": "Classic Crew Neck",
    "priceCents": 2199,
    "description": "Gildan 5000.  The Gildan 5000 heavy cotton tee is a dependable classic made for everyday wear and custom printing. Its 100% cotton fabric is tightly knit to give designs sharper detail and long-lasting color. The seamless body eliminates side seams for a smoother fit, while reinforced shoulders keep the shirt in shape through repeated washes. Durable, comfortable, and print-friendly, the Gildan 5000 is a trusted staple for personalized apparel.   Disclaimer : - Due to the fabric properties, the ",
    "category": "T-Shirts"
  },
  {
    "title": "Premium Crew Neck",
    "priceCents": 2499,
    "description": "Bella+Canvas 3001.  The Bella Canvas 3001 is a classic unisex jersey short sleeve tee that fits like a well-loved favorite. Soft cotton and quality print make users fall in love with it over and over again. These t-shirts have ribbed knit collars to bolster shaping. The shoulders are tapered for a better fit over time, and dual side seams hold the garment's shape for longer.   Disclaimer : - Sleeve prints and neck labels are produced using DTF (Direct-to-Film) printing technology. This applies o",
    "category": "T-Shirts"
  },
  {
    "title": "Premium V-Neck",
    "priceCents": 2699,
    "description": "Bella+Canvas 3005. The Bella+Canva 3005 brings all-day comfort and incredible style to any wardrobe. These custom v-neck t-shirts come with a stylish V-cut and are made with a lightweight fabric that is highly breathable making it a comfy choice for any casual outing. All tees are manufactured in the US under Fair Labor Association rules for total peace of mind and garments that look good and feel good to wear.  .:The lightweight fabric (4.2 oz/yd² (142 g/m²)) of these custom v-neck t-shirts mak",
    "category": "T-Shirts"
  },
  {
    "title": "Classic Women's V-Neck",
    "priceCents": 2399,
    "description": "Gildan 5V00L.  Life's too short for boring t-shirts. These v-necks are perfect for adding a splash of personality to every outfit. Made from 100% cotton, the classic midweight fabric serves as a printing canvas for your unique designs.   Disclaimer : - Due to the fabric properties, the White color variant may appear off-white rather than bright white.  .:100% cotton   .:Medium fabric (5.3 oz/yd² (180 g/m²))   .:Semi-Fitted   .:Tear away label ",
    "category": "T-Shirts"
  }
];
