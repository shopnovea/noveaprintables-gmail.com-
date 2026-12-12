/** Build one private, 288-blueprint NOVÉA discovery batch from today's
 * actual Printify catalog. No variant sizes/colors are counted as styles.
 * Read-only research metadata. Never a public merchandise sale allowlist.
 */
import {NOV_EXPANSION_BATCH} from "./nov-expansion-batch";
import {NOV_EXISTING_BLUEPRINT_IDS,NOV_EXISTING_STYLE_TITLES}
  from "./nov-existing-blueprint-ids";
export const NOV_EXPANSION_TARGET=288;
export type BlueprintDiscovery={
  blueprintId:number;title:string;brand:string;category:string;image:string;
  source:"existing-19"|"printify-current-catalog";
};
type PrintifyBlueprint={id?:number;title?:string;brand?:string;images?:unknown};
const normalized=(s:string)=>s.toLowerCase()
  .replace(/[^a-z0-9]+/g," ").replace(/\b(tm|registered)\b/g,"")
  .replace(/\s+/g," ").trim();

function categoryFor(title:string):string{
  const t=title.toLowerCase();
  if(/pet|dog|cat bandana|leash|pet collar|pet bowl|pet bed/.test(t))return "Pet Accessories";
  if(/baby|infant|toddler|youth|kids|child|onesie|bodysuit/.test(t))return "Baby & Kids";
  if(/laptop|tablet|airpod|phone|magsafe|headphone|mouse|desk mat|tech|charging|wireless charger/.test(t))return "Phone Cases & Accessories";
  if(/apron|tea towel|kitchen towel|placemat|tablecloth|cutting board|dish towel|oven mitt|napkin|coaster|serving|kitchen|lunch box|bento/.test(t))return "Kitchen & Dining";
  if(/tote|bag|backpack|duffel|drawstring|weekender|luggage|pouch|fanny|sling bag|handbag|purse/.test(t))return "Tote Bags";
  if(/journal|notebook|photo book|calendar|planner|bookmark|notepad|diary|stationery|paper product/.test(t))return "Journals & Notebooks";
  if(/poster|canvas print|wall art|tapestry|framed print|art print|banner|wall decor/.test(t))return "Wall Art & Posters";
  if(/sticker|decal|label|magnet|ornament|keychain|keyring|button|pin button/.test(t))return "Accessories";
  if(/candle|diffuser|soap|towel|bath mat|shower curtain|blanket|pillow|cushion|rug|clock|doormat|throw|home decor|flag|mat|cozy/.test(t))return "Home Decor";
  if(/t-shirt|tee|shirt|hoodie|sweatshirt|sweater|leggings|dress|skirt|jacket|pants|shorts|sock|cap|beanie|hat|polo|tank top|sports bra|windbreaker|jersey|scarf|gloves|robe/.test(t))return "Clothing";
  if(/puzzle|playing cards|card deck|board game|game|plush|toy|teddy|stuffed/.test(t))return "Games & Gifts";
  if(/cup|mug|tumbler|water bottle|travel mug|drinkware|pint glass|thermos/.test(t))return "Drinkware";
  return "Other Gifts";
}
/** Keep obviously unsuitable/regulated and duplicate-style offerings out of
 * this family-friendly printable-art personalization assortment. */
