"use client";

import { useEffect, useState } from "react";

const pictures = [
  { id: "turtle", name: "Sea Turtle", image: "/ocean-friends-turtle-preview.png" },
  { id: "cute-octopus", name: "Cute Octopus", image: "/ocean-friends-cute-octopus-preview.png" },
  { id: "dolphin", name: "Dolphin", image: "/ocean-friends-dolphin-preview.png" },
  { id: "happy-crab", name: "Happy Crab", image: "/ocean-friends-happy-crab-preview.png" },
  { id: "seashell-friends", name: "Seashell Friends", image: "/ocean-friends-seashell-friends-preview.png" },
  { id: "shark", name: "Shark", image: "/ocean-friends-shark-preview.png" },
  { id: "smiling-jellyfish", name: "Smiling Jellyfish", image: "/ocean-friends-smiling-jellyfish-preview.png" },
  { id: "starfish", name: "Starfish", image: "/ocean-friends-starfish-preview.png" },
  { id: "tropical-fish", name: "Tropical Fish", image: "/ocean-friends-tropical-fish-preview.png" },
  { id: "whale", name: "Whale", image: "/ocean-friends-whale-preview.png" },
];

const christmasPictures = [
  {"id": "christmas_01_tree_with_garland", "name": "Tree With Garland", "image": "/christmas_01_tree_with_garland_preview.jpg"},
  {"id": "christmas_02_tree_with_bow", "name": "Tree With Bow", "image": "/christmas_02_tree_with_bow_preview.jpg"},
  {"id": "christmas_03_ornament_wreath", "name": "Ornament Wreath", "image": "/christmas_03_ornament_wreath_preview.jpg"},
  {"id": "christmas_04_holiday_fireplace", "name": "Holiday Fireplace", "image": "/christmas_04_holiday_fireplace_preview.jpg"},
  {"id": "christmas_05_classic_tree", "name": "Classic Tree", "image": "/christmas_05_classic_tree_preview.jpg"},
  {"id": "christmas_06_evergreen_wreath", "name": "Evergreen Wreath", "image": "/christmas_06_evergreen_wreath_preview.jpg"},
  {"id": "christmas_07_snowflake_ornament", "name": "Snowflake Ornament", "image": "/christmas_07_snowflake_ornament_preview.jpg"},
  {"id": "christmas_08_christmas_sleigh", "name": "Christmas Sleigh", "image": "/christmas_08_christmas_sleigh_preview.jpg"},
  {"id": "christmas_09_christmas_bells", "name": "Christmas Bells", "image": "/christmas_09_christmas_bells_preview.jpg"},
  {"id": "christmas_10_snowy_cottage", "name": "Snowy Cottage", "image": "/christmas_10_snowy_cottage_preview.jpg"},
  {
    "id": "christmas-cheerful-elf-and-christmas-tree-coloring-page",
    "name": "Cheerful Elf and Christmas Tree Coloring Page",
    "image": "/Cheerful Elf and Christmas Tree Coloring Page-preview.png"
  },
  {
    "id": "christmas-festive-christmas-mantel-coloring-page",
    "name": "Festive Christmas Mantel Coloring Page",
    "image": "/Festive Christmas Mantel Coloring Page-preview.png"
  },
  {
    "id": "christmas-festive-christmas-wreath-coloring-page",
    "name": "Festive Christmas Wreath Coloring Page",
    "image": "/Festive Christmas Wreath Coloring Page-preview.png"
  },
  {
    "id": "christmas-festive-fireplace-gifts-and-stockings",
    "name": "Festive Fireplace Gifts and Stockings",
    "image": "/Festive Fireplace Gifts and Stockings-preview.png"
  },
  {
    "id": "christmas-festive-fireplace-stocking-scene",
    "name": "Festive Fireplace Stocking Scene",
    "image": "/Festive Fireplace Stocking Scene-preview.png"
  },
  {
    "id": "christmas-festive-penguin-with-gifts-and-snowflakes",
    "name": "Festive Penguin with Gifts and Snowflakes",
    "image": "/Festive Penguin with Gifts and Snowflakes-preview.png"
  },
  {
    "id": "christmas-festive-puppy-christmas-coloring-page",
    "name": "Festive Puppy Christmas Coloring Page",
    "image": "/Festive Puppy Christmas Coloring Page-preview.png"
  },
  {
    "id": "christmas-festive-reindeer-coloring-scene",
    "name": "Festive Reindeer Coloring Scene",
    "image": "/Festive Reindeer Coloring Scene-preview.png"
  },
  {
    "id": "christmas-gingerbread-house-candy-wonderland",
    "name": "Gingerbread House Candy Wonderland",
    "image": "/Gingerbread House Candy Wonderland-preview.png"
  },
  {
    "id": "christmas-polar-bear-christmas-coloring-page",
    "name": "Polar Bear Christmas Coloring Page",
    "image": "/Polar Bear Christmas Coloring Page-preview.png"
  },
  {
    "id": "christmas-polar-bears-snowy-gift-surprise",
    "name": "Polar Bear’s Snowy Gift Surprise",
    "image": "/Polar Bear’s Snowy Gift Surprise-preview.png"
  },
  {
    "id": "christmas-santas-snowy-christmas-gift-scene",
    "name": "Santa’s Snowy Christmas Gift Scene",
    "image": "/Santa’s Snowy Christmas Gift Scene-preview.png"
  },
  {
    "id": "christmas-snowman-decorating-a-christmas-tree",
    "name": "Snowman Decorating a Christmas Tree",
    "image": "/Snowman Decorating a Christmas Tree-preview.png"
  }
];

