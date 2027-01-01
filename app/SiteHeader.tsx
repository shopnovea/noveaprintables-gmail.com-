"use client";
import { UsaFlag } from "./UsaBadge";
import {useEffect,useState} from "react";
import {usePathname} from "next/navigation";
import {supabase} from "../lib/supabase";
import {readCart,cartCount,CART_EVENT} from "../lib/cart-store";

/** One store header for every customer page: white, search first, a single
 * row of shopping categories. Hidden in owner tools and full-screen editors. */
const CATEGORIES:Array<{label:string;href:string}>=[
  {label:"Shop all",href:"/creative-studio/products"},
  {label:"Clothing",href:"/creative-studio/products?category=Clothing"},
  {label:"Home & Decor",href:"/creative-studio/products?category=Home"},
  {label:"Kids & Baby",href:"/creative-studio/products?category=Kids"},
  {label:"Bags & Totes",href:"/creative-studio/products?category=Bags"},
  {label:"Phone & Tech",href:"/creative-studio/products?category=Tech"},
  {label:"Wall Art",href:"/creative-studio/products?category=Art"},
  {label:"Pets",href:"/creative-studio/products?category=Pets"},
  {label:"Ornaments",href:"/creative-studio/products?category=Ornaments"},
  {label:"Hats & Caps",href:"/creative-studio/products?category=Hats"},
  {label:"Accessories",href:"/creative-studio/products?category=Accessories"},
  {label:"Jewelry",href:"/creative-studio/products?category=Jewelry"},
  {label:"Games & Puzzles",href:"/creative-studio/products?category=Games"},
  {label:"Journals & Paper",href:"/creative-studio/products?category=Stationery"},
  {label:"Candles",href:"/creative-studio/products?category=Candles"},
  {label:"Free Printables",href:"/free-printables"},
  {label:"Free Coloring Pages",href:"/free-coloring-pages"},
  // Owner 12/25: Ready-made Designs hidden until artist designs arrive (page kept at /designs).
];
const HIDDEN=[/^\/admin/,/^\/creative-studio\/editor/,/^\/creative-studio\/products\/editor/];

