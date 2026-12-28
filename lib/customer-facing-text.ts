/**
 * Printify catalog text is written for sellers ("help your customers",
 * "sell more", "blank"). Shoppers should never see that, so sentences
 * addressed to store owners are dropped before display.
 */
const SELLER=/\b(?:your customers?|customers?|clients?|sell(?:ers?|ing|s)?|resell|merch(?:andise)?|your (?:store|shop|brand|business|audience|offer(?:ing)?s?)|online store|print[- ]on[- ]demand|POD|printify|print providers?|blanks?|fulfil(?:l)?ment|product lineup|catalog|bestsellers?|profit|margins?|wholesale|market yourself)\b/i;
/** Owner 12/28: Printify's "(AOP)" (all-over print) tag never shows to shoppers. */
export function noAop(text:string):string{
  return text?text.replace(/\s*\(\s*AOP\s*\)/gi,"").replace(/\s*[-–,]?\s*\bAOP\b/g,"").replace(/ {2,}/g," ").trim():text;
}
export function customerFacing(text:string):string{
  if(!text)return text;
  return noAop(text.split("\n").map(line=>{
    const parts=line.match(/[^.!?]+(?:[.!?]+|$)/g)??[line];
    return parts.filter(p=>!SELLER.test(p)).join("").trim();
  }).filter((l,i,a)=>l||(i>0&&a[i-1])).join("\n").replace(/\n{3,}/g,"\n\n").trim());
}
