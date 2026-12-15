import {BABY_KIDS_SALE_OPTIONS} from "../../../lib/baby-kids-sale-options";
import {parseBabyKidsSizeColor} from "../../../lib/baby-kids-option-label";
/* Approximate supplier color swatches; never a promise of exact fabric tone. */
export const approximateFabricColors: Record<string,string> = {"Sand": "#d5c3a5", "White": "#ffffff", "Black": "#222222", "Natural": "#e8dfc9", "Navy": "#28354e", "Red": "#b92d36", "Royal": "#3156a2", "Sport Grey": "#b7b7b7", "Ash": "#dedede", "Charcoal": "#55565a", "Light Blue": "#a8c9e5", "Light Pink": "#efc6d1", "Soft Cream": "#f0e4ca", "Forest Green": "#344d3b", "Maroon": "#70323e", "Military Green": "#646b49", "Athletic Heather": "#b5b5b5", "Dark Grey": "#555555", "Solid Black Blend": "#222222", "Aqua": "#36a9bd", "Army": "#575d42", "Asphalt": "#505457", "Autumn": "#b45b36", "Azalea": "#e76b9c", "Baby Blue": "#b6d8ed", "Berry": "#a83e72", "Black Heather": "#393939", "Brown": "#654838", "Cardinal": "#932d40", "Cardinal Red": "#9b253b", "Carolina Blue": "#83add5", "Charity Pink": "#ed81b1", "Coral Silk": "#f58283", "Dark Chocolate": "#49332c", "Dark Grey Heather": "#55565a", "Dark Heather": "#55585b", "Deep Heather": "#777779", "Forest": "#304d3c", "Gold": "#f3b923", "Graphite Heather": "#66686b", "Heather Aqua": "#68b9c0", "Heather Clay": "#b98570", "Heather Columbia Blue": "#83b4d4", "Heather Green": "#719b75", "Heather Ice Blue": "#b8d6e0", "Heather Kelly": "#55a16d", "Heather Mauve": "#b58b94", "Heather Mint": "#a6d9c3", "Heather Navy": "#414f68", "Heather Olive": "#83866b", "Heather Peach": "#edb39e", "Heather Red": "#c45e63", "Heather Team Purple": "#806b9d", "Heather True Royal": "#5378b6", "Heliconia": "#d52d83", "Ice Grey": "#d5d5d3", "Irish Green": "#24994e", "Kelly": "#249b56", "Kiwi": "#9dc34d", "Leaf": "#648c43", "Olive": "#77794b", "Orange": "#ed792b", "Pink": "#ec8cb5", "Purple": "#67448b", "Sapphire": "#168ac0", "Silver": "#c4c6c8", "Soft Pink": "#f4cbd6", "Steel Blue": "#63869d", "Team Purple": "#573e82", "Tropical Blue": "#008cb4", "True Royal": "#315ab1", "Turf Green": "#438849", "Turquoise": "#32b9c1", "Yellow": "#f5d34b", "Yellow Haze": "#f4e7a0"};
export const extraCanvasColors:Record<string,string>={
 "Deep Black":"#252525","Deep Red":"#aa3d48","River Blue Navy":"#2b3b55",
 "Storm Grey":"#84878c","True Royal":"#3c68b3","Natural":"#e4d6b9",
 "Natural/ Black":"#252525","Natural/ Navy":"#2b3b55",
 "Natural/ True Royal":"#3c68b3"
};
export function selectedColor(name:string,option:string):string|null{
 if(BABY_KIDS_SALE_OPTIONS.some(x=>x.title===name)){
   const parts=parseBabyKidsSizeColor(option);
   return parts.valid?parts.color:null;
 }
 if(/Crew Neck|V-Neck/.test(name))return option.split(" / ").slice(1).join(" / ")||null;
 if(/Tote/.test(name)){
   const i=option.indexOf(" / ");
   const a=i<0?option:option.slice(i+3);
   return /one size/i.test(option.slice(0,i<0?option.length:i))?a:option.split(" / ")[0];
 }
 return null;
}
// Keyword fallback so supplier color names like "True Red" or "Deep Forest"
// still get a close square instead of a beige placeholder.
const COLOR_KEYWORDS:Array<[RegExp,string]>=[
 [/black|jet|onyx/i,"#1f1f1f"],[/white|snow/i,"#ffffff"],[/navy|midnight/i,"#1f2a44"],
 [/royal|cobalt|sapphire/i,"#2a4fa8"],[/sky|light blue|baby blue|carolina|powder/i,"#9cc3e6"],
 [/teal|turquoise|aqua|cyan/i,"#1f8a8a"],[/blue|denim|indigo/i,"#3a5f9e"],
 [/maroon|burgundy|wine|cardinal|cranberry/i,"#6e1f2c"],[/red|scarlet|cherry|crimson/i,"#c62828"],
 [/pink|rose|blush|fuchsia|magenta|azalea/i,"#e48aa8"],[/coral|salmon|peach/i,"#f08a6c"],
 [/orange|rust|burnt/i,"#e0712b"],[/gold|mustard/i,"#d4a017"],[/yellow|lemon|daisy/i,"#f2d64b"],
 [/olive|military|army/i,"#6b6b3a"],[/forest|hunter|pine|bottle/i,"#245236"],
 [/mint|sage|seafoam/i,"#a8d5ba"],[/kelly|irish|green|lime|emerald|jade/i,"#2e9e4f"],
 [/lavender|lilac|orchid/i,"#b8a2d6"],[/purple|violet|plum|grape/i,"#6a3d8f"],
 [/charcoal|graphite|dark grey|dark gray|smoke/i,"#4a4a4a"],[/ash|silver|light grey|light gray/i,"#c9c9c9"],
 [/grey|gray|heather|steel|slate/i,"#8c8c8c"],[/brown|chocolate|espresso|coffee/i,"#5b3a29"],
 [/tan|khaki|camel|caramel/i,"#c2a27a"],[/sand|beige|natural|cream|ivory|bone|oatmeal/i,"#e8dcc4"]];
export function colorSwatchColor(color:string):string{
 return approximateFabricColors[color]||extraCanvasColors[color]||
   COLOR_KEYWORDS.find(([re])=>re.test(color))?.[1]||"#e8dfd2";
}

export function selectedSize(name:string,option:string):string{
 if(BABY_KIDS_SALE_OPTIONS.some(x=>x.title===name)){
   const parts=parseBabyKidsSizeColor(option);
   return parts.valid?parts.size:"";
 }
 return option.split(" / ")[0]?.trim()??"";
}
