"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Native, keyboard-friendly Product Details that dismisses on outside click. */
export default function AutoCloseProductDetails({
  children,className,
}:{
  children:ReactNode;className?:string;
}) {
  const ref=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    function outside(event:PointerEvent){
      const details=ref.current;
      if(details?.open&&event.target instanceof Node&&!details.contains(event.target))
        details.open=false;
    }
    function escape(event:KeyboardEvent){
      if(event.key==="Escape"&&ref.current?.open){
        ref.current.open=false;
        ref.current.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown",outside);
    document.addEventListener("keydown",escape);
    return ()=>{
      document.removeEventListener("pointerdown",outside);
      document.removeEventListener("keydown",escape);
    };
  },[]);
  return <details ref={ref} className={className}>{children}</details>;
}
