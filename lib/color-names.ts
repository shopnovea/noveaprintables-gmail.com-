/** Approximate RGB for supplier color names ("True Navy", "Maroon / White").
 * The FIRST color word wins ("True Red/ White" → red). */
const COLOR_KEYWORDS:Array<[RegExp,[number,number,number]]>=[
 [/black|jet|onyx/i,[31,31,31]],[/white|snow/i,[250,250,250]],[/navy|midnight/i,[31,42,68]],
 [/royal|cobalt|sapphire/i,[42,79,168]],[/sky|light blue|baby blue|carolina|powder/i,[156,195,230]],
 [/teal|turquoise|aqua|cyan/i,[31,138,138]],[/blue|denim|indigo/i,[58,95,158]],
 [/maroon|burgundy|wine|cardinal|cranberry/i,[110,31,44]],[/red|scarlet|cherry|crimson/i,[198,40,40]],
 [/pink|rose|blush|fuchsia|magenta|azalea/i,[228,138,168]],[/coral|salmon|peach/i,[240,138,108]],
 [/orange|rust|burnt/i,[224,113,43]],[/gold|mustard/i,[212,160,23]],[/yellow|lemon|daisy/i,[242,214,75]],
 [/olive|military|army/i,[107,107,58]],[/forest|hunter|pine|bottle/i,[36,82,54]],
 [/mint|sage|seafoam/i,[168,213,186]],[/kelly|irish|green|lime|emerald|jade/i,[46,158,79]],
 [/lavender|lilac|orchid/i,[184,162,214]],[/purple|violet|plum|grape/i,[106,61,143]],
 [/charcoal|graphite|dark grey|dark gray|smoke/i,[74,74,74]],[/ash|silver|light grey|light gray/i,[201,201,201]],
 [/grey|gray|heather|steel|slate/i,[140,140,140]],[/brown|chocolate|espresso|coffee/i,[91,58,41]],
 [/tan|khaki|camel|caramel/i,[194,162,122]],[/sand|beige|natural|cream|ivory|bone|oatmeal/i,[232,220,196]]];
export function colorNameRgb(name:string):[number,number,number]|null{
  let best:{at:number;rgb:[number,number,number]}|null=null;
  for(const [re,rgb] of COLOR_KEYWORDS){
    const m=re.exec(name);
    if(m&&(!best||m.index<best.at))best={at:m.index,rgb};
  }
  return best?.rgb??null;
}
