/** NOVÉA coloring pages that can be colored online (owner, 12/21). Same
 * list as the coloring gallery; Christmas Cottage is print-only. */
export const COLORING_DESIGNS = [
  { id: "butterfly-garden", name: "Butterfly Garden", category: "Everyday", image: "/creative-studio/designs/v2/butterfly-garden.png" },
  { id: "christmas-bells-and-blooms", name: "Christmas Bells and Blooms", category: "Christmas", image: "/creative-studio/designs/v2/christmas-bells-and-blooms.png" },
  { id: "christmas-magic", name: "Christmas Magic", category: "Christmas", image: "/creative-studio/designs/v2/christmas-magic.png" },
  { id: "christmas-tree-companions", name: "Christmas Tree Companions", category: "Christmas", image: "/creative-studio/designs/v2/christmas-tree-companions.png" },
  { id: "christmas-woodland-friends-2026", name: "Christmas Woodland Friends", category: "Christmas", image: "/creative-studio/designs/v2/christmas-woodland-friends-2026.png" },
  { id: "cozy-cat-reading-nook", name: "Cozy Cat Reading Nook", category: "Cozy Moments", image: "/creative-studio/designs/v2/cozy-cat-reading-nook.png" },
  { id: "cozy-winter-cottage", name: "Cozy Winter Cottage", category: "Winter", image: "/creative-studio/designs/v2/cozy-winter-cottage.png" },
  { id: "midnight-village-fireworks", name: "Midnight Village Fireworks", category: "New Year's", image: "/creative-studio/designs/v2/midnight-village-fireworks.png" },
  { id: "new-years-celebration-2026", name: "New Year's Celebration", category: "New Year's", image: "/creative-studio/designs/v2/new-years-celebration-2026.png" },
  { id: "new-years-eve-fireworks-2026", name: "New Year's Eve Fireworks", category: "New Year's", image: "/creative-studio/designs/v2/new-years-eve-fireworks-2026.png" },
  { id: "snowy-holiday-bakery", name: "Snowy Holiday Bakery", category: "Winter", image: "/creative-studio/designs/v2/snowy-holiday-bakery.png" },
  { id: "winter-woodland-fox", name: "Winter Woodland Fox", category: "Woodland", image: "/creative-studio/designs/v2/winter-woodland-fox.png" },
  { id: "woodland-fox", name: "Woodland Fox", category: "Animals", image: "/creative-studio/designs/v2/woodland-fox.png" },
  { id: "snowy-log-cabin", name: "Snowy Log Cabin", category: "Winter", image: "/creative-studio/designs/v2/snowy-log-cabin.png" },
  { id: "cozy-fireplace-sleeping-cat", name: "Cozy Fireplace & Sleeping Cat", category: "Cozy Moments", image: "/creative-studio/designs/v2/cozy-fireplace-sleeping-cat.png" },
  { id: "cozy-deer-family", name: "Cozy Deer Family", category: "Woodland", image: "/creative-studio/designs/v2/cozy-deer-family.png" },
  { id: "cozy-winter-bunny", name: "Cozy Winter Bunny", category: "Winter", image: "/creative-studio/designs/v2/cozy-winter-bunny.png" },
];
export function coloringDesign(id: string) { return COLORING_DESIGNS.find(d => d.id === id); }
