import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Personalized Photo Gifts, Ornaments & Keepsakes | NOVÉA ODELIS",
  description: "Explore personalized photo gifts and custom keepsakes at NOVÉA ODELIS: ornaments, magnets, keychains and more. Upload your picture or color online, then personalize an eligible item.",
  alternates: { canonical: "https://noveaodelis.com/gift-ideas" },
  openGraph: {
    title: "Personalized Photo Gifts & Custom Keepsakes | NOVÉA ODELIS",
    description: "Explore customized keepsakes such as magnets, ornaments and keychains. Add a photo or original artwork to an eligible product in NOVÉA Creative Studio.",
    url: "https://noveaodelis.com/gift-ideas",
    type: "website",
    siteName: "NOVÉA ODELIS",
  },
};

const gifts = [
  {
    name: "Personalized Magnets",
    description: "Turn a favorite photo, a child's artwork, or a colored design into a little keepsake for the fridge.",
    image: "https://images.printify.com/66cc5ea5bb8995f16f04c7a2",
    alt: "Supplier example of a personalized magnet",
    href: "/creative-studio/products?category=Magnets",
    action: "Explore Magnets",
  },
  {
    name: "Personalized Ornaments",
    description: "Give a treasured memory or creative design a place among the holiday decorations.",
    image: "https://images.printify.com/66d6e0d0333cb662f000fa9c",
    alt: "Supplier example of a personalized ornament",
    href: "/creative-studio/products?category=Ornaments",
    action: "Explore Ornaments",
  },
  {
    name: "Custom Keychains",
    description: "Carry a small memory wherever you go, with a photo, name, or an original design.",
    image: "https://images.printify.com/6ae0868d8e650da769077882",
    alt: "Supplier example of a personalized acrylic keychain",
    href: "/creative-studio/products?category=Keychains",
    action: "Explore Keychains",
  },
];

// Describes the visible gift categories, not individual products with unverified
// variant-specific prices or inventory. Google Merchant listings require exact offers.
const giftsStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": "https://noveaodelis.com/gift-ideas#page",
      url: "https://noveaodelis.com/gift-ideas",
      name: "Personalized Photo Gifts and Custom Keepsakes",
      description: "Find personalized gift ideas and create ornaments, magnets and keychains using your photos or artwork.",
      isPartOf: { "@id": "https://noveaodelis.com/#website" },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: gifts.length,
        itemListElement: gifts.map((gift, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: gift.name,
          url: "https://noveaodelis.com" + gift.href,
        })),
      },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://noveaodelis.com/" },
        { "@type": "ListItem", position: 2, name: "Personalized Gift Ideas", item: "https://noveaodelis.com/gift-ideas" },
      ],
    },
  ],
};

const buttons = {
  display: "inline-block",
  textDecoration: "none",
  padding: "13px 23px",
  borderRadius: 28,
  fontWeight: 700,
  fontSize: 16,
  lineHeight: 1.4,
} as const;