const thanksgivingPictures = [
  {"id": "thanksgiving_01_harvest_cornucopia", "name": "Harvest Cornucopia", "image": "/thanksgiving_01_harvest_cornucopia_preview.jpg"},
  {"id": "thanksgiving_02_thanksgiving_dinner", "name": "Thanksgiving Dinner", "image": "/thanksgiving_02_thanksgiving_dinner_preview.jpg"},
  {"id": "thanksgiving_03_harvest_basket", "name": "Harvest Basket", "image": "/thanksgiving_03_harvest_basket_preview.jpg"},
  {"id": "thanksgiving_04_fruit_cornucopia", "name": "Fruit Cornucopia", "image": "/thanksgiving_04_fruit_cornucopia_preview.jpg"},
  {"id": "thanksgiving_05_pumpkin_and_wheat", "name": "Pumpkin And Wheat", "image": "/thanksgiving_05_pumpkin_and_wheat_preview.jpg"},
  {"id": "thanksgiving_06_wild_turkey", "name": "Wild Turkey", "image": "/thanksgiving_06_wild_turkey_preview.jpg"},
  {"id": "thanksgiving_07_apple_cornucopia", "name": "Apple Cornucopia", "image": "/thanksgiving_07_apple_cornucopia_preview.jpg"},
  {"id": "thanksgiving_08_pumpkin_pie", "name": "Pumpkin Pie", "image": "/thanksgiving_08_pumpkin_pie_preview.jpg"},
  {"id": "thanksgiving_09_sunflower_vase", "name": "Sunflower Vase", "image": "/thanksgiving_09_sunflower_vase_preview.jpg"},
  {"id": "thanksgiving_10_apple_basket", "name": "Apple Basket", "image": "/thanksgiving_10_apple_basket_preview.jpg"},
  { id: "thanksgiving-dinner-table", name: "Thanksgiving Dinner Table", image: "/thanksgiving-dinner-table-preview.png" },
  { id: "thanksgiving-family-thanksgiving-dinner", name: "Family Thanksgiving Dinner", image: "/thanksgiving-family-thanksgiving-dinner-preview.png" },
  { id: "thanksgiving-feast", name: "Thanksgiving Feast", image: "/thanksgiving-feast-preview.png" },
  { id: "thanksgiving-harvest-boy", name: "Harvest Boy", image: "/thanksgiving-harvest-boy-preview.png" },
  { id: "thanksgiving-pilgrim-children", name: "Pilgrim Children", image: "/thanksgiving-pilgrim-children-preview.png" },
  { id: "thanksgiving-turkey-and-cornucopia", name: "Turkey and Cornucopia", image: "/thanksgiving-turkey-and-cornucopia-preview.png" },
  { id: "thanksgiving-turkey-family", name: "Turkey Family", image: "/thanksgiving-turkey-family-preview.png" },
];

const cozyPictures = [
  {"id": "cozy-cat-reading-nook", "name": "Cozy Cat Reading Nook", "image": "/cozy-cat-reading-nook-preview.png"},
  {"id": "cozy-cat-window-seat-retreat", "name": "Cozy Cat Window Seat Retreat", "image": "/cozy-cat-window-seat-retreat-preview.png"},
  {"id": "cozy-cottage-kitchen-baking-scene", "name": "Cozy Cottage Kitchen Baking Scene", "image": "/cozy-cottage-kitchen-baking-scene-preview.png"},
  {"id": "cozy-crafting-nook-still-life", "name": "Cozy Crafting Nook Still Life", "image": "/cozy-crafting-nook-still-life-preview.png"},
  {"id": "cozy-fireplace-reading-nook", "name": "Cozy Fireplace Reading Nook", "image": "/cozy-fireplace-reading-nook-preview.png"},
  {"id": "cozy-heart-themed-kitchen-baking-scene", "name": "Cozy Heart Themed Kitchen Baking Scene", "image": "/cozy-heart-themed-kitchen-baking-scene-preview.png"},
  {"id": "cozy-heartfelt-baking-kitchen", "name": "Cozy Heartfelt Baking Kitchen", "image": "/cozy-heartfelt-baking-kitchen-preview.png"},
  {"id": "cozy-rainy-window-nook", "name": "Cozy Rainy Window Nook", "image": "/cozy-rainy-window-nook-preview.png"},
  {"id": "cozy-reading-nook-with-cat", "name": "Cozy Reading Nook with Cat", "image": "/cozy-reading-nook-with-cat-preview.png"},
];

const flowersPictures = [
  {"id": "flowers-ornate-butterfly-in-a-blooming-garden", "name": "Ornate Butterfly in a Blooming Garden", "image": "/flowers-ornate-butterfly-in-a-blooming-garden-preview.png"},
  {"id": "flowers-ornate-butterfly-over-floral-bouquet", "name": "Ornate Butterfly Over Floral Bouquet", "image": "/flowers-ornate-butterfly-over-floral-bouquet-preview.png"},
  {"id": "flowers-tropical-garden-with-butterflies", "name": "Tropical Garden with Butterflies", "image": "/flowers-tropical-garden-with-butterflies-preview.png"},
  {"id": "flowers-botanical-bouquet-with-butterfly-and-bow", "name": "Botanical Bouquet with Butterfly and Bow", "image": "/flowers-botanical-bouquet-with-butterfly-and-bow-preview.png"},
  {"id": "flowers-botanical-bouquet-with-butterfly", "name": "Botanical Bouquet with Butterfly", "image": "/flowers-botanical-bouquet-with-butterfly-preview.png"},
  {"id": "flowers-botanical-hibiscus-and-butterfly-garden", "name": "Botanical Hibiscus and Butterfly Garden", "image": "/flowers-botanical-hibiscus-and-butterfly-garden-preview.png"},
  {"id": "flowers-botanical-lily-bouquet-with-butterfly", "name": "Botanical Lily Bouquet with Butterfly", "image": "/flowers-botanical-lily-bouquet-with-butterfly-preview.png"},
  {"id": "flowers-butterfly-among-garden-blooms", "name": "Butterfly Among Garden Blooms", "image": "/flowers-butterfly-among-garden-blooms-preview.png"},
  {"id": "flowers-butterfly-on-a-hibiscus-garden", "name": "Butterfly on a Hibiscus Garden", "image": "/flowers-butterfly-on-a-hibiscus-garden-preview.png"},
  {"id": "flowers-daisy-garden-with-ornate-butterfly", "name": "Daisy Garden with Ornate Butterfly", "image": "/flowers-daisy-garden-with-ornate-butterfly-preview.png"},
  {"id": "flowers-detailed-floral-bouquet-in-mason-jar", "name": "Detailed Floral Bouquet in Mason Jar", "image": "/flowers-detailed-floral-bouquet-in-mason-jar-preview.png"},
  {"id": "flowers-floral-mason-jar-coloring-page", "name": "Floral Mason Jar Coloring Page", "image": "/flowers-floral-mason-jar-coloring-page-preview.png"},
  {"id": "flowers-hibiscus-bouquet-with-butterfly", "name": "Hibiscus Bouquet with Butterfly", "image": "/flowers-hibiscus-bouquet-with-butterfly-preview.png"},
  {"id": "flowers-hibiscus-garden-with-butterfly", "name": "Hibiscus Garden with Butterfly", "image": "/flowers-hibiscus-garden-with-butterfly-preview.png"},
  {"id": "flowers-intricate-botanical-blooms-and-butterflies", "name": "Intricate Botanical Blooms and Butterflies", "image": "/flowers-intricate-botanical-blooms-and-butterflies-preview.png"},
  {"id": "flowers-intricate-floral-bouquet-with-butterfly", "name": "Intricate Floral Bouquet with Butterfly", "image": "/flowers-intricate-floral-bouquet-with-butterfly-preview.png"},
];

