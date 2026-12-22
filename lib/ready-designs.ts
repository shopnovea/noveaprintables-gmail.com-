/** Ready-made, full-color designs (owner 12/21: artists can send color
 * designs; shoppers put them straight on a product, no coloring needed).
 * Files live in public/creative-studio/designs/ready/<id>.png.
 * artist = credit name ("Art by …"); 5% of each sale goes to them. */
export type ReadyDesign = { id: string; name: string; category: string; artist?: string };
export const READY_DESIGNS: ReadyDesign[] = [];
export const readyImage = (id: string) => `/creative-studio/designs/ready/${id}.png`;
export function readyDesign(id: string) { return READY_DESIGNS.find(d => d.id === id); }
