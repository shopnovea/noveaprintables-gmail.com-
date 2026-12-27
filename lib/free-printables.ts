/** Every NOVÉA printable, free by email since 12/21 (owner: "no printables
 * for sale", "no calendar or worksheet for sale make free").
 * kind "file" = original PDF in the private Supabase bucket "printable-files";
 * kind "cursive" = worksheet PDF drawn on request. Previews live in /public. */
import { COLORING_PRINTABLES } from "./coloring-printables";
import { paidCursiveSheets } from "./paid-cursive";

export type FreePrintable = { id: string; name: string; image: string; section: "coloring" | "activities" | "cursive" | "calendars";
  group: string; groupName: string; kind: "file" | "cursive" | "public"; file?: string; note?: string };

const ACTIVITY_GROUPS: Array<[string, string]> = [["brain_games", "Brain Games"], ["puzzles_and_mazes", "Puzzles & Mazes"],
  ["little_learners", "Little Learners"], ["word_fun", "Word Fun"], ["creative_activities", "Creative Activities"], ["seasonal_fun", "Seasonal Fun"]];

/** Handwritten cursive sheets made from a real journal's words (owner, 12/24). PDFs in /public/cursive-hand. */
const HAND_SHEETS: Array<[string, string]> = [["happy-birthday-kim", "Happy Birthday Kim"], ["august-is-ginas-month", "August is Gina's month"],
  ["this-is-my-day", "This is my day"], ["sunday-is-my-day", "Sunday is my day"],
  ["this-is-my-family", "This is my family"], ["i-wash-and-dry", "I wash and dry"], ["i-fold-them", "I fold them"],
  ["practice-words-1", "Practice words: day, out, dry"], ["practice-words-2", "Practice words: fold, wash, all"],
  ["practice-words-3", "Practice words: here, one, keep"],
  // Owner 12/26: "Valentine's day" taken out for now (choppy capital D); files kept.
  ["merry-christmas", "Merry Christmas"],
  ["i-made-toast", "I made toast"], ["i-played-games", "I played games"],
  ["i-fed-my-cat", "I fed my cat"], ["i-took-a-nap", "I took a nap"], ["let-the-cat-in", "Let the cat in"],
  ["i-played-with-my-cat", "I played with my cat"], ["practice-words-4", "Practice words: cat, nap, toast"],
  // Owner 12/26: happy sentences made only from words in Joy's journals.
  ["happy-sunday", "Happy Sunday"], ["i-played-games-with-my-family", "I played games with my family"],
  ["i-made-toast-for-my-sister", "I made toast for my sister"], ["i-called-my-sister", "I called my sister"],
  ["sunday-is-family-day", "Sunday is family day"], ["i-played-with-my-cat-all-day", "I played with my cat all day"]];

const MONTH_PREVIEW = (folder: string, suffix: string) => `/calendars/${folder}2027_01_January${suffix}_preview.jpg`;
const CALENDARS: Array<[string, string, string, string, string]> = [
  ["botanical", "Botanical 2027 Calendar", "calendars/NOVEA_2027_Botanical_Calendar.pdf", "", "_botanical"],
  ["color-your-own", "Color Your Own 2027 Calendar", "calendars/2027_Complete_Calendar.pdf", "color-your-own/", ""],
  ["family", "Family Organizer 2027 Calendar", "calendars/NOVEA_2027_Family_Organizer.pdf", "", "_family"],
  ["minimalist", "Minimalist 2027 Calendar", "calendars/NOVEA_2027_Minimalist_Monthly.pdf", "minimalist/", ""],
  ["business", "Small Business 2027 Calendar", "calendars/NOVEA_2027_Small_Business_Calendar.pdf", "", "_business"],
];
/** One line that tells the look-alike calendars apart (owner 12/25). */
const CALENDAR_NOTES: Record<string, string> = { botanical: "Leaf accents", "color-your-own": "A picture to color each month",
  family: "Room for family plans", minimalist: "Simple and clean", business: "Goals and promotions" };

export const FREE_PRINTABLES: FreePrintable[] = [
  ...COLORING_PRINTABLES.map(p => ({ id: p.id, name: p.name.replace(/ Coloring (Page|Scene)$/i, ""), image: p.image, section: "coloring" as const,
    group: p.collection, groupName: p.collectionName, kind: "file" as const, file: p.file })),
  ...ACTIVITY_GROUPS.flatMap(([key, label]) => Array.from({ length: 20 }, (_, i) => {
    const id = `activity_${key}_${String(i + 1).padStart(2, "0")}`;
    return { id, name: `${label} ${i + 1}`, image: `/activities/${id}_preview.jpg`, section: "activities" as const,
      group: "activity_" + key, groupName: label, kind: "file" as const, file: `activities/${id}.pdf` };
  })),
  ...paidCursiveSheets.map(s => ({ id: s.id, name: s.name.replace(/^Cursive:\s*/, ""), image: `/api/paid-cursive-preview?id=${s.id}`,
    section: "cursive" as const, group: "activity_cursive_writing", groupName: "More Cursive Writing", kind: "cursive" as const })),
  ...HAND_SHEETS.map(([id, name]) => ({ id: "hand-" + id, name, image: `/cursive-hand/hand_${id}_preview.jpg?v=20261227`,
    section: "cursive" as const, group: "cursive_handwritten", groupName: "Joy's Cursive", kind: "public" as const,
    file: `cursive-hand/hand_${id}.pdf` })),
  ...CALENDARS.map(([id, name, file, folder, suffix]) => ({ id: "calendar-" + id, name, image: MONTH_PREVIEW(folder, suffix), note: CALENDAR_NOTES[id],
    section: "calendars" as const, group: "calendars", groupName: "2027 Calendars", kind: "file" as const, file })),
];
export const SECTION_NAMES: Record<FreePrintable["section"], string> = {
  coloring: "Coloring pages", activities: "Activities", cursive: "Cursive writing worksheets", calendars: "2027 calendars" };
export function freePrintable(id: string) { return FREE_PRINTABLES.find(p => p.id === id); }
export function groupsOf(section: FreePrintable["section"]) {
  return [...new Map(FREE_PRINTABLES.filter(p => p.section === section).map(p => [p.group, p.groupName])).entries()].map(([id, name]) => ({ id, name }));
}

/** Clean preview made by the owner tool (/admin/clean-previews); pages fall
 * back to the marked preview when it doesn't exist yet. */
export function cleanPreviewUrl(id: string) {
  // Joy's Cursive previews are made clean already, and the saved copies were
  // older (owner 12/26: lines now go down the whole page).
  if (id.startsWith("hand-")) return "";
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
  return base ? `${base}/storage/v1/object/public/novea-option-photos/clean-previews/${encodeURIComponent(id)}.jpg` : "";
}
