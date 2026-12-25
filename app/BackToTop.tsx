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
  if(pathname==="/creative-studio/products") return null;

  return (
    <>
      <style>{`
        .novea-back-to-top {
          display: inline-flex;
          position: fixed;
          right: clamp(14px, 3vw, 28px);
          bottom: calc(22px + env(safe-area-inset-bottom, 0px));
          z-index: 1200;
          min-height: 46px;
          padding: 10px 17px;
          border: 1px solid #652c46;
          border-radius: 24px;
          background: #652c46;
          color: #fff;
          font-size: 14px;
          font-weight: 750;
          box-shadow: 0 5px 18px rgba(46,24,36,.25);
          cursor: pointer;
          align-items: center;
          justify-content: center;
        }
        .novea-back-to-top:hover { background: #854260; }
        @media (max-width: 580px) {
          .novea-back-to-top { bottom: calc(14px + env(safe-area-inset-bottom, 0px)); right: 12px; min-height: 44px; padding: 9px 14px; font-size: 13px; }
        }
        .novea-back-to-top:focus-visible { outline: 3px solid #b68ba7; outline-offset: 3px; }
      `}</style>
      {visible && (
        <button type="button" className="novea-back-to-top" aria-label="Back to top" title="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "instant" })}>
          Back to Top
        </button>
      )}
    </>
  );
}
