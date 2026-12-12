import "server-only";
import {NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {getApprovedMerchCatalog} from "../../../../lib/keepsake-approved-merch";
import type {ApprovedMerchSku} from "../../../../lib/keepsake-approved-merch";
import {specialtySaleSkus} from "../../../../lib/specialty-sale";
import {expansionSaleSkus} from "../../../../lib/expansion-sale";
import {nextScreen11Skus} from "../../../../lib/next-screen-11-sale";
import {finalSixSkus} from "../../../../lib/final-six-sale";
import {phoneCaseSkus} from "../../../../lib/phone-case-sale";
import {paperGoodsSaleSkus} from "../../../../lib/paper-goods-sale";
import {candleSaleSkus} from "../../../../lib/candle-sale";
import {longSleeveReplacementSkus} from "../../../../lib/long-sleeve-replacement-sale";
import {youthCompetitorSkus} from "../../../../lib/youth-competitor-sale";
import {budgetGarmentSkus} from "../../../../lib/budget-garment-sale";
import {roundMerchTotalTo99} from "../../../../lib/merch-pricing";

/** Read-only quote comparison for the existing NOVÉA store.
 * Does not query Printify or change fixed customer prices. Every SKU quoted
 * here has independently registered owner-approved cost and shipping data.
 * The public 288-style collection uses a separate browser-saved cost report.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
const json=(o:object,status=200)=>NextResponse.json(o,{status,headers});
const TARGET_CENTS=500;
const holidayReserve=(title:string)=>{
  // Existing approved candle and paper quotes use a 40c holiday buffer.
  // Other 288-style proposals retain their original $1 seasonal reserve.
  return /candle|journal|notebook|poster/i.test(title)?40:100;
};
function lowest99(cost:number,shipping:number,reserve:number){
  if(!Number.isSafeInteger(cost)||cost<1||
     !Number.isSafeInteger(shipping)||shipping<0)return null;
  for(let dollars=1;dollars<=500;dollars++){
    const cents=dollars*100-1;
    const fee=Math.ceil(cents*.029)+30;
    if(cents-cost-shipping-fee-reserve>=TARGET_CENTS)return cents;
  }
  return null;
}
async function owner(request:Request):Promise<boolean>{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const email=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!url||!anon||!email||!token)return false;
  const client=createClient(url,anon,{auth:{
    persistSession:false,autoRefreshToken:false
  }});
  const {data:{user},error}=await client.auth.getUser(token);
  return !error&&!!user?.email_confirmed_at&&
    user.email?.trim().toLowerCase()===email;
}
type Row={title:string;variantId:number;option:string;
  currentCents:number;proposedCents:number;costCents:number;
  shippingCents:number;reserveCents:number;contributionCents:number;
  deltaCents:number};
export async function GET(request:Request){
  if(!(await owner(request)))
    return json({error:"NOVÉA owner sign-in required."},403);
  try{
    const all:ApprovedMerchSku[]=[
      ...getApprovedMerchCatalog(),...specialtySaleSkus(),
      ...expansionSaleSkus(),...nextScreen11Skus(),
      ...finalSixSkus(),...phoneCaseSkus(),
      ...paperGoodsSaleSkus(),...candleSaleSkus(),
      ...longSleeveReplacementSkus(),...youthCompetitorSkus(),
      ...budgetGarmentSkus()
    ];
    // A disagreement over one variant's supplier cost/retail is a HOLD,
    // never an excuse to choose the more favorable record.
    const records=new Map<number,ApprovedMerchSku>();
    const conflicts=new Set<number>();
    for(const item of all){
      if(!Number.isSafeInteger(item.variantId)||item.variantId<1||
        !Number.isSafeInteger(item.productionCostCents)||
        item.productionCostCents<1||
        !Number.isSafeInteger(item.estimatedShippingCents)||
        item.estimatedShippingCents<0)continue;
      const prior=records.get(item.variantId);
      if(prior&&(
        prior.title!==item.title||
        prior.productionCostCents!==item.productionCostCents||
        prior.estimatedShippingCents!==item.estimatedShippingCents||
        prior.itemPriceCents!==item.itemPriceCents
      ))conflicts.add(item.variantId);
      else records.set(item.variantId,item);
    }
    const byStyle=new Map<string,Row[]>();
    for(const [id,item] of records){
      if(conflicts.has(id))continue;
      const reserve=holidayReserve(item.title);
      const proposed=lowest99(item.productionCostCents,
        item.estimatedShippingCents,reserve);
      if(proposed===null)continue;
      const current=roundMerchTotalTo99(item.itemPriceCents,
        item.estimatedShippingCents);
      const fee=Math.ceil(proposed*.029)+30;
      const sample:Row={
        title:item.title,variantId:item.variantId,option:item.option,
        currentCents:current,proposedCents:proposed,
        costCents:item.productionCostCents,
        shippingCents:item.estimatedShippingCents,
        reserveCents:reserve,
        contributionCents:proposed-item.productionCostCents-
          item.estimatedShippingCents-fee-reserve,
        deltaCents:current-proposed
      };
      const group=byStyle.get(item.title)??[];
      group.push(sample);byStyle.set(item.title,group);
    }
    const styles=[...byStyle.entries()].map(([title,variants])=>{
      variants.sort((a,b)=>a.proposedCents-b.proposedCents||
        a.variantId-b.variantId);
      return {
        title,variantCount:variants.length,
        currentFromCents:Math.min(...variants.map(v=>v.currentCents)),
        proposedFromCents:Math.min(...variants.map(v=>v.proposedCents)),
        maximumPossibleReductionCents:Math.max(0,...variants.map(v=>v.deltaCents)),
        status:"PROPOSAL_ONLY",
        variants
      };
    }).sort((a,b)=>a.title.localeCompare(b.title));
    return json({
      readOnly:true,targetContributionCents:TARGET_CENTS,
      existingShopCatalogStyles:112,newBrowseStyles:288,
      expectedTotalCatalogStyles:400,
      existingStylesWithCostBasedProposals:styles.length,
      conflictedVariantIds:[...conflicts].sort((a,b)=>a-b),
      styles,
      note:"These are modeled lower price comparisons from SAVED supplier costs. All live retail prices and checkout guards remain unchanged. Styles lacking complete exact costs are not quoted. No Printify requests, orders, prices updates or payments."
    });
  }catch{
    return json({error:"Existing fixed-price comparisons are temporarily unavailable."},503);
  }
}
