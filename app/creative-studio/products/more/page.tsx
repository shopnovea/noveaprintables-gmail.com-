import type {Metadata} from "next";
import Link from "next/link";
import "server-only";
import {getPrintifyConfig} from "../../../../lib/printify";
import {buildNovExpansion288} from "../../../../lib/nov-build-288";
import MoreProductsClient from "./MoreProductsClient";
import "./more-products.css";

export const metadata:Metadata={
  title:"Explore More Personalized Product Styles | NOVÉA ODELIS",
  description:"Browse NOVÉA's expanded collection of personalized gift and accessory styles with genuine supplier product photos. Purchase opens only after pricing and personalization checks.",
  robots:{index:true,follow:true},
  alternates:{canonical:"https://noveaodelis.com/creative-studio/products/more"}
};
export const dynamic="force-dynamic";
export const maxDuration=60;

type Blueprint={id?:number;title?:string;brand?:string;images?:unknown};

/** Public browse collection generated from the SAME 288 distinct blueprint
 * selection used by the NOVÉA owner review. Never fetch shop products,
 * private draft artwork, cost records, or customer information.
 * The connected Printify API token remains exclusively on the server.
 */
async function listPublicStyles(){
  const {token}=getPrintifyConfig();
  const response=await fetch("https://api.printify.com/v1/catalog/blueprints.json",{
    method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},
    next:{revalidate:21600},signal:AbortSignal.timeout(22000)
  });
  if(!response.ok)throw Error("Supplier catalog is temporarily unavailable.");
  const body=await response.json() as Blueprint[]|{data?:Blueprint[]};
  const all=Array.isArray(body)?body:body.data;
  if(!Array.isArray(all))throw Error("Supplier catalog response was incomplete.");
  const batch=buildNovExpansion288(all);
  if(batch.items.length!==288)throw Error("The complete 288-style collection could not be verified.");
  return batch.items.map(item=>({
    blueprintId:item.blueprintId,title:item.title,category:item.category,
    brand:item.brand,image:item.image
  }));
}
export default async function ExploreMoreProducts(){
  let items:Awaited<ReturnType<typeof listPublicStyles>>=[];
  let error="";
  try{items=await listPublicStyles();}
  catch{error="The expanded collection could not be loaded right now. Existing shop products remain available.";}
  return <main className="novea-more-root">
    <div className="novea-more-shell">
      <nav className="novea-more-crumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span>
        <Link href="/creative-studio/products">Personalized Products</Link><span aria-hidden="true">/</span>
        <span aria-current="page">Explore More Styles</span>
      </nav>
      <header className="novea-more-header">
        <p className="novea-more-eyebrow">NOVÉA ODELIS · PERSONALIZE YOUR FAVORITES</p>
        <h1>More ways to make it yours</h1>
        <p>Discover gifts, clothing, home accents and accessories using genuine supplier photos.</p>
        <p className="novea-more-info">Explore product styles now. Customization and ordering are enabled as each product's exact options, shipping-included price and checkout are verified.</p>
        <Link className="novea-more-shop-link" href="/creative-studio/products">Shop products available to order</Link>
      </header>
      {error?<section className="novea-more-error" role="status">
        <p>{error}</p><Link href="/creative-studio/products">View products available now</Link>
      </section>:<MoreProductsClient items={items}/>}
    </div>
  </main>;
}