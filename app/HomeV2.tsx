"use client";

import {useEffect,useState} from "react";

/** NOVÉA homepage v2 (redesign draft, 12/21): coloring and creating first,
 * then products. Products, photos and prices come from the live catalog. */
import FreePagesForm from "./free-coloring-pages/FreePagesForm";
import {artCredit,COLORING_DESIGNS} from "../lib/coloring-designs";
// Owner 12/21: lead with the detailed, grown-up pages ("seems like a child site").
const COLOR_TODAY:Array<[string,string]>=[["butterfly-garden","Butterfly Garden"],["christmas-bells-and-blooms","Christmas Bells and Blooms"],
  ["cozy-cat-reading-nook","Cozy Cat Reading Nook"],["snowy-holiday-bakery","Snowy Holiday Bakery"],["cozy-winter-cottage","Cozy Winter Cottage"]];
// The last tile shows there are more pages (owner, 12/21: a row of 6 looked like the only ones).
const MORE_PAGES=["new-years-celebration-2026","christmas-tree-companions","winter-woodland-fox","christmas-magic"];
type Item={blueprintId:number;title:string;category:string;image:string;priceFromCents:number|null;priceVaries?:boolean};

const SHOP="/creative-studio/products";
const productHref=(title:string)=>SHOP+"?q="+encodeURIComponent(title);
const money=(c:number)=>"$"+(c/100).toFixed(2);
// Friendlier names on the home page boxes: "Accent Coffee Mug (11, 15oz)" → "Accent Coffee Mug".
const shortName=(t:string)=>t.replace(/\s*\([^)]*\)/g,"").replace(/,\s*\d+\s*oz\b.*$/i,"").replace(/\s{2,}/g," ").trim()||t;

