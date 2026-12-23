import "server-only";
import { DRAFT_PRODUCTS } from "./keepsake-draft-products";
import { KEEPSAKE_PROPOSED_RETAIL } from "./keepsake-proposed-retail";
import { UNPRICED_STYLES } from "./keepsake-unpriced-styles";
import { UNPRICED_SUPPLIER_CANDIDATES } from "./keepsake-unpriced-supplier-candidates";

/** Server-side validated SKU allowlist. Does not enable payment or production. */
export type ApprovedMerchSku = {
  title:string;
  variantId:number;
  option:string;
  blueprintId:number;
  providerId:number;
  providerName:string;
  printPosition:string;
  /** Specialty ornaments may print the SAME approved artwork on both faces. */
  printPositions?:string[];
  decorationMethod?:string;
  printWidth:number;
  printHeight:number;
  itemPriceCents:number;
  productionCostCents:number;
  shippingMethod:"economy"|"standard";
  estimatedShippingCents:number;
  modeledContributionCents:number;
  /** Owner 12/23 (big rug sizes): shipping is NOT included; the shopper pays
   * this exact Printify Standard rate at checkout. estimatedShippingCents is 0
   * (nothing included) and itemPriceCents is the full shown price. */
  paidShippingCents?:number;
};

export function getApprovedMerchSku(title:string,variantId:number):ApprovedMerchSku|null {
  const proposal=KEEPSAKE_PROPOSED_RETAIL.find(p=>
    p.title===title&&p.status==="approved-retail");
  const selected=proposal?.variants.find(v=>v.variantId===variantId);
  const editor=UNPRICED_STYLES.find(p=>p.title===title)?.variants.find(v=>v.id===variantId);
  const supplier=UNPRICED_SUPPLIER_CANDIDATES.find(p=>p.title===title);
  const draft=DRAFT_PRODUCTS.find(p=>p.title===title);
  if(!proposal||!selected||!editor||!supplier||!draft||
    !Number.isSafeInteger(draft.priceCents)||draft.priceCents<=0||
    draft.priceCents!==Math.min(...proposal.variants.map(v=>v.suggestedRetailCents))||
    !Number.isSafeInteger(selected.suggestedRetailCents)||
    !Number.isSafeInteger(selected.supplierCostCents)||
    !Number.isSafeInteger(selected.estimatedUsShippingCents)||
    selected.suggestedRetailCents<100||selected.supplierCostCents<=0||
    selected.estimatedUsShippingCents<0||editor.width<100||editor.height<100||
    !/^[a-z_]+$/.test(editor.position)||selected.option!==editor.label||
    (selected.usShippingMethod!=="economy"&&selected.usShippingMethod!=="standard"))
    return null;
  const contribution=selected.suggestedRetailCents-selected.supplierCostCents-
    (Math.round((selected.suggestedRetailCents+selected.estimatedUsShippingCents)*0.029)+30);
  if(contribution<500||contribution!==selected.illustrativeContributionCents)return null;
  return {
    title,variantId,option:editor.label,
    blueprintId:supplier.blueprintId,providerId:supplier.providerId,
    providerName:supplier.providerName,
    printPosition:editor.position,printWidth:editor.width,printHeight:editor.height,
    itemPriceCents:selected.suggestedRetailCents,
    productionCostCents:selected.supplierCostCents,
    shippingMethod:selected.usShippingMethod,
    estimatedShippingCents:selected.estimatedUsShippingCents,
    modeledContributionCents:contribution,
  };
}

export function getApprovedMerchCatalog():ApprovedMerchSku[] {
  return KEEPSAKE_PROPOSED_RETAIL.filter(p=>p.status==="approved-retail")
    .flatMap(p=>p.variants.map(v=>getApprovedMerchSku(p.title,v.variantId)))
    .filter((v):v is ApprovedMerchSku=>v!==null);
}
