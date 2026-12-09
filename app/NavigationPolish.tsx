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
    for(const a of links){
      let href="";
      try{href=new URL(a.href,window.location.origin).pathname.replace(/\/+$/,"")||"/";}
      catch{continue;}
      if(href===current||href===section)a.setAttribute("aria-current","page");
      else if(a.getAttribute("aria-current")==="page")a.removeAttribute("aria-current");
    }
  },[pathname]);
  return null;
}