// Same 12 categories as the shop page, in the same order as its buttons.
const CATEGORY_CIRCLES:Array<{label:string;category:string;pick:(i:Item)=>boolean}>=[
  {label:"Clothing",category:"Clothing",pick:i=>i.category==="Clothing"},
  {label:"Home & Decor",category:"Home",pick:i=>["Home Decor","Kitchen & Dining","Drinkware"].includes(i.category)},
  {label:"Kids & Baby",category:"Kids",pick:i=>i.category==="Baby & Kids"},
  {label:"Ornaments",category:"Ornaments",pick:i=>/ornament/i.test(i.title)},
  {label:"Accessories",category:"Accessories",pick:i=>i.category==="Accessories"&&!/ornament/i.test(i.title)},
  {label:"Bags & Totes",category:"Bags",pick:i=>i.category==="Tote Bags"},
  {label:"Phone & Tech",category:"Tech",pick:i=>i.category==="Phone Cases & Accessories"},
  {label:"Wall Art",category:"Art",pick:i=>i.category==="Wall Art & Posters"},
  {label:"Pets",category:"Pets",pick:i=>i.category==="Pet Accessories"},
  {label:"Candles",category:"Candles",pick:i=>/candle/i.test(i.title)},
  {label:"Journals & Paper",category:"Stationery",pick:i=>i.category==="Journals & Notebooks"},
  {label:"Games & Puzzles",category:"Games",pick:i=>/puzzle|game|mahjong|cards/i.test(i.title)},
];
const ROWS:Array<{title:string;pick:(i:Item)=>boolean}>=[
  {title:"Clothing & accessories",pick:i=>["Clothing","Accessories","Baby & Kids"].includes(i.category)},
  {title:"For the home",pick:i=>["Home Decor","Kitchen & Dining","Drinkware","Wall Art & Posters"].includes(i.category)},
];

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
        (i.priceFromCents as number)<=5000)); // owner 12/24: nothing over $50 on the home page
    }).catch(()=>{});
    return()=>{active=false;};
  },[]);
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
  const valentine=firstOf([/mug/i,/puzzle/i,/blanket/i,/candle/i,/pillow/i]).slice(0,4);
  const underTwenty:Item[]=[];
  for(const it of items){
    if(underTwenty.length>=4)break;
    if((it.priceFromCents??99999)>2000||topUsed.has(photo(it))||underTwenty.some(u=>u.category===it.category))continue;
    underTwenty.push(it);topUsed.add(photo(it));
  }
  // Most giftable first, then anything else in the group.
  const pets=[...firstOf([/bandana/i,/bowl/i,/\bbed\b/i,/collar|tag/i],"Pet Accessories")];
  pets.push(...take(i=>i.category==="Pet Accessories"&&/\b(?:pet|dog|cat)\b/i.test(i.title),4-pets.length));
  const kids=[...firstOf([/onesie|bodysuit/i,/swaddle|blanket/i,/t-?shirt|\btee\b/i,/hoodie|beanie/i],"Baby & Kids")];
  kids.push(...take(i=>i.category==="Baby & Kids",4-kids.length));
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

  // Each circle gets a different product photo (an ornament can also be
  // listed under Accessories, so never reuse a photo already shown).
  const usedPhotos=new Set<string>();
  const circles=CATEGORY_CIRCLES.map(c=>{
    const pick=items.find(i=>c.pick(i)&&!usedPhotos.has(photo(i)));
    if(pick)usedPhotos.add(photo(pick));
    return {label:c.label,href:SHOP+"?category="+c.category,image:pick?photo(pick):undefined};
  });
  // Products that already have option photos come first in each row.
  const rows=ROWS.map(r=>({title:r.title,list:items.filter(r.pick).slice(0,10)})).filter(r=>r.list.length);

  return <main id="home" className="nh">
    <section className="nh-hero" aria-label="10% off your first order and featured gifts">
      <div className="nh-wrap nh-top">
        <div className="nh-toprow">
          <div className="nh-offer">
            <span className="nh-offer-kicker">NEW HERE?</span>
            <h1>10% off your first order</h1>
            <p>Use your own photo, name or artwork, or color one of our designs. Taken off automatically at checkout.</p>
            <div className="nh-buttons">
              <a className="nh-btn nh-btn-white" href={SHOP}>Shop gifts</a>
              <a className="nh-btn nh-btn-ghost" href={SHOP}>Upload a photo</a>
            </div>
            <small>Most items · one-item orders · not on rugs</small>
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
            <div className="nh-box-grid">
              {(b.list.length?b.list:[null,null,null,null]).map((it,k)=>it?
                <a key={it.blueprintId} href={productHref(it.title)} className="nh-box-item">
                  <span className="nh-box-img"><img src={photo(it)} alt="" loading="lazy"/></span>
                  <span className="nh-box-name">{shortName(it.title)}</span>
                  <span className="nh-box-price">{it.priceVaries?"from ":""}{money(it.priceFromCents as number)}</span>
                </a>:<span key={k} className="nh-box-img nh-box-wait" aria-hidden="true"/>)}
            </div>
            <a className="nh-box-more" href={b.href}>{b.more}</a>
          </div>)}
          <div className="nh-box" style={{background:"#FFF6E5"}}>
            <h2><a href="/creative-studio/gallery">Color it, gift it</a></h2>
            <a href="/creative-studio/gallery" className="nh-box-color">
              <img src="/creative-studio/designs/v2/butterfly-garden.png" alt="Butterfly Garden coloring page"/>
            </a>
            <p className="nh-box-note">Color a free page online, then put it on a mug, tote or ornament.</p>
            <a className="nh-box-more" href="/creative-studio/gallery">Start coloring</a>
          </div>
        </div>
      </div>
    </section>

    <section className="nh-wrap nh-section" aria-labelledby="nh-ways">
      <h2 id="nh-ways">Three ways to make it yours</h2>
      <div className="nh-ways">
        <a href="/creative-studio/gallery"><span>🎨</span><b>Color a design</b><small>Pick a page and add your colors</small></a>
        <a href="/creative-studio/products"><span>📷</span><b>Upload a photo</b><small>Pets, family, kids&apos; art</small></a>
        <a href={SHOP}><span>🎁</span><b>Shop gifts</b><small>Add a name and order</small></a>
      </div>
    </section>

    <section className="nh-wrap nh-section" aria-labelledby="nh-color">
      <div className="nh-row-head"><h2 id="nh-color">Color one today <span className="nh-count">· {COLORING_DESIGNS.length} free pages to pick from</span></h2><a href="/creative-studio/gallery">See all {COLORING_DESIGNS.length}</a></div>
      <div className="nh-row">
        {COLOR_TODAY.map(([id,name])=><a key={id} href={"/creative-studio/color?design="+id} className="nh-card">
          <span className="nh-card-img nh-color-img"><img src={"/creative-studio/designs/v2/"+id+".png"} alt={name+" coloring page"} loading="lazy"/></span>
          <span className="nh-card-title">{name}</span>
          {artCredit(id)&&<span style={{fontSize:12,fontStyle:"italic",color:"#652C46"}}>{artCredit(id)}</span>}
          <span className="nh-card-ship">Color online free</span>
        </a>)}
        <a href="/creative-studio/gallery" className="nh-card nh-more-card">
          <span className="nh-card-img nh-more-grid">{MORE_PAGES.map(id=><img key={id} src={"/creative-studio/designs/v2/"+id+".png"} alt="" loading="lazy"/>)}
            <span className="nh-more-badge">+{COLORING_DESIGNS.length-COLOR_TODAY.length} more</span></span>
          <span className="nh-card-title">See all {COLORING_DESIGNS.length} pages</span>
          <span className="nh-card-ship">Cottages, cats, foxes, fireworks…</span>
        </a>
      </div>
    </section>

    <section className="nh-free" aria-labelledby="nh-free-title">
      <div className="nh-wrap nh-free-inner">
        <div><h2 id="nh-free-title">Free printables, your pick</h2><p>As many coloring pages as you like, plus 120 activities, cursive worksheets and 2027 calendars. Pick what you like and we&apos;ll email you a download link.</p></div>
        <div className="nh-free-form"><FreePagesForm/></div>
      </div>
    </section>

    <section className="nh-wrap nh-section" aria-labelledby="nh-cats">
      <h2 id="nh-cats">Put it on something</h2>
      <div className="nh-circles">
        {circles.map(c=><a key={c.label} href={c.href} className="nh-circle">
          <span className="nh-circle-img">{c.image&&<img src={c.image} alt=""/>}</span>{c.label}</a>)}
        <a href="/free-printables" className="nh-circle">
          <span className="nh-circle-img nh-circle-text">Free</span>Printables &amp; Calendars</a>
        <a href="/creative-studio" className="nh-circle">
          <span className="nh-circle-img nh-circle-plum">✎</span>Creative Studio</a>
      </div>
    </section>


    {rows.map(r=><section key={r.title} className="nh-wrap nh-section" aria-label={r.title}>
      <div className="nh-row-head"><h2>{r.title}</h2><a href={SHOP}>See all</a></div>
      <div className="nh-row">
        {r.list.map(i=><a key={i.blueprintId} href={productHref(i.title)} className="nh-card">
          <span className="nh-card-img"><img src={photo(i)} alt="" loading="lazy"/></span>
          <span className="nh-card-title">{i.title}</span>
          <span className="nh-card-price">{i.priceVaries?"From ":""}{money(i.priceFromCents as number)}</span>
        </a>)}
      </div>
    </section>)}

    <section className="nh-studio" aria-labelledby="nh-studio-title">
      <div className="nh-wrap nh-studio-inner">
        <div>
          <h2 id="nh-studio-title">Design your own in Creative Studio</h2>
          <p>Color our artwork, draw something new or upload a photo, then put it on any product. Free, on phone or computer.</p>
          <a className="nh-btn nh-btn-white" href="/creative-studio">Start creating</a>
        </div>
        <ol>
          <li><b>1</b><span>Make a design</span><small>Color, draw or upload</small></li>
          <li><b>2</b><span>Pick a product</span><small>See it on the real item</small></li>
          <li><b>3</b><span>Order</span><small>Shipped free in the U.S.</small></li>
        </ol>
      </div>
    </section>

    <section className="nh-wrap nh-section" aria-labelledby="nh-print">
      <div className="nh-row-head"><h2 id="nh-print">Free printables: coloring, activities &amp; calendars</h2><a href="/free-printables">See all</a></div>
      <div className="nh-links">
        <a href="/free-coloring-pages">Free coloring pages</a>
        <a href="/coloring-pages">Browse coloring pages</a>
        <a href="/activity-center">Activity center</a>
        <a href="/cursive-writing-practice">Cursive worksheets</a>
        <a href="/calendars">Calendars</a>
      </div>
    </section>

    <section className="nh-trust" aria-label="Why shop NOVÉA">
      <div className="nh-wrap nh-trust-inner">
        <div><b>Most items ship free</b><span>Shipping is built into the price</span></div>
        <div><b>Free customization</b><span>No design fees, ever</span></div>
        <div><b>Made to order</b><span>Printed just for you</span></div>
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
      .nh-boxes{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}
      .nh-box{border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:10px}
      .nh-hero .nh-box h2{margin:0;font-family:Georgia,'Times New Roman',serif;font-size:21px;color:#652C46}
      .nh-box-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .nh-box-item{display:flex;flex-direction:column;gap:3px;min-width:0}
      .nh-box-img{display:block;aspect-ratio:1/1;background:#F4F1EE;border-radius:10px;overflow:hidden}
      .nh-box-img img{width:100%;height:100%;object-fit:contain;display:block}
      .nh-box-wait{background:#EDE6E9}
      .nh-box-name{font-size:12.5px;line-height:1.3;color:#2B1D23;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
      .nh-box-price{font-size:13px;font-weight:700;color:#652C46}
      .nh-box-more{margin-top:auto;font-weight:700;color:#652C46!important}
      .nh-box-color{display:block;aspect-ratio:1/1;background:#FFFFFF;border-radius:10px;overflow:hidden}
      .nh-box-color img{width:100%;height:100%;object-fit:contain;display:block}
      .nh-box-note{margin:0;font-size:14px;line-height:1.45;color:#4D3A42}
      @media(max-width:640px){.nh-show{display:none}}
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
      .nh-free{background:#F4EBEF;margin-top:34px}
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
