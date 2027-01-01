/** Owner 1/1: similar items stay together inside each shop category (all keychains, then all
 * magnets…). Display order only: nothing here changes a product, price or option.
 * In each list the first match wins, and the list order is the order shown. */
const TYPES: Record<string, RegExp[]> = {
  Hats: [/visor/i, /beanie|knit cap/i, /bucket|boonie|\bsun hat/i, /trucker|flatbill/i, /snapback|rope|gramps/i, /\bcaps?\b|\bhats?\b/i],
  Accessories: [/key ?(?:chain|ring|tag)|lanyard/i, /magnet/i, /sticker|decal/i, /\bpins?\b|button|patch/i, /bottle opener/i, /pouch|wallet|bag\b/i, /hair|scrunchie|bow\b|headband|scarf|bandana|glove|mask/i],
  Home: [
    /\bmugs?\b|stein/i, /tumbler|water bottle|insulated bottle|flask|\bbottles?\b/i, /\bglass(?:es)?\b(?!.*(?:cutting|clock))|\bcups?\b|koozie|can (?:cooler|holder)/i, /coaster/i,
    /apron/i, /cutting board/i, /serving tray|\btrays?\b/i, /placemat|napkin|table ?(?:cloth|runner)/i, /tea towel|kitchen towel|oven mitt|pot ?holder/i, /lunch box|bento|plate|bowl/i,
    /blanket|throw|quilt/i, /pillow/i, /comforter|duvet|sheet|bed(?:ding)?\b/i, /shower curtain|bath|beach towel|towel/i, /curtain|drape/i, /rug|floor mat|door ?mat|\bmats?\b/i,
    /clock/i, /flag|pennant|banner/i, /\bsigns?\b/i],
  Clothing: [
    /hoodie|hooded sweatshirt/i, /\bsocks?\b/i, /sweatshorts?|\bshorts\b/i, /legging|jogger|sweatpants|\bpants\b|pajama/i,
    /jackets?|windbreaker|wind shirt|\bvests?\b|shell|parka|poncho/i, /sweatshirt|crewneck sweat|pullover|quarter[- ]zip|1\/[24][- ]zip|fleece|sweater/i,
    /polo/i, /tank/i, /long[- ]sleeve|raglan|henley|three-quarter/i, /v-neck/i, /dress|skirt|robe|swim/i, /\btees?\b|t-?shirts?|shirts?|crew ?neck|jersey/i],
  Kids: [
    /puzzle|toy|game/i, /blanket|swaddle|lovey|towel|burp|\bbibs?\b(?! knit)/i, /crib|changing|sheet|nursery/i, /beanie|\bhats?\b|\bcaps?\b/i,
    /bodysuit|onesie|one piece|romper/i, /hoodie|sweatshirt|fleece|jacket/i, /pants|shorts|legging/i, /long sleeve/i, /\btees?\b|t-?shirts?|shirts?/i],
  Bags: [/cooler|lunch/i, /backpack|rucksack/i, /duffel|weekender|gym bag/i, /sling|fanny|crossbody|belt bag/i, /drawstring|cinch/i, /pouch|cosmetic|toiletry|makeup/i, /tote/i, /\bbags?\b/i],
  Art: [/acrylic/i, /canvas/i, /fram(?:e|ed)\b.*(?:poster|print)|framed/i, /poster/i, /decal/i, /tapestry/i, /banner|flag/i, /print/i],
  Tech: [/airpods?/i, /laptop/i, /tablet/i, /desk mat/i, /mouse/i, /phone grip|stand|wallet|charger/i, /cases?\b/i],
  Stationery: [/journal/i, /notebook|planner/i, /calendar/i, /bookmark/i, /cards?\b|invitation|envelope|postcard/i, /gift wrap|wrapping|gift bag|ribbon/i],
  Ornaments: [/ceramic|porcelain/i, /acrylic/i, /glass|crystal/i, /metal|aluminum/i, /wood/i, /leather/i],
  Pets: [/bandana/i, /collar(?! hole)|leash|harness/i, /\btags?\b/i, /bowl|food|feeding/i, /\bbeds?\b|blanket/i, /hoodie|jacket|shirt|tank|sweater|tee\b/i],
  Games: [/puzzle/i, /cards/i],
  Candles: [/gift set|candle set/i, /candle/i],
  Jewelry: [/necklace|pendant|locket|choker/i, /bracelet|bangle/i, /earring/i, /\brings?\b/i, /charm/i],
};
export function typeRank(category: string, title: string): number {
  const list = TYPES[category];
  if (!list) return 0;
  const i = list.findIndex(re => re.test(title));
  return i < 0 ? list.length : i;
}
