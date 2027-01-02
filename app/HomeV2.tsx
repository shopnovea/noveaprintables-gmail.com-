"use client";
import { UsaFlag } from "./UsaBadge";
import NewsletterSignup from "./NewsletterSignup";

import {useEffect,useState} from "react";
import {loadPulledDesigns,type PulledDesign} from "../lib/pulled-designs";

/** NOVÉA homepage v2 (redesign draft, 12/21): coloring and creating first,
 * then products. Products, photos and prices come from the live catalog. */
import FreePagesForm from "./free-coloring-pages/FreePagesForm";
// Owner 12/21: lead with the detailed, grown-up pages ("seems like a child site").
// The last tile shows there are more pages (owner, 12/21: a row of 6 looked like the only ones).
type Item={blueprintId:number;title:string;category:string;image:string;priceFromCents:number|null;priceVaries?:boolean;label?:string};

const SHOP="/creative-studio/products";
const productHref=(title:string)=>SHOP+"?q="+encodeURIComponent(title);
const money=(c:number)=>"$"+(c/100).toFixed(2);
// Friendlier names on the home page boxes: "Accent Coffee Mug (11, 15oz)" → "Accent Coffee Mug".
const shortName=(t:string)=>t.replace(/\bWindow\s+(?=Tie[- ]?Dye)/i,"").replace(/\s*\([^)]*\)/g,"").replace(/,\s*\d+\s*oz\b.*$/i,"").replace(/\s{2,}/g," ").trim()||t;

// Same 12 categories as the shop page, in the same order as its buttons.
// Owner 12/30: category boxes turn through their items like the photo slideshow:
// 4 at a time, every few seconds, with ‹ › and dots. Stops while the mouse is on it.
function BoxPager({list,still,delay,name}:{list:Item[];still:boolean;delay:number;name:string}){
  const pages=list.length>=8?Math.floor(list.length/4):1;
  const [pg,setPg]=useState(0);
  const [hold,setHold]=useState(false);
  useEffect(()=>{
    if(still||hold||pages<2)return;
    let t=0;
    const s=window.setTimeout(()=>{t=window.setInterval(()=>setPg(p=>(p+1)%pages),5000);},delay);
    return()=>{window.clearTimeout(s);window.clearInterval(t);};
  },[still,hold,pages,delay]);
  const shown=list.slice((pg%pages)*4,(pg%pages)*4+4);
  return <div onMouseEnter={()=>setHold(true)} onMouseLeave={()=>setHold(false)} onFocus={()=>setHold(true)} onBlur={()=>setHold(false)}>
    <div className="nh-box-grid nh-box-fade" key={pg%pages}>
      {shown.map(it=><a key={it.blueprintId+":"+it.image} href={productHref(it.title)} className="nh-box-item">
        <span className="nh-box-img"><img src={it.image} alt="" loading="lazy"/></span>
        <span className="nh-box-name">{shortName(it.label??it.title)}</span>
        <span className="nh-box-price">{it.priceVaries?"from ":""}{money(it.priceFromCents as number)}</span>
      </a>)}
    </div>
    {pages>1&&<div className="nh-show-dots nh-box-dots">
      <button type="button" aria-label={"Previous "+name} onClick={()=>setPg(p=>(p-1+pages)%pages)}>‹</button>
      {Array.from({length:pages},(_,k)=><button key={k} type="button" aria-label={name+" page "+(k+1)} aria-current={k===pg%pages}
        className={k===pg%pages?"nh-dot nh-dot-on":"nh-dot"} onClick={()=>setPg(k)}/>)}
      <button type="button" aria-label={"Next "+name} onClick={()=>setPg(p=>(p+1)%pages)}>›</button>
    </div>}
  </div>;
}

