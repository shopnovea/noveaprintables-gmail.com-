"use client";
/** Owner 12/29: coloring progress is kept in this browser per page, so going to
 * a gift and back (or closing the tab) doesn't lose it. IndexedDB, because a
 * colored page is often too big for localStorage. Best effort: never throws. */
type Progress = { layer: string; white: boolean; at: number };
const DB = "novea-coloring", STORE = "progress";
function open(): Promise<IDBDatabase | null> {
  return new Promise(ok => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
      r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
    } catch { ok(null); }
  });
}
export async function saveColoring(id: string, layer: string, white: boolean): Promise<boolean> {
  const db = await open(); if (!db) return false;
  return new Promise(ok => {
    try {
      const t = db.transaction(STORE, "readwrite"); t.objectStore(STORE).put({ layer, white, at: Date.now() } satisfies Progress, id);
      t.oncomplete = () => ok(true); t.onerror = () => ok(false);
    } catch { ok(false); }
  });
}
export async function loadColoring(id: string): Promise<Progress | null> {
  const db = await open(); if (!db) return null;
  return new Promise(ok => {
    try {
      const r = db.transaction(STORE).objectStore(STORE).get(id);
      r.onsuccess = () => ok(r.result && typeof r.result.layer === "string" ? r.result as Progress : null); r.onerror = () => ok(null);
    } catch { ok(null); }
  });
}
export async function clearColoring(id: string) {
  const db = await open(); if (!db) return;
  try { db.transaction(STORE, "readwrite").objectStore(STORE).delete(id); } catch { /* ignore */ }
}
