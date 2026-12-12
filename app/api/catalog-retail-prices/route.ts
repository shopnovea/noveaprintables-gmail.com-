import {NextResponse} from "next/server";
import {getApprovedMerchCatalog} from "../../../lib/keepsake-approved-merch";
import {specialtySaleSkus} from "../../../lib/specialty-sale";
import {expansionSaleSkus} from "../../../lib/expansion-sale";
import {nextScreen11Skus} from "../../../lib/next-screen-11-sale";
import {finalSixSkus} from "../../../lib/final-six-sale";
import {phoneCaseSkus} from "../../../lib/phone-case-sale";
import {paperGoodsSaleSkus} from "../../../lib/paper-goods-sale";
import {candleSaleSkus} from "../../../lib/candle-sale";
import {longSleeveReplacementSkus} from "../../../lib/long-sleeve-replacement-sale";
import {youthCompetitorSkus} from "../../../lib/youth-competitor-sale";
import {budgetGarmentSkus} from "../../../lib/budget-garment-sale";
import {roundMerchTotalTo99} from "../../../lib/merch-pricing";
import {additionalApprovedVariants} from "../../../lib/additional-approved-merch";

export const runtime="nodejs";
export const dynamic="force-dynamic";

/** Customer-facing, shipping-included retail price lookup.
 * Only uses exact approved product/SKU records. This is NOT a checkout or
 * current supplier availability check. Actual ordering must still pass
 * /api/merch-availability and the payment/fulfillment guards.
 * The separate additional-supplier catalog is intentionally omitted:
 * its shipping rates must be checked live, not guessed from base prices.
 * Never expose manufacturing costs or supplier credentials.
 */
export async function GET(){
  const records=[
    ...getApprovedMerchCatalog(),
    ...specialtySaleSkus(),
    ...expansionSaleSkus(),
    ...nextScreen11Skus(),
    ...finalSixSkus(),
    ...phoneCaseSkus(),
    ...paperGoodsSaleSkus(),
    ...candleSaleSkus(),
    ...longSleeveReplacementSkus(),
    ...youthCompetitorSkus(),
    ...budgetGarmentSkus(),
  ];
  const prices:Record<string,number>={"71923":1499};
  const conflicts=new Set<string>();
  for(const item of records){
    if(item.variantId===69369)continue; // Retired ceramic variant.
    const key=String(item.variantId);
    try{
      const cents=roundMerchTotalTo99(item.itemPriceCents,
        item.estimatedShippingCents);
      if(!Number.isSafeInteger(cents)||cents<=0)continue;
      if(prices[key]!==undefined&&prices[key]!==cents)conflicts.add(key);
      else prices[key]=cents;
    }catch{/* Invalid or incomplete shipping is never listed as a price. */}
  }
  for(const key of conflicts)delete prices[key];
  // Additional owner-approved SKUs have item-only retail amounts. Their
  // U.S. shipping is quoted live; never mislabel item-only as delivered total.
  const itemPrices:Record<string,number>={};
  const itemPriceConflicts=new Set<string>();
  for(const item of additionalApprovedVariants()){
    const key=String(item.variantId);
    if(!Number.isSafeInteger(item.priceCents)||item.priceCents<=0)continue;
    if(itemPrices[key]!==undefined&&itemPrices[key]!==item.priceCents)
      itemPriceConflicts.add(key);
    else itemPrices[key]=item.priceCents;
  }
  for(const key of itemPriceConflicts)delete itemPrices[key];
  return NextResponse.json({prices,itemPrices},{
    headers:{"Cache-Control":"private, no-store"},
  });
}
