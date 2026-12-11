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
type Entry={variantId:number;title:string;description:string;image:string;url:string};
// Start with a carefully selected set of physical, variant-specific items.
// Do NOT add digital downloads, pending supplier styles or open-ended apparel variants.
// Catalog prices are fallbacks for OUT-OF-STOCK records only. IN-STOCK requires
// the exact current checkout eligibility and all-in US price verification.
const entries:Entry[] = [
  {
    "variantId": 71923,
    "title": "Personalized Photo Mouse Pad – 9 x 8 in",
    "description": "Personalize a 9 by 8 inch rectangular desk mouse pad with your own picture or design. One custom mouse pad; standard US shipping is included.",
    "image": "https://images.printify.com/api/catalog/66f500b4ffa7a451b407d272.png",
    "url": "/creative-studio/products/mouse-pad"
  },
  {
    "variantId": 109346,
    "title": "Personalized Ceramic Coaster – Round",
    "description": "Create one round ceramic coaster with your own photo or artwork. Custom printed to order; free standard US shipping.",
    "image": "https://images.printify.com/67b588ff55ca648c57075657",
    "url": "/creative-studio/products/editor?variant=109346"
  },
  {
    "variantId": 71689,
    "title": "Personalized Cork-Back Coaster – Square",
    "description": "Design one square cork-backed coaster with your photo or artwork. Printed to order with standard US shipping included.",
    "image": "https://images.printify.com/66d5c1b8b827aa477403b425",
    "url": "/creative-studio/products/editor?variant=71689"
  },
  {
    "variantId": 72872,
    "title": "Personalized Corkwood Coasters – Set of Four",
    "description": "Set of four corkwood coasters personalized with your artwork. Made to order and shipped within the United States.",
    "image": "https://images.printify.com/66d5c89cb049b2ee3c0d24d2",
    "url": "/creative-studio/products/editor?variant=72872"
  },
  {
    "variantId": 243784,
    "title": "Personalized Acrylic Keychain – Circle",
    "description": "Personalized round acrylic keychain for an image or custom artwork. Made to order; standard US shipping included.",
    "image": "https://images.printify.com/6ae0868d8e650da769077882",
    "url": "/creative-studio/products/editor?variant=243784"
  },
  {
    "variantId": 72762,
    "title": "Personalized Photo Keyring Tag – Grey",
    "description": "Create a custom grey keyring tag with your selected artwork. One personalized tag with standard US shipping included.",
    "image": "https://images.printify.com/66d7055b7b85a683d0046032",
    "url": "/creative-studio/products/editor?variant=72762"
  },
  {
    "variantId": 74997,
    "title": "Personalized Rectangle Photo Keyring – Silver",
    "description": "Create a personalized rectangular photo keyring with a glossy silver-tone finish. Standard US shipping included.",
    "image": "https://images.printify.com/66cd86f54181707e4b07b7e2",
    "url": "/creative-studio/products/editor?variant=74997"
  },
  {
    "variantId": 99089,
    "title": "Personalized Acrylic Ornament with Ribbon – Round",
    "description": "One custom round acrylic ornament with a hanging ribbon. Add a favorite photo or artwork; standard US shipping included.",
    "image": "https://images.printify.com/66deb9cb32eb28611d0d7b02",
    "url": "/creative-studio/products/editor?variant=99089"
  },
  {
    "variantId": 69370,
    "title": "Personalized Ceramic Ornament – Circle",
    "description": "One personalized circle ceramic ornament with your own photo or design. Order one ornament, not a set of four. Standard US shipping included.",
    "image": "https://images.printify.com/66dadb61a9991ba7c400ab41",
    "url": "/creative-studio/products/editor?variant=69370"
  },
  {
    "variantId": 62034,
    "title": "Personalized Photo Magnet – 3 x 3 in",
    "description": "One custom 3 by 3 inch magnet printed with your image or design. Standard US shipping included.",
    "image": "https://images.printify.com/66cc5ea5bb8995f16f04c7a2",
    "url": "/creative-studio/products/editor?variant=62034"
  },
  {
    "variantId": 76774,
    "title": "Personalized Die-Cut Magnet – 2 x 2 in",
    "description": "One custom die-cut magnet printed with your favorite image or design. Standard US shipping included.",
    "image": "https://images.printify.com/66ed2bc2739b5de7cb0042d2",
    "url": "/creative-studio/products/editor?variant=76774"
  },
  {
    "variantId": 45748,
    "title": "Personalized Kiss-Cut Sticker – 2 x 2 in White",
    "description": "Create your own kiss-cut sticker on a white background, 2 by 2 inches. One custom sticker with standard US shipping included.",
    "image": "https://images.printify.com/66c5e3b718c4f0cee80b1e52",
    "url": "/creative-studio/products/editor?variant=45748"
  },
  {
    "variantId": 72962,
    "title": "Personalized Wooden Ornament – Oval",
    "description": "One custom oval wooden ornament with a hanging ribbon. Customize with your own image or artwork; standard US shipping included.",
    "image": "https://images.printify.com/66d70a43650830a5b305c266",
    "url": "/creative-studio/products/editor?variant=72962"
  }
];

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
  prices.set(71923,1499); // NOVÉA's fixed 9 x 8 inch mouse pad.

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
    "    <g:image_link>"+escapeXml(entry.image)+"</g:image_link>",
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
