/** Round a verified, shipping-included US merchandise price UP to .99.
 * Keep the single mouse pad's fixed $14.99 price out of this function.
 * The supplier production and shipping allowances remain unchanged.
 */
export function roundMerchTotalTo99(itemCents:number,basicShippingCents:number):number {
  if(!Number.isSafeInteger(itemCents)||itemCents<0||
     !Number.isSafeInteger(basicShippingCents)||basicShippingCents<0)
    throw new Error("A verified merchandise price and shipping rate are required.");
  const raw=itemCents+basicShippingCents;
  if(!Number.isSafeInteger(raw)||raw>10000000)
    throw new Error("Merchandise price is out of range.");
  return Math.ceil((raw+1)/100)*100-1;
}
