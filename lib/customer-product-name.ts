/** Shopper-facing names. Internal titles stay stable for exact price, fulfillment and order checks. */
export function customerProductName(name:string):string {
  return name==="Two-Sided Ceramic Ornament" ? "Ceramic Ornament, Two Sided" :
    name==="Apron (AOP)" ? "Apron" : name;
}
