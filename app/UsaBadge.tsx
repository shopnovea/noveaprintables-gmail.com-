"use client";
import { useEffect, useState } from "react";

/** Owner 12/31: "Printed in the USA" with a small drawn flag (the emoji shows as "US" on Windows).
 *  Shown only on products the site checked are printed by a U.S. print shop. */
let ids: Set<number> | null = null;
let wait: Promise<Set<number>> | null = null;
function load() {
  wait ??= fetch("/api/printed-in-usa").then(r => r.ok ? r.json() : { ids: [] })
    .then((j: { ids?: number[] }) => (ids = new Set(Array.isArray(j.ids) ? j.ids : []))).catch(() => (ids = new Set()));
  return wait;
}
export function UsaFlag({ size = 16 }: { size?: number }) {
  const h = Math.round(size * 10 / 19);
  return <svg width={size} height={h} viewBox="0 0 19 10" aria-hidden="true" style={{ flex: "none", borderRadius: 1, boxShadow: "0 0 0 .5px #0003" }}>
    {Array.from({ length: 13 }, (_, k) => <rect key={k} y={k * 10 / 13} width="19" height={10 / 13} fill={k % 2 ? "#fff" : "#B22234"} />)}
    <rect width="7.6" height={70 / 13} fill="#3C3B6E" />
    {Array.from({ length: 12 }, (_, k) => <circle key={k} cx={0.8 + (k % 4) * 2} cy={0.9 + Math.floor(k / 4) * 1.75} r=".35" fill="#fff" />)}
  </svg>;
}
export default function UsaBadge({ blueprintId, style }: { blueprintId?: number | null; style?: React.CSSProperties }) {
  const [set, setSet] = useState<Set<number> | null>(ids);
  useEffect(() => { if (!ids) void load().then(setSet); }, []);
  if (!blueprintId || !set?.has(blueprintId)) return null;
  return <p style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "#652C46", margin: "4px 0 0", ...style }}>
    <UsaFlag />Printed in the USA</p>;
}