export default function GiftIdeasPage() {
  return (
    <main style={{background:"#FCF5EB",minHeight:"100vh",color:"#49333B",fontFamily:"Arial,sans-serif"}}>
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{__html:JSON.stringify(giftsStructuredData).replace(/</g,"\\u003c")}} />
      <div style={{maxWidth:1100,margin:"auto",padding:"24px 20px 70px"}}>
        <nav aria-label="Back to NOVÉA" style={{display:"flex",gap:22,flexWrap:"wrap",marginBottom:30,fontWeight:600}}>
          <Link href="/" style={{color:"#652C46"}}> NOVÉA Home</Link>
          <Link href="/creative-studio" style={{color:"#652C46"}}>Creative Studio</Link>
          <Link href="/creative-studio/products" style={{color:"#652C46"}}>All Personalized Gifts</Link>
        </nav>
        <header style={{background:"#F5EDE3",borderRadius:24,padding:"50px 24px",textAlign:"center"}}>
          <p style={{fontSize:13,letterSpacing:2,fontWeight:800,color:"#80546B",margin:"0 0 10px"}}>NOVÉA ODELIS · CREATE SOMETHING PERSONAL</p>
          <h1 style={{fontFamily:"Georgia,serif",fontSize:"clamp(34px,5vw,60px)",fontWeight:400,margin:"0 auto 18px",maxWidth:850,color:"#652C46",lineHeight:1.15}}>A little artwork. A gift they'll remember.</h1>
          <p style={{fontSize:19,maxWidth:700,margin:"0 auto 26px",lineHeight:1.6}}>Start with a picture, color a free design online, or upload your own artwork. Put your creation on a personalized keepsake. No need to buy anything to start creating.</p>
          <div style={{display:"flex",justifyContent:"center",gap:12,flexWrap:"wrap"}}>
            <Link href="/creative-studio/products" style={{...buttons,background:"#652C46",color:"white"}}>Shop Personalized Gifts </Link>
            <Link href="/creative-studio/gallery" style={{...buttons,background:"#FFFFFF",color:"#652C46",border:"1px solid #CBB8BF"}}>Color Online for Free</Link>
          </div>
          <p style={{fontSize:13,margin:"20px 0 0",color:"#604F55"}}>Your creative time is free. Physical items and any shipping are priced separately at checkout for eligible options.</p>
        </header>

        <section aria-labelledby="gifts-title" style={{padding:"48px 0 20px"}}>
          <h2 id="gifts-title" style={{fontFamily:"Georgia,serif",fontSize:"clamp(27px,3.5vw,40px)",fontWeight:400,color:"#652C46",textAlign:"center",margin:"0 0 10px"}}>Find their kind of keepsake</h2>
          <p style={{maxWidth:720,margin:"0 auto 28px",textAlign:"center",lineHeight:1.7}}>Start small, make it meaningful. Choose a product below, pick the style and size, then add your picture in the editor.</p>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(245px,1fr))",gap:20}}>
            {gifts.map(gift=>(
              <article key={gift.name} style={{display:"flex",flexDirection:"column",background:"white",borderRadius:18,overflow:"hidden",border:"1px solid #E5DED5"}}>
                <div style={{background:"#F6F2ED",height:210,padding:18,display:"grid",placeItems:"center"}}>
                  <img src={gift.image} alt={gift.alt} loading="lazy" style={{width:"100%",height:"100%",objectFit:"contain"}}/>
                </div>
                <div style={{padding:20,display:"flex",flexDirection:"column",gap:13,flex:1}}>
                  <h3 style={{margin:0,fontSize:22,color:"#652C46"}}>{gift.name}</h3>
                  <p style={{margin:0,lineHeight:1.6,flex:1}}>{gift.description}</p>
                  <Link href={gift.href} style={{...buttons,background:"#652C46",color:"white",textAlign:"center"}}>{gift.action} </Link>
                </div>
              </article>
            ))}
          </div>
          <p style={{textAlign:"center",fontSize:13,color:"#675B60",margin:"16px 0 0"}}>Product photos are supplier examples. Available sizes, print placement, and checkout eligibility vary by item.</p>
        </section>

        <section aria-labelledby="how-title" style={{marginTop:38,padding:"30px 22px",background:"white",borderRadius:18}}>
          <h2 id="how-title" style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:32,color:"#652C46",textAlign:"center",margin:"0 0 22px"}}>How it works</h2>
          <ol style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(195px,1fr))",gap:12,listStyle:"none",padding:0,margin:0}}>
            {[
              ["1. Pick your item","Choose a magnet, ornament, keychain, or another gift."],
              ["2. Add your picture","Upload a photo, choose a saved design, or color online for free."],
              ["3. Make it yours","Move and resize your artwork, preview it, and confirm your design."],
              ["4. Order if available","Check the product price and shipping before completing secure checkout."],
            ].map(([title,text])=>(
              <li key={title} style={{background:"#FCF5EB",borderRadius:12,padding:"17px"}}>
                <strong style={{display:"block",color:"#652C46",marginBottom:9}}>{title}</strong>
                <span style={{lineHeight:1.6}}>{text}</span>
              </li>
            ))}
          </ol>
          <p style={{lineHeight:1.6,textAlign:"center",maxWidth:770,margin:"20px auto 0",fontSize:14}}>Only supplier-approved options offer checkout. Paid personalized merchandise is reviewed before it enters production; shipping and delivery dates are not guaranteed.</p>
        </section>

        <section aria-labelledby="color-title" style={{marginTop:36,background:"#EADCE5",borderRadius:18,padding:"30px 24px",display:"flex",gap:24,flexWrap:"wrap",alignItems:"center",justifyContent:"space-around"}}>
          <div style={{maxWidth:520}}>
            <p style={{fontWeight:800,letterSpacing:1,color:"#80546B",fontSize:13}}>FREE TO TRY</p>
            <h2 id="color-title" style={{fontFamily:"Georgia,serif",fontSize:32,fontWeight:400,color:"#652C46",margin:"0 0 12px"}}>Try coloring online first.</h2>
            <p style={{lineHeight:1.65}}>Choose from Christmas, New Year's Eve, MLK Day, and everyday designs. Color on your screen, then use your artwork on an eligible personalized product if you like.</p>
            <Link href="/creative-studio/gallery" style={{...buttons,background:"#652C46",color:"white",marginTop:8}}>See Free Coloring Designs </Link>
          </div>
          <img src="/creative-studio/designs/online-christmas-snowman.svg" alt="Snowman coloring design available in NOVÉA Creative Studio" style={{width:185,maxWidth:"100%",background:"#FFFFFF",borderRadius:10,border:"1px solid #CBB8BF"}} />
        </section>
        <footer style={{textAlign:"center",marginTop:40,fontSize:14}}>
          <p>Questions about creating a gift? <a href="mailto:noveaprintables@gmail.com" style={{color:"#652C46"}}>Contact NOVÉA</a></p>
          <p><Link href="/" style={{color:"#652C46"}}>Back to NOVÉA Home</Link></p>
        </footer>
      </div>
    </main>
  );
}
