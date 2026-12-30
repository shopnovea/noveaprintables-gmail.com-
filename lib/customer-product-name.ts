import { noAop } from "./customer-facing-text";
/** The product name shoppers see (Printify names can be clunky). Display only. */
export function customerProductName(name:string):string {
  if(name==="Two-Sided Ceramic Ornament")return "Ceramic Ornament, Two Sided";
  if(name==="Apron (AOP)")return "Apron";
  // Owner 12/30: "Window" is the tie-dye pattern's name; it made the tee show up when
  // shoppers searched for window products. It comes in Rainbow and Royal, so just "Tie-Dye Tee".
  name=name.replace(/\bWindow\s+(?=Tie[- ]?Dye)/i,"");
  // Owner 12/26: drop piece-count lists like "(1pc, 3pcs, 5pcs, 10pcs)" from
  // names on ALL products; the pack choice is shown as its own option.
  // A fixed set like "(4pcs)" stays; a list "(1pc, 3pcs…)" or a lone "(1pc)" goes.
  const cleaned=name.replace(/\s*,?\s*\((\s*\d+\s*-?\s*(?:pc|pcs|pack|pk|piece|pieces)\b[^)]*)\)/gi,
      (all,inside:string)=>inside.includes(",")||/^\s*1\s*-?\s*(?:pc|pack|pk|piece)\b\s*$/i.test(inside)?"":all)
    .replace(/[\s,]+$/,"").trim();
  return noAop(cleaned||name)||name;
}