export default function HomeV2(){
  const [items,setItems]=useState<Item[]>([]);
  const [slide,setSlide]=useState(0);
  const [paused,setPaused]=useState(false);
  const [still,setStill]=useState(false);
  useEffect(()=>{
    const m=window.matchMedia("(prefers-reduced-motion: reduce)");
    const on=()=>setStill(m.matches);on();
    m.addEventListener("change",on);return()=>m.removeEventListener("change",on);
  },[]);

  useEffect(()=>{
    let active=true;
    void fetch("/api/expansion-catalog").then(r=>r.ok?r.json():null).then(d=>{
      if(!active||!Array.isArray(d?.items))return;
      setItems((d.items as Item[]).filter(i=>typeof i.title==="string"&&
        typeof i.image==="string"&&/^https:\/\//.test(i.image)&&
        Number.isSafeInteger(i.priceFromCents)&&(i.priceFromCents as number)>0&&
        (i.priceFromCents as number)<=4000)); // owner 12/24: nothing over $40 on the home page
    }).catch(()=>{});
    return()=>{active=false;};
  },[]);
  const [pulled,setPulled]=useState<PulledDesign[]>([]);
  useEffect(()=>{void loadPulledDesigns().then(setPulled);},[]);
  // Listings use Printify's professional catalog photos.
  const photo=(i:Item)=>i.image;

  // Owner 12/24: top of the page = 10% box + five gift boxes with real items
  // (one photo is never used twice).
  const topUsed=new Set<string>();
  const take=(pick:(i:Item)=>boolean,n:number)=>{
    const out:Item[]=[];
    for(const it of items){
      if(out.length>=n)break;
      if(!pick(it)||topUsed.has(photo(it)))continue;
      out.push(it);topUsed.add(photo(it));
    }
    return out;
  };
  const firstOf=(res:RegExp[],cat?:string)=>res.map(re=>items.find(i=>re.test(i.title)&&(!cat||i.category===cat)&&!topUsed.has(photo(i))))
    .flatMap(i=>{if(!i)return [];topUsed.add(photo(i));return [i];});
  // Owner 12/28: her own Valentine's products (made in Printify) come first, with her photos.
  const mine:Item[]=pulled.filter(d=>/valentin/i.test(d.title)&&d.mockups[0]).flatMap(d=>{
    const base=items.find(i=>i.blueprintId===d.blueprintId);
    if(!base||topUsed.has(d.mockups[0]))return [];
    topUsed.add(d.mockups[0]);return [{...base,image:d.mockups[0],label:d.title}];
  }).filter((it,k,a)=>a.findIndex(x=>x.blueprintId===it.blueprintId)===k);
  const valentine=[...mine,...firstOf([/mug/i,/puzzle/i,/blanket/i,/candle/i,/pillow/i])].slice(0,4);
  const underTwenty:Item[]=[];
  for(const it of items){
    if(underTwenty.length>=8)break;
    if((it.priceFromCents??99999)>2000||topUsed.has(photo(it))||underTwenty.filter(u=>u.category===it.category).length>=(underTwenty.length<4?1:2))continue;
    underTwenty.push(it);topUsed.add(photo(it));
  }
  // Most giftable first, then anything else in the group.
  const pets=[...firstOf([/bandana/i,/bowl/i,/\bbed\b/i,/collar|tag/i],"Pet Accessories")];
  pets.push(...take(i=>i.category==="Pet Accessories"&&/\b(?:pet|dog|cat)\b/i.test(i.title),8-pets.length));
  const kids=[...firstOf([/onesie|bodysuit/i,/swaddle|blanket/i,/t-?shirt|\btee\b/i,/hoodie|beanie/i],"Baby & Kids")];
  kids.push(...take(i=>i.category==="Baby & Kids",8-kids.length));
  const boxes:Array<{title:string;href:string;more:string;tint:string;list:Item[]}>=[
    {title:"Valentine's gifts",href:"/valentines-day-gifts",more:"Shop Valentine's",tint:"#FCE8EF",list:valentine},
    {title:"Gifts under $20",href:SHOP+"?price=under-20",more:"See all under $20",tint:"#FFFFFF",list:underTwenty},
    {title:"Pet gifts",href:SHOP+"?category=Pets",more:"Shop pet gifts",tint:"#FFFFFF",list:pets},
    {title:"For kids & baby",href:SHOP+"?category=Kids",more:"Shop kids & baby",tint:"#FFFFFF",list:kids},
  ];
  // Owner 12/24: a scrolling photo box next to the smaller 10% box. A mix of
  // departments, photos not already in the boxes.
  const slides:Item[]=[];
  for(const cat of ["Drinkware","Clothing","Home Decor","Accessories","Wall Art & Posters","Tote Bags","Kitchen & Dining","Journals & Notebooks","Phone Cases & Accessories","Drinkware","Clothing","Home Decor"]){
    const found=items.find(i=>i.category===cat&&!topUsed.has(photo(i)));
    if(found){slides.push(found);topUsed.add(photo(found));}
  }

  // Owner 12/25: more groups of items under the first row (photos never repeat).
  // Pick the most giftable kinds first, then fill the rest of the box.
  // Owner 12/30: each box turns through more items like the photo slideshow (4 at a time).
  const PER_BOX=12;
  const pickOrdered=(res:RegExp[],ok:(i:Item)=>boolean)=>{
    const out:Item[]=[];const names=new Set<string>();
    const kind=(i:Item)=>res.findIndex(re=>re.test(i.title));
    const add=(i:Item)=>{out.push(i);names.add(shortName(i.title));topUsed.add(photo(i));};
    const fits=(i:Item)=>ok(i)&&kind(i)>=0&&!topUsed.has(photo(i))&&!names.has(shortName(i.title));
    // One of each kind first, in order; then a second of a kind if room is left.
    for(const re of res){if(out.length>=4)break;const f=items.find(i=>fits(i)&&kind(i)===res.indexOf(re));if(f)add(f);}
    for(const i of items){if(out.length>=4)break;if(fits(i)&&out.filter(o=>kind(o)===kind(i)).length<2)add(i);}
    // More pages: any other fitting item, at most 3 of one kind.
    for(const i of items){if(out.length>=PER_BOX)break;if(fits(i)&&out.filter(o=>kind(o)===kind(i)).length<3)add(i);}
    return out;
  };
  const notKidsPets=(i:Item)=>!/\b(?:pet|dog|cat|baby|kids?|toddler|youth|infant)\b/i.test(i.title);
  const moreBoxes=[
    {title:"Mugs & drinkware",href:SHOP+"?q=mug",more:"Shop mugs & more",tint:"#FFFFFF",
      list:pickOrdered([/coffee mug|ceramic mug/i,/tumbler/i,/travel mug/i,/(?:water )?bottle/i,/wine glass|pint glass|drinking glass|can cooler/i],i=>i.category!=="Pet Accessories")},
    {title:"Clothing",href:SHOP+"?category=Clothing",more:"Shop clothing",tint:"#FFFFFF",
      list:pickOrdered([/\bt-?shirt|\btee\b/i,/hoodie/i,/crewneck|sweatshirt/i,/long sleeve/i,/beanie/i,/socks|tank|polo|\bcap\b/i],notKidsPets)},
    {title:"Home decor",href:SHOP+"?category=Home",more:"Shop home decor",tint:"#FFFFFF",
      list:pickOrdered([/pillow/i,/blanket/i,/\bsign\b/i,/doormat|door mat/i,/canvas print|wall canvas|poster/i,/coaster/i],i=>!/\bcap\b|hat\b/i.test(i.title)&&notKidsPets(i))},
    {title:"Bags & totes",href:SHOP+"?category=Bags",more:"Shop bags",tint:"#FFFFFF",
      list:pickOrdered([/tote/i,/backpack/i,/pouch/i,/duffel|weekender/i,/drawstring/i],notKidsPets)},
    {title:"Jewelry & keepsakes",href:SHOP+"?category=Jewelry",more:"Shop jewelry",tint:"#FFFFFF",
      list:pickOrdered([/necklace|pendant|locket/i,/bracelet/i,/earring/i,/ornament/i,/keychain/i],i=>!/airtag/i.test(i.title))},
    {title:"Wall art",href:SHOP+"?category=Art",more:"Shop wall art",tint:"#FFFFFF",
      list:pickOrdered([/canvas/i,/poster/i,/framed/i,/acrylic|metal|wood/i,/./],i=>i.category==="Wall Art & Posters")},
    {title:"Phone & tech",href:SHOP+"?category=Tech",more:"Shop phone & tech",tint:"#FFFFFF",
      list:pickOrdered([/phone case|iphone|samsung/i,/mouse pad/i,/airpods?|earbud/i,/laptop|tablet/i,/charg|cover|sleeve|case/i],i=>/^(?:Phone Cases & Accessories|Mouse Pads|Phone & Tech)$/.test(i.category)||/phone case|mouse pad/i.test(i.title))},
    {title:"Journals & paper",href:SHOP+"?category=Stationery",more:"Shop journals & paper",tint:"#FFFFFF",
      list:pickOrdered([/journal|notebook/i,/card/i,/calendar|planner/i,/sticker|bookmark|wrap|paper/i,/./],i=>/^(?:Journals & Notebooks|Gift Wrap & Packaging|Stationery & Gift Wrap|Stationery)$/.test(i.category))},
    {title:"Kitchen",href:SHOP+"?category=Home",more:"Shop kitchen",tint:"#FFFFFF",
      list:pickOrdered([/apron/i,/towel/i,/cutting board/i,/placemat|coaster/i,/./],i=>i.category==="Kitchen & Dining"&&!/\bcap\b|hat\b/i.test(i.title))},
    {title:"Accessories",href:SHOP+"?category=Accessories",more:"Shop accessories",tint:"#FFFFFF",
      list:pickOrdered([/keychain/i,/hat|cap/i,/sticker|magnet/i,/socks|scarf|bag tag|luggage/i,/./],i=>/^(?:Accessories|Other Gifts)$/.test(i.category)&&notKidsPets(i))},
  ].filter(b=>b.list.length>=2);

  const slideCount=slides.length;
  useEffect(()=>{
    if(paused||still||slideCount<2)return;
    const t=window.setInterval(()=>setSlide(s=>(s+1)%slideCount),3500);
    return()=>window.clearInterval(t);
  },[paused,still,slideCount]);
  const current=slideCount?slides[slide%slideCount]:null;
  useEffect(()=>{
    if(slideCount<2)return;
    const next=slides[(slide+1)%slideCount];
    if(next){const img=new Image();img.src=photo(next);}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[slide,slideCount]);

  // Products that already have option photos come first in each row.

  return <main id="home" className="nh">
    <section className="nh-hero" aria-label="10% off your first order and featured gifts">
      <div className="nh-wrap nh-top">
        <div className="nh-toprow">
          <div className="nh-offer">
            <span className="nh-offer-kicker">NEW HERE?</span>
            <h1>10% off your first order</h1>
            <p>Use your own photo, name or artwork, or color one of our designs. Taken off automatically at checkout on eligible items. <a href="/shipping-policy#first-order" style={{color:"inherit"}}>Details</a></p>
            <div className="nh-buttons">
              <a className="nh-btn nh-btn-white" href={SHOP}>Shop gifts</a>
              <a className="nh-btn nh-btn-ghost" href={SHOP}>Upload a photo</a>
            </div>
            <small>Your first order · most items · not on rugs or pet beds</small>
          </div>
          <div className="nh-show"
            onPointerEnter={e=>{if(e.pointerType==="mouse")setPaused(true);}}
            onPointerLeave={()=>setPaused(false)}>
            {current?<a href={productHref(current.title)} className="nh-show-card">
              <img src={photo(current)} alt={current.title}/>
              <span className="nh-show-cap"><b>{shortName(current.title)}</b>
                <span>{current.priceVaries?"from ":""}{money(current.priceFromCents as number)}</span></span>
            </a>:<span className="nh-show-card nh-box-wait" aria-hidden="true"/>}
            {slideCount>1&&<div className="nh-show-dots">
              <button type="button" aria-label="Previous product" onClick={()=>setSlide(s=>(s-1+slideCount)%slideCount)}>‹</button>
              {slides.map((it,k)=><button key={it.blueprintId} type="button" aria-label={"Show "+shortName(it.title)}
                aria-current={k===slide%slideCount} className={k===slide%slideCount?"nh-dot nh-dot-on":"nh-dot"} onClick={()=>setSlide(k)}/>)}
              <button type="button" aria-label="Next product" onClick={()=>setSlide(s=>(s+1)%slideCount)}>›</button>
            </div>}
          </div>
        </div>
        <div className="nh-boxes">
          {boxes.map(b=><div key={b.title} className="nh-box" style={{background:b.tint}}>
            <h2><a href={b.href}>{b.title}</a></h2>
            {b.list.length?<BoxPager list={b.list} still={still} delay={600*boxes.indexOf(b)} name={b.title}/>:
            <div className="nh-box-grid">
              {[0,1,2,3].map(k=><span key={k} className="nh-box-img nh-box-wait" aria-hidden="true"/>)}
            </div>}
            <a className="nh-box-more" href={b.href}>{b.more}</a>
          </div>)}
          <div className="nh-box" style={{background:"#FFF6E5"}}>
            <h2>How it works</h2>
            <div className="nh-box-ways">
              <a href={SHOP}><span aria-hidden="true">1</span><span><b>Pick a gift</b><small>Mug, shirt, blanket and more</small></span></a>
              <div className="nh-way-step"><span aria-hidden="true">2</span><span><b>Make it yours</b><small><a href={SHOP}>Add a photo, name or anything you desire</a>, or <a href="/creative-studio/gallery">color one of our designs</a></small></span></div>
              <div className="nh-way-step"><span aria-hidden="true">3</span><span><b>We print and ship it</b><small>Made just for you</small></span></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    {moreBoxes.length>0&&<section className="nh-wrap nh-more-boxes" aria-label="More gift ideas">
      <div className="nh-boxes">
        {moreBoxes.map(b=><div key={b.title} className="nh-box" style={{background:b.tint}}>
          <h2><a href={b.href}>{b.title}</a></h2>
          <BoxPager list={b.list} still={still} delay={2400+700*moreBoxes.indexOf(b)} name={b.title}/>
          <a className="nh-box-more" href={b.href}>{b.more}</a>
        </div>)}
      </div>
    </section>}

    <section className="nh-free" aria-labelledby="nh-free-title">
      <div className="nh-wrap nh-free-inner">
        <div><h2 id="nh-free-title">Free printables, your pick</h2><p>As many coloring pages as you like, plus 120 activities, cursive worksheets and 2027 calendars. Pick what you like and we&apos;ll email you a download link.</p></div>
        <div className="nh-free-form"><FreePagesForm/></div>
      </div>
    </section>

    <section className="nh-trust" aria-label="Why shop NOVÉA">
      <div className="nh-wrap nh-trust-inner">
        <div><b>Most items ship free</b><span>Shipping is built into the price</span></div>
        <div><b>Free customization</b><span>No design fees, ever</span></div>
        <div><b style={{display:"inline-flex",alignItems:"center",gap:6}}><UsaFlag size={19}/>Printed in the USA</b><span>Made to order, just for you</span></div>
        <div><b>Bulk orders</b><span>5% off 10 or more. <a href="/bulk-orders" style={{textDecoration:"underline"}}>Get a quote</a></span></div>
      </div>
    </section>

    {/* Owner 12/22: a small, quiet invite for artists near the bottom. */}
    <section className="nh-wrap" aria-label="For artists" style={{padding:"18px 16px"}}>
      <a href="/artists" style={{display:"flex",flexWrap:"wrap",gap:"6px 14px",alignItems:"center",justifyContent:"center",textDecoration:"none",
        border:"1px solid #EADDE3",borderRadius:14,padding:"14px 18px",background:"#FAF6F8",color:"#2B1D23",textAlign:"center"}}>
        <b style={{fontFamily:"Georgia, serif",color:"#652C46",fontSize:18}}>Are you an artist?</b>
        <span style={{fontSize:15}}>Earn 5% on every sale with your design.</span>
        <span style={{fontWeight:700,color:"#652C46",textDecoration:"underline"}}>Submit your art</span>
      </a>
    </section>

    <NewsletterSignup inline />

    <footer className="nh-footer">
      <section className="nh-wrap" id="about">
        <h2>Inspired by Life. <em>Created with Love.</em></h2>
        <p>At NOVÉA ODELIS, we believe the little things make a beautiful difference. Create and color online for free, explore personalized gifts, and find creativity for every age, season and chapter of life.</p>
        <nav aria-label="Website policies" className="nh-policies">
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms-of-use">Terms of Use</a>
          <a href="/refund-policy">Refund Policy</a>
          <a href="mailto:noveaprintables@gmail.com">noveaprintables@gmail.com</a>
        </nav>
        <small>© 2026 NOVÉA ODELIS PRINTABLES. ALL RIGHTS RESERVED.</small>
      </section>
    </footer>

    <style>{`
      body{margin:0;background:#FFFFFF;color:#2B1D23;font-family:Arial,sans-serif}
      .nh *{box-sizing:border-box}
      .nh a{color:inherit;text-decoration:none}
      .nh-wrap{max-width:1240px;margin:0 auto;padding-left:16px;padding-right:16px}
      .nh-section{padding-top:34px;padding-bottom:6px}
      .nh h2{font-size:24px;margin:0 0 16px;color:#2B1D23}
      .nh-hero{background:#F4F1EE}
      .nh-hero-inner{display:flex;flex-wrap:wrap;gap:32px;align-items:center;padding-top:24px;padding-bottom:24px}
      .nh-hero-text{flex:1 1 380px;min-width:0;display:flex;flex-direction:column;gap:16px}
      .nh-pill{align-self:flex-start;background:#E9B949;color:#3B2A12;font-weight:700;font-size:12px;letter-spacing:1px;padding:6px 12px;border-radius:14px}
      .nh-hero h1{margin:0;font-size:clamp(32px,4.4vw,50px);line-height:1.08;color:#652C46;font-family:Georgia,'Times New Roman',serif}
      .nh-hero p{margin:0;font-size:18px;line-height:1.5;color:#4D3A42;max-width:520px}
      .nh-buttons{display:flex;gap:12px;flex-wrap:wrap}
      .nh-btn{background:#652C46;color:#FFFFFF!important;font-weight:700;padding:14px 26px;border-radius:26px;font-size:16px;display:inline-block}
      .nh-btn-outline{background:#FFFFFF;color:#652C46!important;border:2px solid #652C46}
      .nh-btn-white{background:#FFFFFF;color:#652C46!important}
      .nh-top{padding-top:20px;padding-bottom:22px;display:flex;flex-direction:column;gap:14px}
      .nh-toprow{display:flex;flex-wrap:wrap;gap:14px;align-items:stretch}
      .nh-offer{flex:1 1 380px;min-width:0;background:#652C46;color:#FFFFFF;border-radius:18px;padding:20px 24px;display:flex;flex-direction:column;justify-content:center;gap:10px}
      .nh-show{flex:1 1 380px;min-width:0;background:#FFFFFF;border-radius:18px;padding:12px;display:flex;flex-direction:column;gap:6px}
      .nh-show-card{flex:1;display:flex;align-items:center;gap:14px;min-height:150px}
      .nh-show-card img{width:46%;max-height:170px;aspect-ratio:1/1;object-fit:contain;border-radius:12px;background:#F4F1EE}
      .nh-show-cap{display:flex;flex-direction:column;gap:4px;font-size:16px;color:#2B1D23}
      .nh-show-cap span{font-weight:700;color:#652C46}
      .nh-show-dots{display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap}
      .nh-show-dots button{border:0;background:transparent;cursor:pointer;font-size:24px;color:#652C46;min-width:36px;min-height:36px}
      .nh-show-dots .nh-dot{min-width:0;min-height:0;width:9px;height:9px;border-radius:50%;background:#CDBFC5;padding:0}
      .nh-show-dots .nh-dot-on{background:#652C46}
      .nh-offer-kicker{font-size:12px;font-weight:700;letter-spacing:2px;color:#F3D9E5}
      .nh-hero .nh-offer h1{color:#FFFFFF;font-size:clamp(28px,3vw,36px)}
      .nh-hero .nh-offer p{color:#F7EAF0;font-size:15px;max-width:520px}
      .nh-offer .nh-btn{padding:11px 22px;font-size:15px}
      .nh-offer small{font-size:12px;color:#EBD3DE}
      .nh-btn-ghost{background:transparent;color:#FFFFFF!important;border:2px solid #FFFFFF}
      .nh-more-boxes{padding:0 16px 22px;margin-top:-6px}
      .nh-boxes{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}
      .nh-box{border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:10px}
      .nh-hero .nh-box h2{margin:0;font-family:Georgia,'Times New Roman',serif;font-size:21px;color:#652C46}
      .nh-box-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .nh-box-fade{animation:nhBoxFade .45s ease}
      @keyframes nhBoxFade{from{opacity:.25}to{opacity:1}}
      @media (prefers-reduced-motion: reduce){.nh-box-fade{animation:none}}
      .nh-box-dots{margin-top:2px}.nh-box-dots button{min-width:30px;min-height:30px;font-size:20px}
      .nh-box-item{display:flex;flex-direction:column;gap:3px;min-width:0}
      .nh-box-img{display:block;aspect-ratio:1/1;background:#F4F1EE;border-radius:10px;overflow:hidden}
      .nh-box-img img{width:100%;height:100%;object-fit:contain;display:block}
      .nh-box-wait{background:#EDE6E9}
      .nh-box-name{font-size:12.5px;line-height:1.3;color:#2B1D23;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
      .nh-box-price{font-size:13px;font-weight:700;color:#652C46}
      .nh-box-more{margin-top:auto;font-weight:700;color:#652C46!important}
      .nh-box-color{display:block;aspect-ratio:1/1;background:#FFFFFF;border-radius:10px;overflow:hidden}
      .nh-box-color img{width:100%;height:100%;object-fit:contain;display:block}
      .nh-box-ways{display:flex;flex-direction:column;gap:10px;flex:1}
      .nh-box-ways>a,.nh-box-ways>.nh-way-step{display:flex;gap:12px;align-items:center;background:#FFFFFF;border-radius:12px;padding:12px;flex:1}
      .nh-box-ways>*>span:first-child{flex:0 0 30px;height:30px;border-radius:50%;background:#652C46;color:#FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:15px}
      .nh-box-ways small a{color:#652C46;text-decoration:underline}
      .nh-box-ways b{display:block;color:#652C46;font-size:15px}
      .nh-box-ways small{display:block;color:#4D3A42;font-size:12.5px;line-height:1.35}
      .nh-box-note{margin:0;font-size:14px;line-height:1.45;color:#4D3A42}
      @media(max-width:640px){.nh-show{display:none}}
      @media(max-width:640px){.nh-boxes{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px;padding-bottom:8px}.nh-boxes>.nh-box{flex:0 0 78%;scroll-snap-align:start}}
      .nh-slide{flex:1 1 380px;min-width:0;display:flex;flex-direction:column;gap:10px}
      .nh-slide-card{position:relative;display:flex;flex-direction:column;aspect-ratio:4/3;background:#FFFFFF;border-radius:18px;overflow:hidden}
      .nh-slide-card img{flex:1 1 auto;min-height:0;width:100%;object-fit:contain;display:block;padding:14px 14px 0;box-sizing:border-box}
      .nh-slide-empty{background:#E4DED9}
      .nh-slide-caption{position:static;margin:10px 12px 12px;background:#F7F4F1;border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;gap:2px;font-size:15px;color:#2B1D23}
      .nh-slide-caption span{font-size:13px;color:#2F6B3E;font-weight:700}
      .nh-slide-controls{display:flex;justify-content:center;align-items:center;gap:8px}
      .nh-slide-controls button{border:0;background:transparent;cursor:pointer;font-size:26px;color:#652C46;min-width:44px;min-height:44px}
      .nh-slide-controls .nh-dot{min-width:0;min-height:0;width:10px;height:10px;border-radius:50%;background:#CDBFC5;padding:0}
      .nh-slide-controls .nh-dot-on{background:#652C46}
      @media(min-width:900px){.nh .nh-circles{grid-template-columns:repeat(7,minmax(0,1fr))}}
      .nh-circles{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:16px 12px;text-align:center;font-weight:700;font-size:14px}
      .nh-circle{display:flex;flex-direction:column;align-items:center;gap:8px}
      .nh-circle-img{width:88px;height:88px;border-radius:50%;background:#EDE9E5;overflow:hidden;display:flex;align-items:center;justify-content:center}
      .nh-circle-img img{width:100%;height:100%;object-fit:contain;padding:8px;box-sizing:border-box}
      .nh-circle-text{color:#2F6B3E;font-size:20px}
      .nh-circle-plum{background:#652C46;color:#FFFFFF;font-size:34px}
      .nh-row-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
      .nh-row-head a{color:#652C46!important;font-weight:700;text-decoration:underline!important}
      .nh-row{scrollbar-width:thin;scrollbar-color:#CDBFC5 transparent;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(170px,210px);gap:16px;overflow-x:auto;padding-bottom:10px;scroll-snap-type:x mandatory}
      .nh-card{display:flex;flex-direction:column;gap:6px;scroll-snap-align:start}
      .nh-count{font-size:.7em;font-weight:600;color:#6b5a62}
      .nh-more-grid{position:relative;display:grid!important;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:4px;padding:6px;background:#f6eef1}
      .nh-more-grid img{width:100%;height:100%;object-fit:contain;background:#fff;border-radius:4px;opacity:.75;padding:3px!important}
      .nh-more-badge{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#652C46;color:#fff;font-weight:800;font-size:15px;padding:8px 14px;border-radius:20px;box-shadow:0 2px 8px #0003;white-space:nowrap}
      .nh-more-card .nh-card-title{color:#652C46;text-decoration:underline}
      .nh-card-img{aspect-ratio:1/1;background:#F4F2F0;border-radius:14px;overflow:hidden;display:block}
      .nh-card-img img{width:100%;height:100%;object-fit:contain;display:block;padding:8px;box-sizing:border-box}
      .nh-card-title{font-weight:700;font-size:14px;line-height:1.3}
      .nh-card-price{font-weight:800;font-size:17px}
      .nh-card-ship{color:#2F6B3E;font-size:12px;font-weight:700}
      .nh-studio{background:#652C46;color:#FFFFFF;margin-top:34px}
      .nh-studio-inner{display:flex;flex-wrap:wrap;gap:30px;align-items:center;padding-top:40px;padding-bottom:40px}
      .nh-studio-inner>div{flex:1 1 340px;min-width:0;display:flex;flex-direction:column;gap:14px;align-items:flex-start}
      .nh-studio h2{color:#FFFFFF;font-size:30px;margin:0}
      .nh-studio p{margin:0;color:#F3D6E0;font-size:17px;line-height:1.5}
      .nh-studio ol{flex:1 1 420px;min-width:0;margin:0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:14px}
      .nh-studio li{background:#7A3A57;border-radius:14px;padding:18px;display:flex;flex-direction:column;gap:4px}
      .nh-studio li b{font-size:26px;color:#E9B949}
      .nh-studio li small{color:#F3D6E0}
      .nh-links{display:flex;flex-wrap:wrap;gap:12px}
      .nh-free-link{color:#652C46!important;font-weight:700;text-decoration:underline!important}
      .nh-ways{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
      .nh-ways a{border:2px solid #E3D6DC;border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:4px;background:#FBF8F9}
      .nh-ways span{font-size:28px}.nh-ways b{color:#652C46;font-size:18px;font-family:Georgia,'Times New Roman',serif}.nh-ways small{color:#5E4B52;font-size:14px}
      .nh-color-img{background:#FFFFFF;border:1px solid #EADDE3}
      .nh-free{background:#F4F1EE;margin-top:34px}
      .nh-free-inner{display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between;padding-top:28px;padding-bottom:28px}
      .nh-free-inner>div{flex:1 1 340px;min-width:0}
      .nh-free h2{color:#652C46;font-family:Georgia,'Times New Roman',serif;font-size:28px;margin:0 0 6px}
      .nh-free p{margin:0;color:#4D3A42}
      .nh-links a{border:2px solid #E3D6DC;border-radius:24px;padding:12px 20px;font-weight:700;color:#652C46!important}
      .nh-trust{background:#F4F2F0;margin-top:34px}
      .nh-trust-inner{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;text-align:center;padding-top:24px;padding-bottom:24px}
      .nh-trust-inner div{display:flex;flex-direction:column;gap:4px;color:#4A1F33}
      .nh-trust-inner span{font-size:14px;color:#5E4B52}
      .nh-footer{background:#2B1D23;color:#E6DCE0;text-align:center;padding:30px 0}
      .nh-footer h2{color:#FFFFFF;font-family:Georgia,'Times New Roman',serif}
      .nh-footer p{max-width:640px;margin:0 auto 16px;line-height:1.6}
      .nh-policies{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 22px;margin-bottom:12px}
      .nh-policies a{color:#FFFFFF!important;text-decoration:underline!important}
    `}</style>
  </main>;
}
