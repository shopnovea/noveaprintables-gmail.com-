import {NextResponse} from "next/server";
import {getApprovedMerchCatalog} from "../../lib/keepsake-approved-merch";
import {specialtySaleSkus} from "../../lib/specialty-sale";
import {expansionSaleSkus} from "../../lib/expansion-sale";
import {nextScreen11Skus} from "../../lib/next-screen-11-sale";
import {finalSixSkus} from "../../lib/final-six-sale";
import {phoneCaseSkus} from "../../lib/phone-case-sale";
import {paperGoodsSaleSkus} from "../../lib/paper-goods-sale";
import {candleSaleSkus} from "../../lib/candle-sale";
import {roundMerchTotalTo99} from "../../lib/merch-pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const SITE = "https://noveaodelis.com";
const escapeXml = (value:string|number) => String(value).replace(/[&<>"']/g, c => (
  c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === '"' ? "&quot;" : "&apos;"
));
import {GOOGLE_FEED_ENTRIES as entries} from "../../lib/google-feed-entries";

// Owner 12/30: pictures come from our own site so Google can load them (see app/feed-image).
const feedImage=(url:string)=>{
  const m=url.match(/^https:\/\/images\.printify\.com\/([0-9a-f]{24})$/);
  return m?SITE+"/feed-image/"+m[1]+".jpg":url;
};
type Availability={available?:boolean;variantId?:number;itemPriceCents?:number;includedBasicUSShipping?:boolean};
async function currentAvailability(variantId:number):Promise<Availability|null> {
  try{
    const response=await fetch(SITE+"/api/merch-availability?variantId="+variantId,{
      cache:"no-store",signal:AbortSignal.timeout(15000)
    });
    if(!response.ok)return null;
    const data:Availability=await response.json();
    return data;
  }catch{return null;}
}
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
  ];
  const prices=new Map<number,number>();
  const conflicts=new Set<number>();
  for(const record of records){
    if(record.variantId===69369)continue; // Permanently retired variant.
    try{
      const full=roundMerchTotalTo99(record.itemPriceCents,record.estimatedShippingCents);
      const old=prices.get(record.variantId);
      if(old!==undefined&&old!==full)conflicts.add(record.variantId);
      else prices.set(record.variantId,full);
    }catch{/* omit unpriced products */}
  }
  for(const conflict of conflicts)prices.delete(conflict);

  const resolved=await Promise.all(entries.map(async entry=>{
    const baseCents=prices.get(entry.variantId);
    if(!baseCents)return null;
    const availability=await currentAvailability(entry.variantId);
    const inStock=availability?.available===true &&
      availability.variantId===entry.variantId &&
      availability.includedBasicUSShipping===true &&
      Number.isSafeInteger(Number(availability.itemPriceCents)) &&
      Number(availability.itemPriceCents)>0;
    const priceCents=inStock?Number(availability!.itemPriceCents):baseCents;
    return {entry,priceCents,inStock};
  }));
  const xmlItems=resolved.filter((r):r is NonNullable<typeof r>=>r!==null).map(({entry,priceCents,inStock})=>[
    "  <item>",
    "    <g:id>"+escapeXml("novea-us-"+entry.variantId)+"</g:id>",
    "    <g:title>"+escapeXml(entry.title)+"</g:title>",
    "    <g:description>"+escapeXml(entry.description)+"</g:description>",
    "    <g:link>"+escapeXml(SITE+entry.url)+"</g:link>",
    "    <g:image_link>"+escapeXml(feedImage(entry.image))+"</g:image_link>",
    "    <g:availability>"+(inStock?"in_stock":"out_of_stock")+"</g:availability>",
    "    <g:condition>new</g:condition>",
    "    <g:price>"+(priceCents/100).toFixed(2)+" USD</g:price>",
    "    <g:identifier_exists>no</g:identifier_exists>",
    "    <g:shipping><g:country>US</g:country><g:service>Standard</g:service><g:price>0.00 USD</g:price></g:shipping>",
    "  </item>",
  ].join("\n")).join("\n");
  const xml=[
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    '<channel>',
    '<title>Novea Odelis — personalized merchandise</title>',
    '<link>'+SITE+'</link>',
    '<description>Personalized physical gifts and accessories sold in the United States. Prices include standard U.S. shipping.</description>',
    xmlItems,
    '</channel>',
    '</rss>'
  ].join("\n");
  return new NextResponse(xml,{status:200,headers:{
    "Content-Type":"application/xml; charset=utf-8",
    "Cache-Control":"public, max-age=0, s-maxage=300",
    "X-Content-Type-Options":"nosniff",
  }});
}
