/**
 * NOVÉA candle pricing policy, owner confirmed December 10, 2026.
 * The owner uses Printify Free, NOT Premium. Never subtract a hypothetical
 * Premium discount or apply a catalog "starting at" price as exact shop cost.
 *
 * Price includes exact verified regular Printify production cost, verified
 * basic U.S. delivery, illustrative card processing, seasonal contingency,
 * and a target contribution of >= $8. This is quote generation, NOT a
 * checkout approval or proof of actual net profit.
 */
export const CANDLE_PRICING_POLICY={
  printifyPlan:"regular_no_premium",
  premiumDiscountApplied:false,
  includeBasicUSShipping:true,
  contributionTargetCents:800,
  comparisonFloorCents:500,
  processingPercent:0.029,
  processingFixedCents:30,
  seasonalBufferCents:40
} as const;

export function proposedCandleRetail(
 productionCostCents:number,shippingCents:number,
 targetContributionCents:number=CANDLE_PRICING_POLICY.contributionTargetCents,
 date:Date=new Date()
){
 if(!Number.isSafeInteger(productionCostCents)||productionCostCents<=0||
    !Number.isSafeInteger(shippingCents)||shippingCents<0||
    !Number.isSafeInteger(targetContributionCents)||targetContributionCents<0)
   return null;
 const holiday=date.getTime()>=Date.UTC(2026,9,15)&&
   date.getTime()<Date.UTC(2027,0,18)?
   CANDLE_PRICING_POLICY.seasonalBufferCents:0;
 for(let dollars=1;dollars<=200;dollars++){
   const retailCents=dollars*100-1;
   const stripeFeeCents=Math.ceil(
     retailCents*CANDLE_PRICING_POLICY.processingPercent)+
     CANDLE_PRICING_POLICY.processingFixedCents;
   const contributionCents=retailCents-productionCostCents-
     shippingCents-stripeFeeCents-holiday;
   if(contributionCents>=targetContributionCents)return {
     retailCents,manufacturingCostCents:productionCostCents,
     shippingCents,stripeFeeCents,seasonalAllowanceCents:holiday,
     contributionCents,
     contributionPercent:Math.round(contributionCents/retailCents*1000)/10
   };
 }
 return null;
}
