/** NOVÉA coloring pages that can be colored online (owner, 12/21). Same
 * list as the coloring gallery; Christmas Cottage and Christmas Woodland Friends are print-only (open sketch lines). */
/** artist: credit name for pages made by accepted artists (owner 12/21:
 * "they should get credit for their artwork"). Shown as "Art by …" wherever
 * the page is shown. Leave it out for NOVÉA's own pages. */
export type ColoringDesign = { id: string; name: string; category: string; image: string; artist?: string };
export const COLORING_DESIGNS: ColoringDesign[] = [
  { id: "butterfly-garden", name: "Butterfly Garden", category: "Everyday", image: "/creative-studio/designs/v2/butterfly-garden.png" },
  { id: "christmas-bells-and-blooms", name: "Christmas Bells and Blooms", category: "Christmas", image: "/creative-studio/designs/v2/christmas-bells-and-blooms.png" },
  { id: "christmas-magic", name: "Christmas Magic", category: "Christmas", image: "/creative-studio/designs/v2/christmas-magic.png" },
  { id: "christmas-tree-companions", name: "Christmas Tree Companions", category: "Christmas", image: "/creative-studio/designs/v2/christmas-tree-companions.png" },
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
  // Valentine's pages (owner 12/22)
  { id: "valentine-puppies-heart-balloon", name: "Puppies with a Heart Balloon", category: "Valentine's", image: "/creative-studio/designs/v2/valentine-puppies-heart-balloon.png" },
  { id: "valentine-heart-mailbox-garden", name: "Heart Mailbox Garden", category: "Valentine's", image: "/creative-studio/designs/v2/valentine-heart-mailbox-garden.png" },
  { id: "valentine-bakery-window", name: "Valentine Bakery Window", category: "Valentine's", image: "/creative-studio/designs/v2/valentine-bakery-window.png" },
  { id: "floral-heart-wreath", name: "Floral Heart Wreath", category: "Valentine's", image: "/creative-studio/designs/v2/floral-heart-wreath.png" },
  { id: "cuddling-cats-valentine-window", name: "Cuddling Cats by the Window", category: "Valentine's", image: "/creative-studio/designs/v2/cuddling-cats-valentine-window.png" },
  { id: "romantic-rose-tea-set", name: "Romantic Rose Tea Set", category: "Valentine's", image: "/creative-studio/designs/v2/romantic-rose-tea-set.png" },
  { id: "cats-under-the-heart-arch", name: "Cats Under the Heart Arch", category: "Valentine's", image: "/creative-studio/designs/v2/cats-under-the-heart-arch.png" },
  { id: "heartfelt-teapot-and-roses", name: "Heartfelt Teapot and Roses", category: "Valentine's", image: "/creative-studio/designs/v2/heartfelt-teapot-and-roses.png" },
  { id: "teddy-bear-heart-garden", name: "Teddy Bear Heart Garden", category: "Valentine's", image: "/creative-studio/designs/v2/teddy-bear-heart-garden.png" },
  { id: "valentine-bunny-bouquet", name: "Bunny Bouquet", category: "Valentine's", image: "/creative-studio/designs/v2/valentine-bunny-bouquet.png" },
  { id: "teddy-bear-with-chocolates", name: "Teddy Bear with Chocolates", category: "Valentine's", image: "/creative-studio/designs/v2/teddy-bear-with-chocolates.png" },
  { id: "valentine-dinner-for-two", name: "Valentine Dinner for Two", category: "Valentine's", image: "/creative-studio/designs/v2/valentine-dinner-for-two.png" },
  { id: "heart-lock-and-roses", name: "Heart Lock and Roses", category: "Valentine's", image: "/creative-studio/designs/v2/heart-lock-and-roses.png" },
  { id: "lovebirds-rose-heart-wreath", name: "Lovebirds in a Rose Wreath", category: "Valentine's", image: "/creative-studio/designs/v2/lovebirds-rose-heart-wreath.png" },
  { id: "valentine-picnic-of-hearts", name: "Picnic of Hearts", category: "Valentine's", image: "/creative-studio/designs/v2/valentine-picnic-of-hearts.png" },
  { id: "puppy-love-heart-balloons", name: "Puppy Love Balloons", category: "Valentine's", image: "/creative-studio/designs/v2/puppy-love-heart-balloons.png" },
];
export function coloringDesign(id: string) { return COLORING_DESIGNS.find(d => d.id === id); }
export function artCredit(id: string) { const a = coloringDesign(id)?.artist; return a ? "Art by " + a : undefined; }