const farmPictures = [
  {
    "id": "farm_01_cow",
    "name": "Cow",
    "image": "/farm_01_cow_preview.jpg"
  },
  {
    "id": "farm_02_horse",
    "name": "Horse",
    "image": "/farm_02_horse_preview.jpg"
  },
  {
    "id": "farm_03_sheep",
    "name": "Sheep",
    "image": "/farm_03_sheep_preview.jpg"
  },
  {
    "id": "farm_04_goat",
    "name": "Goat",
    "image": "/farm_04_goat_preview.jpg"
  },
  {
    "id": "farm_05_pig",
    "name": "Pig",
    "image": "/farm_05_pig_preview.jpg"
  },
  {
    "id": "farm_06_rabbit",
    "name": "Rabbit",
    "image": "/farm_06_rabbit_preview.jpg"
  },
  {
    "id": "farm_07_duck",
    "name": "Duck",
    "image": "/farm_07_duck_preview.jpg"
  },
  {
    "id": "farm_08_rooster",
    "name": "Rooster",
    "image": "/farm_08_rooster_preview.jpg"
  },
  {
    "id": "farm_09_hen",
    "name": "Hen",
    "image": "/farm_09_hen_preview.jpg"
  },
  {
    "id": "farm_10_goose",
    "name": "Goose",
    "image": "/farm_10_goose_preview.jpg"
  },
  {
    "id": "farm_11_donkey",
    "name": "Donkey",
    "image": "/farm_11_donkey_preview.jpg"
  },
  {
    "id": "farm_12_llama",
    "name": "Llama",
    "image": "/farm_12_llama_preview.jpg"
  },
  {
    "id": "farm_13_alpaca",
    "name": "Alpaca",
    "image": "/farm_13_alpaca_preview.jpg"
  },
  {
    "id": "farm_14_turkey",
    "name": "Turkey",
    "image": "/farm_14_turkey_preview.jpg"
  },
  {
    "id": "farm_15_calf",
    "name": "Calf",
    "image": "/farm_15_calf_preview.jpg"
  },
  {
    "id": "farm_16_foal",
    "name": "Foal",
    "image": "/farm_16_foal_preview.jpg"
  },
  {
    "id": "farm_17_lamb",
    "name": "Lamb",
    "image": "/farm_17_lamb_preview.jpg"
  },
  {
    "id": "farm_18_chick",
    "name": "Chick",
    "image": "/farm_18_chick_preview.jpg"
  },
  {
    "id": "farm_19_cat",
    "name": "Cat",
    "image": "/farm_19_cat_preview.jpg"
  },
  {
    "id": "farm_20_dog",
    "name": "Dog",
    "image": "/farm_20_dog_preview.jpg"
  }
];

const woodlandPictures = [
  {
    "id": "woodland_01_baby_deer",
    "name": "Baby Deer",
    "image": "/woodland_01_baby_deer_preview.jpg"
  },
  {
    "id": "woodland_02_bunny_rabbit",
    "name": "Bunny Rabbit",
    "image": "/woodland_02_bunny_rabbit_preview.jpg"
  },
  {
    "id": "woodland_03_little_fox",
    "name": "Little Fox",
    "image": "/woodland_03_little_fox_preview.jpg"
  },
  {
    "id": "woodland_04_hedgehog",
    "name": "Hedgehog",
    "image": "/woodland_04_hedgehog_preview.jpg"
  },
  {
    "id": "woodland_05_squirrel",
    "name": "Squirrel",
    "image": "/woodland_05_squirrel_preview.jpg"
  },
  {
    "id": "woodland_06_owl",
    "name": "Owl",
    "image": "/woodland_06_owl_preview.jpg"
  },
  {
    "id": "woodland_07_raccoon",
    "name": "Raccoon",
    "image": "/woodland_07_raccoon_preview.jpg"
  },
  {
    "id": "woodland_08_bear_cub",
    "name": "Bear Cub",
    "image": "/woodland_08_bear_cub_preview.jpg"
  },
  {
    "id": "woodland_09_beaver",
    "name": "Beaver",
    "image": "/woodland_09_beaver_preview.jpg"
  },
  {
    "id": "woodland_10_chipmunk",
    "name": "Chipmunk",
    "image": "/woodland_10_chipmunk_preview.jpg"
  },
  {
    "id": "woodland_11_badger",
    "name": "Badger",
    "image": "/woodland_11_badger_preview.jpg"
  },
  {
    "id": "woodland_12_skunk",
    "name": "Skunk",
    "image": "/woodland_12_skunk_preview.jpg"
  },
  {
    "id": "woodland_13_woodpecker",
    "name": "Woodpecker",
    "image": "/woodland_13_woodpecker_preview.jpg"
  },
  {
    "id": "woodland_14_moose",
    "name": "Moose",
    "image": "/woodland_14_moose_preview.jpg"
  },
  {
    "id": "woodland_15_wolf_pup",
    "name": "Wolf Pup",
    "image": "/woodland_15_wolf_pup_preview.jpg"
  },
  {
    "id": "woodland_16_bobcat",
    "name": "Bobcat",
    "image": "/woodland_16_bobcat_preview.jpg"
  },
  {
    "id": "woodland_17_otter",
    "name": "Otter",
    "image": "/woodland_17_otter_preview.jpg"
  },
  {
    "id": "woodland_18_forest_turtle",
    "name": "Forest Turtle",
    "image": "/woodland_18_forest_turtle_preview.jpg"
  },
  {
    "id": "woodland_19_frog",
    "name": "Frog",
    "image": "/woodland_19_frog_preview.jpg"
  },
  {
    "id": "woodland_20_butterfly",
    "name": "Butterfly",
    "image": "/woodland_20_butterfly_preview.jpg"
  }
];

