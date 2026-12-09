"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function BackToTop() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => setVisible(window.scrollY > 400);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  // Product shopping pages provide a larger accessible Back to Top control.
  if(pathname?.startsWith("/creative-studio/products")) return null;

  return (
    <>
      <style>{`
        .novea-back-to-top {
          display: none;
          position: fixed;
          right: 16px;
          bottom: calc(100px + env(safe-area-inset-bottom, 0px));
          z-index: 40;
          width: 48px;
          height: 48px;
          border: 1px solid #fff;
          border-radius: 50%;
          background: #67485c;
          color: #fff;
          box-shadow: 0 3px 12px rgba(0,0,0,.2);
          cursor: pointer;
          align-items: center;
          justify-content: center;
        }
        @media (max-width: 767px) {
          .novea-back-to-top { display: flex; }
        }
        .novea-back-to-top:focus-visible { outline: 3px solid #b68ba7; outline-offset: 3px; }
      `}</style>
      {visible && (
        <button type="button" className="novea-back-to-top" aria-label="Back to top" title="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "instant" })}>
          <span style={{fontSize:13,fontWeight:750}}>Top</span>
        </button>
      )}
    </>
  );
}
