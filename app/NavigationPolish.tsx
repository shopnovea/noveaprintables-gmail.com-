"use client";

import {useEffect} from "react";
import {usePathname} from "next/navigation";

/** Keep existing navigation across all NOVÉA sections accessible and unified.
 * Current page is identified with an underline rather than a colored tab.
 * Only navigational anchors are affected; artwork/editors are never altered.
 */
export default function NavigationPolish(){
  const pathname=usePathname();
  useEffect(()=>{
    const current=(pathname||"/").replace(/\/+$/,"")||"/";
    const section=current.startsWith("/creative-studio/products")?
      "/creative-studio/products":
      current.startsWith("/creative-studio/")?"/creative-studio":current;
    const links=document.querySelectorAll<HTMLAnchorElement>(
      "header nav a[href], nav[aria-label='Main navigation'] a[href], nav[aria-label='Primary navigation'] a[href], .header nav a[href], .shop-header nav a[href]"
    );
    const updateCurrent=()=>{
      for(const a of links){
        let url:URL;
        try{url=new URL(a.href,window.location.origin);}
        catch{continue;}
        const href=url.pathname.replace(/\/+$/,"")||"/";
        // A same-page anchor is selected only when that hash is active.
        // Previously #about was always underlined on the homepage.
        const isCurrent=url.hash
          ?href===current&&url.hash===window.location.hash
          :href===current||href===section;
        if(isCurrent)a.setAttribute("aria-current","page");
        else if(a.getAttribute("aria-current")==="page")a.removeAttribute("aria-current");
      }
    };
    updateCurrent();
    window.addEventListener("hashchange",updateCurrent);
    return()=>window.removeEventListener("hashchange",updateCurrent);
  },[pathname]);
  return null;
}