const allPictures = [...christmasPictures, ...cozyPictures, ...flowersPictures, ...farmPictures, ...pictures, ...thanksgivingPictures, ...woodlandPictures];
const activityCards = [
  {
    "id": "activity_puzzles_and_mazes",
    "label": "Puzzles & Mazes",
    "color": "#CADCEB",
    "emoji": "🧩"
  },
  {
    "id": "activity_little_learners",
    "label": "Little Learners",
    "color": "#CDE4D8",
    "emoji": "🔢"
  },
  {
    "id": "activity_word_fun",
    "label": "Word Fun",
    "color": "#F0D2C3",
    "emoji": "🔤"
  },
  {
    "id": "activity_creative_activities",
    "label": "Creative Activities",
    "color": "#E4D9EA",
    "emoji": "✏️"
  },
  {
    "id": "activity_seasonal_fun",
    "label": "Seasonal Fun",
    "color": "#F4DCCC",
    "emoji": "🍂"
  },
  {
    "id": "activity_brain_games",
    "label": "Brain Games",
    "color": "#EADCC7",
    "emoji": "💡"
  }
];
// New standalone FREE worksheets are deliberately kept outside the paid basket.
// Every selection is an actual US Letter PDF generated at download time.
const freePracticeExtras = [
  {id:"cursive-loops",name:"Cursive Loop Warm-Ups",kind:"Cursive Practice"},
  {id:"cursive-waves",name:"Smooth Cursive Waves",kind:"Cursive Practice"},
  {id:"cursive-joins",name:"Connected Cursive Humps",kind:"Cursive Practice"},
  {id:"cursive-ovals",name:"Cursive Oval Practice",kind:"Cursive Practice"},
  {id:"cursive-baseline",name:"Cursive Flow & Baselines",kind:"Cursive Practice"},
  {id:"letter-practice",name:"Letter Writing Practice",kind:"Learning & Games"},
  {id:"counting",name:"Count the Snowflakes",kind:"Learning & Games"},
  {id:"addition",name:"Winter Addition",kind:"Learning & Games"},
  {id:"subtraction",name:"Winter Subtraction",kind:"Learning & Games"},
  {id:"patterns",name:"Finish the Pattern",kind:"Learning & Games"},
  {id:"word-search",name:"Winter Word Search",kind:"Learning & Games"},
  {id:"scramble",name:"Holiday Word Scramble",kind:"Learning & Games"},
  {id:"shapes",name:"Match the Shapes",kind:"Learning & Games"},
  {id:"drawing",name:"Winter Drawing Prompts",kind:"Learning & Games"},
] as const;

const activityPictures = activityCards.flatMap(card => Array.from({ length: 20 }, (_, i) => {
  const number = String(i + 1).padStart(2, "0");
  const id = `${card.id}_${number}`;
  return { id, name: `${card.label} — ${number}`, image: `/activities/${id}_preview.jpg` };
}));

const basketPictures = [...allPictures, ...activityPictures];

const selectionCatalog = [
  ...[[pictures, "Ocean Friends"], [farmPictures, "Farm Friends"], [woodlandPictures, "Woodland Friends"], [christmasPictures, "Christmas"], [thanksgivingPictures, "Thanksgiving"], [cozyPictures, "Cozy Little Moments"], [flowersPictures, "Flowers & Butterflies"]].flatMap(([items, label]) => (items as typeof pictures).map(p => ({ ...p, collection: label as string }))),
  ...Object.entries({ brain_games: "Brain Games", creative_activities: "Creative Activities", little_learners: "Little Learners", puzzles_and_mazes: "Puzzles & Mazes", seasonal_fun: "Seasonal Fun", word_fun: "Word Fun" }).flatMap(([key, label]) => Array.from({ length: 20 }, (_, i) => {
    const number = String(i + 1).padStart(2, "0");
    const id = `activity_${key}_${number}`;
    return { id, name: `${label} — ${number}`, collection: label, image: `/activities/${id}_preview.jpg` };
  })),
];

const bundles = [
  { count: 2, price: 149, label: "Mini Bundle", color: "#F2DED2" },
  { count: 5, price: 299, label: "Little Bundle", color: "#DAE9DF" },
  { count: 10, price: 499, label: "Happy Bundle", color: "#CADCEB" },
  { count: 20, price: 799, label: "Mega Bundle", color: "#E4D9EA" },
];