export default function SiteHeader(){
  const path=usePathname()??"/";
  // Owner 12/25: cart count in the header.
  const [cartItems,setCartItems]=useState(0);
  useEffect(()=>{
    const update=()=>setCartItems(cartCount(readCart()));
    update();
    window.addEventListener(CART_EVENT,update);
    window.addEventListener("storage",update);
    return()=>{window.removeEventListener(CART_EVENT,update);window.removeEventListener("storage",update);};
  },[]);
  const [signedIn,setSignedIn]=useState(false);
  useEffect(()=>{
    let active=true;
    void supabase.auth.getSession().then(({data})=>{if(active)setSignedIn(!!data.session?.user);});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSignedIn(!!s?.user));
    return()=>{active=false;subscription.unsubscribe();};
  },[]);
  if(HIDDEN.some(r=>r.test(path)))return null;
  return <header className="novea-site-header" style={{background:"#FFFFFF",
    borderBottom:"1px solid #E9E3E6",fontFamily:"Arial, sans-serif",position:"relative",zIndex:20}}>
    <div style={{background:"#652C46",color:"#FFFFFF",textAlign:"center",fontSize:13,
      fontWeight:700,padding:"7px 12px",letterSpacing:.3}}>
      🎁 10% off your first order · Free U.S. shipping on most items · Free customization ·{" "}
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, verticalAlign: "-1px" }}><UsaFlag size={17} />Printed in the USA</span>
    </div>
    <div className="sh-top" style={{maxWidth:1240,margin:"0 auto",padding:"12px 16px",display:"flex",
      flexWrap:"wrap",alignItems:"center",gap:"10px 18px"}}>
      <a href="/" className="sh-logo" aria-label="NOVÉA ODELIS home" style={{textDecoration:"none",color:"#652C46",
        display:"flex",flexDirection:"column",alignItems:"center",lineHeight:1}}>
        {/* paddingLeft balances the trailing letter-spacing so both lines are truly centered */}
        <span style={{fontFamily:"Georgia, 'Times New Roman', serif",fontWeight:700,fontSize:24,
          letterSpacing:1,paddingLeft:1}}>NOVÉA ODELIS</span>
        <span style={{fontSize:10,letterSpacing:3,paddingLeft:3,marginTop:3,color:"#7E6470"}}>PERSONALIZED GIFTS</span>
      </a>
      <form className="sh-search" action="/creative-studio/products" method="get" role="search"
        style={{flex:"1 1 320px",minWidth:0,display:"flex"}}>
        <label htmlFor="novea-site-search" style={{position:"absolute",left:-9999}}>Search products</label>
        <input id="novea-site-search" name="q" type="search"
          placeholder="Search mugs, shirts, ornaments…"
          style={{flex:1,minWidth:0,height:44,border:"2px solid #652C46",borderRight:0,
            borderRadius:"22px 0 0 22px",padding:"0 18px",fontSize:16}}/>
        <button type="submit" style={{height:44,border:0,borderRadius:"0 22px 22px 0",
          background:"#652C46",color:"#FFFFFF",fontWeight:700,padding:"0 18px",fontSize:15,
          cursor:"pointer"}}>Search</button>
      </form>
      <nav className="sh-acct" aria-label="Account" style={{display:"flex",gap:14,alignItems:"center",
        fontSize:14,fontWeight:700}}>
        <a href="/originals" className="sh-studio" style={{color:"#652C46",textDecoration:"none"}}>Originals</a>
        <a href="/creative-studio" className="sh-studio" style={{color:"#652C46",textDecoration:"none"}}>Creative Studio</a>
        <a href="/cart" aria-label={"Cart, "+cartItems+" item"+(cartItems===1?"":"s")} style={{color:"#652C46",textDecoration:"none",whiteSpace:"nowrap"}}>
          🛒 Cart{cartItems>0&&<span style={{marginLeft:4,background:"#652C46",color:"#fff",borderRadius:10,padding:"1px 7px",fontSize:12}}>{cartItems}</span>}</a>
        {/* Owner 12/21: a clear Log in button; once signed in, My account
            (designs and orders live there) and Log out. */}
        {signedIn?<>
          <a href="/my-designs" style={{color:"#652C46",textDecoration:"none"}}>My account</a>
          <button type="button" onClick={()=>{void supabase.auth.signOut().then(()=>{window.location.href="/";});}}
            style={{background:"#fff",color:"#652C46",border:"2px solid #652C46",borderRadius:20,padding:"6px 14px",fontWeight:700,fontSize:14,cursor:"pointer"}}>Log out</button>
        </>:<a href="/my-designs" className="novea-login" style={{textDecoration:"none",borderRadius:20,padding:"8px 18px"}}>Log in</a>}
      </nav>
    </div>
    <nav aria-label="Shop categories" style={{maxWidth:1240,margin:"0 auto",
      padding:"0 16px 10px",display:"flex",gap:"2px 20px",fontWeight:600,overflowX:"auto",
      whiteSpace:"nowrap",fontSize:14}} className="novea-cat-nav">
      {CATEGORIES.map(c=><a key={c.href} href={c.href}
        style={{color:"#3B2A31",textDecoration:"none",padding:"6px 0"}}>{c.label}</a>)}
    </nav>
    <style>{`.novea-site-header a,.novea-site-header nav a[aria-current]{text-decoration:none!important;
      background:transparent!important;box-shadow:none!important;border:0!important}
      .novea-site-header nav[aria-label="Shop categories"] a:hover{color:#652C46!important}
      .novea-cat-nav{scrollbar-width:none}.novea-cat-nav::-webkit-scrollbar{display:none}
      @media (min-width:900px){.novea-cat-nav{flex-wrap:wrap;overflow:visible}}
      .novea-site-header nav[aria-label="Account"] a:hover{text-decoration:underline!important}
      .novea-site-header nav[aria-label="Account"] a.novea-login{background:#652C46!important;color:#fff!important;display:inline-block}
      /* Owner 12/28 "This is mobile": logo and account on one line, search below, less height. */
      @media (max-width:700px){
        .novea-site-header .sh-top{display:grid!important;grid-template-columns:auto 1fr;gap:8px 10px!important;padding:8px 12px!important}
        .novea-site-header .sh-logo{grid-row:1}
        .novea-site-header .sh-logo span:first-child{font-size:19px!important}
        .novea-site-header .sh-acct{grid-row:1;justify-self:end;gap:10px!important;font-size:13px!important}
        .novea-site-header .sh-acct button,.novea-site-header .sh-acct a.novea-login{padding:4px 10px!important;font-size:12px!important}
        .novea-site-header .sh-studio{display:none}
        .novea-site-header .sh-search{grid-column:1/-1;grid-row:2}
        .novea-site-header .sh-search input,.novea-site-header .sh-search button{height:40px!important}
        .novea-site-header>div:first-child{font-size:11px!important;padding:5px 8px!important}
        .novea-cat-nav{padding-bottom:6px!important}
      }`}</style>
  </header>;
}
