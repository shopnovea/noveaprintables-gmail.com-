/** One friendly name per shop category, used on the homepage, shop and
 * Creative Studio (internal values like "Tech" stay the same in links). */
export const CATEGORY_NAMES:Record<string,string>={
  Accessories:"Accessories",Art:"Wall Art",Bags:"Bags & Totes",Candles:"Candles",
  Clothing:"Clothing",Games:"Games & Puzzles",Hats:"Hats & Caps",Home:"Home & Decor",Jewelry:"Jewelry",Kids:"Kids & Baby",
  Ornaments:"Ornaments",Pets:"Pets",Stationery:"Journals & Paper",Tech:"Phone & Tech",
};
export const categoryName=(c:string)=>CATEGORY_NAMES[c]??c;