function money(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export default function ActivityCenter() {
  const [collection, setCollection] = useState<string>("activity_puzzles_and_mazes");
  const [freePracticeFilter,setFreePracticeFilter]=useState("All");
  const [chooser, setChooser] = useState(true);
  const [preferredSize, setPreferredSize] = useState(2);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [viewSelections, setViewSelections] = useState(false);
  const [showPictures, setShowPictures] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("collection");
    const requestedSize = Number(params.get("bundle"));
    const validSize = [2, 5, 10, 20].includes(requestedSize);
    if (validSize) setPreferredSize(requestedSize);
    if (requested && activityCards.some(card => card.id === requested)) {
      setCollection(requested);
      setChooser(false);
    }
    try {
      const saved = JSON.parse(sessionStorage.getItem("novea-basket-v1") || "null");
      if (saved && [2, 5, 10, 20].includes(saved.bundleSize) && Array.isArray(saved.selected)) {
        const allowed = new Set(basketPictures.map(p => p.id));
        const ids = saved.selected.filter((id: unknown): id is string => typeof id === "string" && allowed.has(id));
        setPreferredSize(validSize ? requestedSize : ([2, 5, 10, 20].includes(saved.preferredSize) ? saved.preferredSize : saved.bundleSize));
        setSelected(Array.from(new Set<string>(ids)).slice(0, 20));
      }
    } catch { /* Storage may be unavailable. */ }
    setReady(true);
  }, []);


  const bundleSize = bundles.find(item => item.count >= Math.max(preferredSize, selected.length))!.count;

  useEffect(() => {
    if (!ready) return;
    try {
      sessionStorage.setItem("novea-basket-v1", JSON.stringify({ bundleSize, preferredSize, selected }));
    } catch { /* Shopping still works without storage. */ }
  }, [ready, bundleSize, preferredSize, selected]);

  const bundle = bundles.find((item) => item.count === bundleSize)!;
  const remaining = bundleSize - selected.length;

  function chooseBundle(count: number) {
    if (count < selected.length) {
      setNotice(`Remove pictures from your basket before choosing a ${count}-page bundle.`);
      return;
    }
    setPreferredSize(count);
    setNotice("");
    setError("");
  }

  function togglePicture(id: string) {
    if (loading) return;
    setError("");
    const next = selected.includes(id) ? selected.filter(item => item !== id) : selected.length < 20 ? [...selected, id] : selected;
    const nextBundle = bundles.find(item => item.count >= Math.max(preferredSize, next.length))!;
    setNotice(nextBundle.count > bundleSize ? `Upgraded to ${nextBundle.label} — ${money(nextBundle.price)}.` : nextBundle.count < bundleSize ? `Changed to ${nextBundle.label} — ${money(nextBundle.price)}.` : "");
    setSelected(next);
  }

  async function handleCheckout() {
    if (selected.length !== bundleSize) {
      setError(`Please choose exactly ${bundleSize} pictures.`);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          selectedPictures: selected,
          collection,
          returnPage: "activity-center",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to start checkout");
      }

      if (!data.url) {
        throw new Error("Checkout URL is missing");
      }

      window.location.assign(data.url);
    } catch (err) {
      console.error("Checkout error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Checkout is temporarily unavailable."
      );
      setLoading(false);
    }
  }

  if (!ready) return null;

  return (
    <main className="coloring-accessible"
      style={{
        minHeight: "100vh",
        backgroundColor: "#FFF7ED",
        padding: "16px 12px",
        textAlign: "center",
        fontFamily: "Arial, sans-serif",
        color: "#492D35",
        fontSize: "1.125rem",
        lineHeight: 1.6,
      }}
    >
      <div className="shop-announcement">A LITTLE HAPPINESS GOES A LONG WAY ✨</div>
      <header className="shop-header">
        <a href="/" className="shop-logo">NOVÉA ODELIS<span>PRINTABLES</span></a>
        <p>Inspired by Life. Created with Love.</p>
        <nav aria-label="Main navigation">
          <a href="/">HOME</a>
          <a href="/coloring-pages">COLORING PAGES</a>
          <a href="/activity-center" aria-current="page">ACTIVITY CENTER</a>
          <a href="/calendars">CALENDARS</a>
          <a href="/free-printables">FREE PRINTABLES</a>
          <a href="/pricing">PRICING</a>
        </nav>
      </header>
      <div className="back-to-shop-row">
        <button className="back-to-shop" type="button" disabled={loading} onClick={() => { window.location.assign("/#shop"); }}>Home</button>
      </div>
      <h1 className="shop-title">Activity Center</h1>
      <h2 style={{ fontFamily: "Georgia, serif", fontSize: "clamp(24px, 5vw, 36px)", fontWeight: "normal", margin: "12px 0" }}>Build Your Bundle</h2>
      <section className="bundle-picker" aria-label="Choose your bundle">
        {bundles.map(item => (
          <button key={item.count} type="button" disabled={loading} aria-pressed={bundleSize === item.count} onClick={() => chooseBundle(item.count)} style={{ background: bundleSize === item.count ? "#652C46" : item.color, color: bundleSize === item.count ? "#FFF7ED" : "#492D35" }}>
            <strong>{item.label.replace(" Bundle", "")}</strong>
            <span>{item.count} pages</span>
            <strong className="bundle-price">{money(item.price)}</strong>
            <span className="per-page">~{Math.round(item.price / item.count)}¢/page</span>
            <span className="value-label">{item.count === 20 ? "Best Value" : " "}</span>
          </button>
        ))}
      </section>
      <div className="shopping-bar">
        <div className="basket-status" aria-live="polite" aria-atomic="true">
          <strong>{selected.length} of {bundleSize} selected</strong>
          <span>{bundle.label} · {money(bundle.price)}</span>
          <span>{remaining === 0 ? "Ready for checkout" : `Choose ${remaining} more`}</span>
        </div>
        <button type="button" aria-expanded={viewSelections} aria-controls="selection-panel" disabled={loading || (!selected.length && !viewSelections)} onClick={() => setViewSelections(!viewSelections)}>{viewSelections ? "Hide" : "View"} ({selected.length})</button>
        <button type="button" disabled={!selected.length || loading} onClick={() => { setViewSelections(false); requestAnimationFrame(() => document.getElementById("basket")?.scrollIntoView({ block: "start" })); }}>Review Basket</button>
        {selected.length === bundleSize && (
          <button type="button" className="quick-checkout" disabled={loading} onClick={handleCheckout}>
            {loading ? "Opening checkout..." : `Checkout — ${money(bundle.price)} `}
          </button>
        )}
        {viewSelections && <section id="selection-panel" className="selection-panel" aria-label="My selections">
          <div className="selection-heading"><strong>My Selections</strong><button type="button" onClick={() => setViewSelections(false)} aria-label="Close selections">✕</button></div>
          <div className="selection-modes">
            <button type="button" aria-pressed={!showPictures} onClick={() => setShowPictures(false)}>Title &amp; Collection</button>
            <button type="button" aria-pressed={showPictures} onClick={() => setShowPictures(true)}>Pictures</button>
          </div>
          <div className="selection-list">
            {!selected.length && <p>No printables selected yet.</p>}
            {selected.map(id => {
              const item = selectionCatalog.find(p => p.id === id);
              return <div className="selection-item" key={id}>
                {showPictures && item && <img src={encodeURI(item.image)} alt={`${item.name} preview`} loading="lazy" />}
                <div className="selection-name"><strong>{item?.name ?? id}</strong><span>{item?.collection ?? "Printable"}</span></div>
                <button type="button" disabled={loading} aria-label={`Remove ${item?.name ?? id}`} onClick={() => togglePicture(id)}>✕</button>
              </div>;
            })}
          </div>
          <button className="selection-continue" type="button" onClick={() => setViewSelections(false)}>Continue Shopping</button>
        </section>}

        {notice && <span className="bundle-notice" role="status">{notice}</span>}
      </div>
      <p style={{ fontSize: "0.95rem", margin: "12px 0" }}>Mix &amp; match coloring pages and activities. Your selections stay in your basket.</p>
      {chooser ? (
        <section aria-label="Choose a collection" className="collection-chooser">
          <h2>Choose a collection</h2>
          <div className="collection-grid">
            {activityCards.map(item => <button key={item.id} type="button" disabled={loading} style={{ background: item.color }} onClick={() => { setCollection(item.id); setChooser(false); setError(""); }}><span aria-hidden="true" style={{ fontSize: "1.6rem" }}>{item.emoji}</span><strong>{item.label}</strong><span>20 activities</span></button>)}
          </div>
        </section>
      ) : <>
      <h2 style={{ color: "#652C46", fontWeight: "normal", fontFamily: "Georgia, serif", fontSize: "1.5rem" }}>{activityCards.find(card => card.id === collection)?.label}</h2>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
          gap: "22px",
          maxWidth: "1100px",
          margin: "35px auto",
        }}
      >
        {activityPictures.filter(picture => picture.id.startsWith(`${collection}_`)).map((picture) => {
          const isSelected = selected.includes(picture.id);
          const isDisabled =
            loading || (selected.length >= 20 && !isSelected);

          return (
            <button
              key={picture.id}
              type="button"
              onClick={() => togglePicture(picture.id)}
              disabled={isDisabled}
              aria-pressed={isSelected}
              style={{
                backgroundColor: "transparent",
                padding: "0",
                borderRadius: "14px",
                border: "none",
                alignSelf: "start",
                cursor: isDisabled ? "default" : "pointer",
                opacity: 1,
                color: "#492D35",
                fontFamily: "inherit",
              }}
            >
              <span style={{ display: "block", backgroundColor: "transparent", padding: "0", borderRadius: "0", outline: isSelected ? "3px solid #652C46" : "none", outlineOffset: "3px" }}>
              <img
                src={encodeURI(picture.image)}
                loading="lazy"
                alt={`${picture.name} activity preview`}
                style={{
                  display: "block",
                  width: "100%",
                  height: "auto",
                  borderRadius: "0",
                }}
              />
              </span>

              <span
                style={{
                  display: "block",
                  marginTop: "15px",
                  fontSize: "1.125rem",
                  fontWeight: "bold",
                }}
              >
                {picture.name}
              </span>

              <span
                style={{
                  display: "block",
                  marginTop: "8px",
                  color: isSelected ? "#652C46" : "#492D35",
                  fontSize: "1rem",
                }}
              >
                {isSelected ? "✓ Selected" : isDisabled ? "Unavailable" : "Select activity"}
              </span>
            </button>
          );
        })}
      </div>

      </>}

      <section className="free-practice" aria-labelledby="practice-title" id="free-practice">
        <h2 id="practice-title">Practice &amp; Play — Free Extras</h2>
        <p>More ways to learn and create, including cursive handwriting warm-ups. Each worksheet is an actual US Letter PDF you can print at home, with no payment or sign-in.</p>
        <div className="free-practice-filters" aria-label="Filter free practice sheets">
          {["All","Cursive Practice","Learning & Games"].map(kind=><button type="button" key={kind}
            aria-pressed={freePracticeFilter===kind} onClick={()=>setFreePracticeFilter(kind)}>{kind}</button>)}
        </div>
        <div className="free-practice-grid">
          {freePracticeExtras.filter(item=>freePracticeFilter==="All"||item.kind===freePracticeFilter).map(item=>(
            <article className="free-practice-card" key={item.id}>
              <img loading="lazy" alt={item.name+" printable preview"}
                src={"/api/learning-sheet?id="+item.id+"&format=svg"}/>
              <h3>{item.name}</h3>
              <p>{item.kind} · Always Free</p>
              <a href={"/api/learning-sheet?id="+item.id+"&format=pdf"} download={"novea-"+item.id+".pdf"}>Download Free PDF</a>
            </article>
          ))}
        </div>
        <p className="free-practice-note">These free extras are separate from the paid printable bundles above.</p>
      </section>

      {selected.length > 0 && (
      <section id="basket"
        style={{
          scrollMarginTop: "155px",
          backgroundColor: "#F5EDE3",
          maxWidth: "600px",
          margin: "40px auto",
          padding: "30px 20px",
          borderRadius: "16px",
          boxShadow: "0 3px 15px #652C460C",
        }}
      >
        <h2 style={{ color: "#652C46", fontWeight: "normal" }}>
          Your {bundle.label}
        </h2>

        <p>Your basket — {selected.length} of {bundleSize} pages</p>
        <ul style={{ listStyle: "none", padding: 0, textAlign: "left" }}>
          {selected.map(id => {
            const picture = basketPictures.find(p => p.id === id);
            return <li key={id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", padding: "8px 0" }}>
              <span style={{ overflowWrap: "anywhere", minWidth: 0 }}>{picture?.name ?? id}</span>
              <button className="basket-action" type="button" aria-label={`Remove ${picture?.name ?? id}`} disabled={loading} onClick={() => togglePicture(id)}>Remove</button>
            </li>;
          })}
        </ul>
        <button className="basket-action" type="button" disabled={loading} onClick={() => { setSelected([]); setError(""); setNotice(""); }}>Clear basket</button>
        <div style={{ fontSize: "2rem", fontWeight: "bold", marginTop: "15px" }}>
          {money(bundle.price)}
        </div>

        <p>
          {selected.length === bundleSize
            ? `Your ${bundleSize} printables are ready!`
            : `Choose ${remaining} more picture(s).`}
        </p>

        <button
          type="button"
          onClick={handleCheckout}
          disabled={loading || selected.length !== bundleSize}
          style={{
            backgroundColor: "#652C46",
            color: "#FFF7ED",
            padding: "15px 30px",
            border: "none",
            borderRadius: "25px",
            fontSize: "1.125rem",
            fontWeight: 600,
            cursor:
              loading || selected.length !== bundleSize
                ? "not-allowed"
                : "pointer",
            opacity:
              loading || selected.length !== bundleSize ? 0.5 : 1,
          }}
        >
          {loading
            ? "Opening checkout..."
            : `Checkout — ${money(bundle.price)}`}
        </button>

        {error && (
          <p role="alert" style={{ color: "#b42318", marginTop: "18px" }}>
            {error}
          </p>
        )}
      </section>

      )}
      <section aria-labelledby="personal-use-heading" style={{ backgroundColor: "#EADBC8", color: "#492D35", borderRadius: "16px", padding: "20px", maxWidth: "650px", margin: "30px auto", lineHeight: 1.7 }}>
        <h2 id="personal-use-heading" style={{ color: "#652C46", fontSize: "1.5rem", margin: "0 0 12px" }}>♡ Made with Love, for Personal Use</h2>
        <p style={{ margin: "0 0 12px" }}>Your purchased printables may be printed as often as you like for personal use. Please do not share, redistribute, resell or upload the digital files elsewhere.</p>
        <p style={{ margin: 0 }}>Thank you for supporting NOVÉA ODELIS PRINTABLES!</p>
      </section>

      <p style={{ color: "#492D35", fontSize: "1rem" }}>
        ♡ Printable PDFs · Instant downloads · Made with love
      </p>
      <style jsx>{`
        .coloring-accessible { overflow-wrap: anywhere; }
        .shop-announcement { margin: -16px -12px 0; background: #EADBC8; color: #652C46; padding: 11px; font-size: .875rem; letter-spacing: 1px; }
        .shop-header { margin: 0 -12px; padding: 28px 16px 20px; border-bottom: 1px solid #DCC9B3; }
        .coloring-accessible .shop-logo { display: inline-block; padding: 0; text-decoration: none; font-family: Georgia, serif; font-size: clamp(1.65rem, 5vw, 3.5rem); font-weight: bold; color: #652C46; letter-spacing: .045em; line-height: 1.2; }
        .shop-logo span { display: flex; align-items: center; justify-content: center; gap: 12px; font-family: Arial, sans-serif; font-size: .9rem; letter-spacing: .25em; margin-top: 10px; }
        .shop-logo span::before, .shop-logo span::after { content: ''; height: 1px; width: 45px; background: #652C46; }
        .shop-header p { font-family: Georgia, serif; font-style: italic; color: #652C46; margin: 12px 0; font-size: 1rem; }
        .shop-header nav { display: flex; justify-content: center; flex-wrap: wrap; gap: 10px; }
        .coloring-accessible .shop-header nav a { background: #EADBC8; color: #652C46; border-radius: 30px; padding: 10px 18px; font-size: .875rem; font-weight: 600; text-decoration: none; }
        .coloring-accessible .shop-header nav a:hover { background: #DECBB3; }
        .coloring-accessible .shop-header nav a[aria-current="page"] { background: #652C46; color: #FFF7ED; }
        .back-to-shop-row { max-width: 1100px; margin: 12px auto 0; text-align: left; }
        .back-to-shop { background: #EADBC8; color: #652C46; border: 0; border-radius: 30px; padding: 10px 18px; font-size: .875rem; font-weight: 600; cursor: pointer; }
        .back-to-shop:hover:not(:disabled) { background: #DECBB3; }
        .back-to-shop:disabled { opacity: .5; cursor: not-allowed; }
        .shop-title { font-family: Georgia, serif; font-weight: normal; color: #652C46; font-size: clamp(1.8rem, 4vw, 2.8rem); margin: 24px 0 8px; }
        @media (max-width: 600px) { .coloring-accessible .shop-header nav a { font-size: .75rem; padding: 10px 12px; } }
        .bundle-picker { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; max-width: 640px; margin: 8px auto 12px; }
        .bundle-picker button { min-width: 0; border: 0; border-radius: 8px; padding: 10px 2px; font-size: .85rem; cursor: pointer; }
        .bundle-picker .bundle-price { font-size: 1.2rem; }
        .bundle-picker .per-page, .bundle-picker .value-label { font-size: .7rem; }
        .bundle-picker .value-label { font-weight: bold; }
        .bundle-picker span, .bundle-picker strong, .collection-grid span, .collection-grid strong { display: block; }
        .shopping-bar { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 6px; padding: 6px; background: #652C46; color: #FFF7ED; border-radius: 10px; max-width: 720px; margin: 0 auto; font-size: .9rem; }
        .shopping-bar button { background: #FFF7ED; color: #652C46; border: 0; border-radius: 8px; padding: 8px 12px; cursor: pointer; font-weight: 600; }
        .shopping-bar .quick-checkout { background: #F7DDA7; color: #492D35; font-weight: 800; padding: 10px 16px; box-shadow: 0 2px 6px #00000026; }
        .shopping-bar .quick-checkout:hover:not(:disabled) { background: #FFE9BC; }
        .shopping-bar button:focus-visible { outline: 3px solid #F7DDA7; outline-offset: 2px; }
        .selection-panel { flex: 1 0 100%; box-sizing: border-box; min-width: 0; background: #FFF7ED; color: #492D35; border-radius: 8px; padding: 8px; text-align: left; }
        .selection-heading, .selection-modes, .selection-item { display: flex; align-items: center; gap: 8px; }
        .selection-heading { justify-content: space-between; color: #652C46; }
        .selection-modes button { flex: 1; background: #EADBC8; }
        .selection-modes button[aria-pressed="true"] { background: #652C46; color: #FFF7ED; }
        .selection-list { max-height: 32vh; max-height: 32dvh; overflow-y: auto; overscroll-behavior: contain; }
        .selection-item { border-bottom: 1px solid #EADBC8; padding: 6px 0; }
        .selection-item img { width: 76px; height: 96px; object-fit: contain; background: white; flex-shrink: 0; }
        .selection-name { flex: 1; min-width: 0; line-height: 1.35; }
        .selection-name span { display: block; font-size: .78rem; }
        .selection-item button, .selection-heading button { flex-shrink: 0; min-width: 44px; }
        .selection-panel .selection-continue { width: 100%; background: #EADBC8; margin-top: 6px; }
        .basket-status { display: flex; flex-direction: column; line-height: 1.25; text-align: left; flex: 1 1 120px; }
        @media (max-width: 600px) {
          .basket-status { flex: 1 0 100%; text-align: center; }
          .shopping-bar > button { flex: 1 1 0; min-width: 0; padding: 4px; font-size: .8rem; }
        }
        .basket-status span { font-size: .78rem; }
        .bundle-notice { flex-basis: 100%; font-size: .8rem; line-height: 1.3; }
        .shopping-bar button:disabled { opacity: .5; }
        .collection-chooser { max-width: 700px; margin: 16px auto; }
        .collection-chooser h2 { font-family: Georgia, serif; color: #652C46; font-size: 1.5rem; font-weight: normal; }
        .collection-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        .collection-grid button { color: #492D35; border: 0; border-radius: 10px; padding: 10px 6px; font-size: .95rem; cursor: pointer; }
        .collection-grid span { font-size: .85rem; }
        .free-practice { max-width: 1100px; margin: 42px auto 18px; padding: 28px 18px;
          border: 1px solid #E9DCD1; border-radius: 16px; background: #FCF9F6; }
        .free-practice h2 { font-family: Georgia,serif; color: #652C46; font-size: 1.65rem; font-weight: 400; margin: 0 0 8px; }
        .free-practice > p { margin: 6px auto 20px; font-size: .95rem; max-width: 750px; }
        .free-practice-filters { display: flex; align-items: center; justify-content: center;
          gap: 8px; flex-wrap: wrap; margin: 12px 0 22px; }
        .free-practice-filters button { border: 1px solid #CFBBC7; background: #F4EBF1; color: #652C46;
          border-radius: 24px; font-size: .9rem; font-weight: 700; padding: 9px 14px; cursor: pointer; }
        .free-practice-filters button[aria-pressed="true"] { background: #652C46; color: #FFFFFF; }
        .free-practice-grid { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 14px; }
        .free-practice-card { min-width: 0; padding: 10px; background: white; border-radius: 13px;
          border: 1px solid #E4DAD3; display: flex; flex-direction: column; }
        .free-practice-card img { display:block; width:100%; height:205px; object-fit:contain;
          background:white; border-radius:7px; border:1px solid #ECE8E4; }
        .free-practice-card h3 { color:#652C46; font-size: .99rem; margin: 9px 0 4px; line-height: 1.35; }
        .free-practice-card p { font-size: .77rem; margin: 0 0 12px; color:#715A65; }
        .free-practice-card a { margin-top:auto; display:block; padding: 8px 12px; border-radius:22px;
          background:#DDECE3; color:#315443; font-size:.87rem; font-weight:700; text-decoration:none; }
        .free-practice-card a:hover { background:#C5DFD0; }
        .free-practice .free-practice-note { font-size:.79rem; margin:18px auto 0; }
        @media(max-width:900px){ .free-practice-grid {grid-template-columns:repeat(3,minmax(0,1fr));} }
        @media(max-width:650px){ .free-practice-grid {grid-template-columns:repeat(2,minmax(0,1fr));}
          .free-practice {padding:20px 12px;} }
        @media(max-width:380px){ .free-practice-grid {grid-template-columns:1fr;} }


        .coloring-accessible button { font-family: inherit; line-height: 1.5; min-height: 44px; max-width: 100%; }
        .coloring-accessible a { display: inline-block; padding-block: 10px; }
        .coloring-accessible button:focus-visible,
        .coloring-accessible a:focus-visible { outline: 3px solid #492D35; outline-offset: 4px; }
        .basket-action { background: #EADBC8; color: #652C46; border: 1px solid #652C46; border-radius: 24px; padding: 9px 16px; font-size: 1rem; font-weight: 600; cursor: pointer; flex-shrink: 0; }
        .basket-action:hover:not(:disabled) { background: #D5BEA3; }
        .basket-action:disabled { cursor: not-allowed; }
        @media (max-width: 420px) { .coloring-accessible li { flex-wrap: wrap; } }
      `}</style>
    </main>
  );
}
