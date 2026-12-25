/** What a visitor can ask for (owner, 12/21: let them choose, not all of it). */
export const WANT_OPTIONS = [
  { id: "coloring", label: "Coloring pages", detail: "as many as you like" },
  { id: "activities", label: "Activities & puzzles", detail: "120 sheets" },
  { id: "cursive", label: "Cursive worksheets", detail: "39 sheets" },
  { id: "calendars", label: "2027 calendars", detail: "5 calendars" },
] as const;
export type Want = typeof WANT_OPTIONS[number]["id"];
export function cleanWant(v: unknown): Want[] {
  const list = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
  const ok = WANT_OPTIONS.map(o => o.id as Want).filter(id => list.includes(id));
  return ok.length ? ok : ["coloring"];
}