function eligibleName(title:string):boolean{
  return title.length>=5&&title.length<=120&&
    !/cigarette|vape|tobacco|cannabis|marijuana|thc|cbd|alcoholic beverage|liquor|beer bottle|wine bottle|firearm|gun|knife|weapon|pepper spray|adult toy|sex toy|lingerie|underwear|panties|thong|swimsuit|bikini|embroider|embroidery|gift card|digital download/i.test(title);
}
export function buildNovExpansionCandidates(blueprints:PrintifyBlueprint[],target:number=NOV_EXPANSION_TARGET){
  if(!Number.isSafeInteger(target)||target<NOV_EXPANSION_TARGET||target>1500)
    throw new Error("Invalid private NOVÉA candidate target.");
  const existingIDs=new Set<number>(NOV_EXISTING_BLUEPRINT_IDS);
  const usedIds=new Set<number>();
  const usedNames=new Set<string>(NOV_EXISTING_STYLE_TITLES.map(normalized));
  const byID=new Map<number,PrintifyBlueprint>();
  for(const p of blueprints)
    if(Number.isSafeInteger(p.id)&&p.id!>0&&
       typeof p.title==="string"&&eligibleName(p.title))byID.set(p.id!,p);
  const picture=(p:PrintifyBlueprint)=>Array.isArray(p.images)
    ?p.images.find((url:unknown)=>typeof url==="string"&&
      /^https:\/\/images\.printify\.com\//.test(url)) as string|undefined
    :undefined;
  const selected:BlueprintDiscovery[]=[];
  function add(p:PrintifyBlueprint,source:BlueprintDiscovery["source"]){
    const id=p.id!,name=p.title!.trim(),norm=normalized(name);
    if(existingIDs.has(id)||usedIds.has(id)||!eligibleName(name)||
       usedNames.has(norm)||!picture(p))return false;
    usedNames.add(norm);usedIds.add(id);
    selected.push({blueprintId:id,title:name,brand:String(p.brand||""),
      category:categoryFor(name),image:picture(p)!,source});
    return true;
  }
  // The earlier 19 are part of the 288, not added on top as duplicates.
  for(const seeded of NOV_EXPANSION_BATCH){
    const live=byID.get(seeded.blueprintId);
    if(live)add(live,"existing-19");
  }
  const groups=new Map<string,PrintifyBlueprint[]>();
  for(const p of [...byID.values()].sort((a,b)=>
    String(a.title).localeCompare(String(b.title),"en-US",{numeric:true}))){
    if(existingIDs.has(p.id!)||usedIds.has(p.id!)||
       usedNames.has(normalized(p.title!))||!picture(p))continue;
    const category=categoryFor(p.title!);
    groups.set(category,[...(groups.get(category)||[]),p]);
  }
  const categoryOrder=[
    "Home Decor","Kitchen & Dining","Tote Bags","Pet Accessories",
    "Phone Cases & Accessories","Journals & Notebooks","Wall Art & Posters",
    "Games & Gifts","Drinkware","Accessories","Baby & Kids",
    "Clothing","Other Gifts"
  ];
  let progressed=true;
  while(selected.length<target&&progressed){
    progressed=false;
    for(const category of categoryOrder){
      const pool=groups.get(category)||[];
      while(pool.length){
        const next=pool.shift()!;
        if(add(next,"printify-current-catalog")){progressed=true;break;}
      }
      if(selected.length>=target)break;
    }
  }
  return {target,totalPrintifyBlueprints:blueprints.length,
    researchCandidates:selected.length,
    missingCandidates:Math.max(0,target-selected.length),
    source:"Current Printify catalog; supplier and price not verified" as const,
    items:selected};
}

/** Original 288 are stable. Reserve candidates start AFTER those 288,
 * so held items can be replaced without reusing the same blueprint or name.
 * The reserves are NOT approved products or customer listings.
 */
export function buildNovExpansion288(blueprints:PrintifyBlueprint[]){
  return buildNovExpansionCandidates(blueprints,NOV_EXPANSION_TARGET);
}
export function buildNovReplacementReserves(blueprints:PrintifyBlueprint[]){
  const extended=buildNovExpansionCandidates(blueprints,1200);
  return {items:extended.items.slice(NOV_EXPANSION_TARGET),
    reserveCount:Math.max(0,extended.items.length-NOV_EXPANSION_TARGET),
    originalCount:Math.min(extended.items.length,NOV_EXPANSION_TARGET),
    catalogTotal:extended.totalPrintifyBlueprints};
}
