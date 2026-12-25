"use client";
import { useEffect, useState } from "react";

export type Slide = { src: string; title: string; note: string; href: string };

/** Home-page style slideshow for the Free Printables top row (owner 12/24: "i like the home page"). */
export default function FreeShowcase({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);
  const n = slides.length;
  useEffect(() => { setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    if (paused || still || n < 2) return;
    const t = window.setInterval(() => setI(s => (s + 1) % n), 3500);
    return () => window.clearInterval(t);
  }, [paused, still, n]);
  if (!n) return null;
  const cur = slides[i % n];
  return <div className="fp-show" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
    <a href={cur.href} className="fp-show-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={cur.src} alt={cur.title + " preview"} />
      <span className="fp-show-cap"><b>{cur.title}</b><span>{cur.note}</span></span>
    </a>
    {n > 1 && <div className="fp-show-dots">
      <button type="button" aria-label="Previous" onClick={() => setI(s => (s - 1 + n) % n)}>‹</button>
      {slides.map((s, k) => <button key={s.src} type="button" aria-label={"Show " + s.title} aria-current={k === i % n}
        className={k === i % n ? "fp-dot fp-dot-on" : "fp-dot"} onClick={() => setI(k)} />)}
      <button type="button" aria-label="Next" onClick={() => setI(s => (s + 1) % n)}>›</button>
    </div>}
  </div>;
}
