import { productPhotoGalleries } from "./productPhotoGalleries";
import { selectedColor } from "./productSelectionColor";
import { supplierPhotoForOption, type SupplierPhotoResult } from "./supplierPhoto";

/** Select a changing real supplier gallery photo for configurable styles.
 * Note: Printify's marketing images are NOT tagged with SKU/size/color, so
 * these images are clearly marked "general supplier example". Exact shape
 * photos from the verified mapping always take priority.
 */
export function photoForSelectedProduct(
 name:string,
 option:string,
 images:readonly string[],
 options:readonly string[] = [],
 genericPhoto?:string,
):SupplierPhotoResult {
 const exact=supplierPhotoForOption(name,option,images,genericPhoto);
 if(exact.kind==="exact"||exact.kind==="cropped"||exact.kind==="assortment")return exact;
 const gallery=images.length?images:(productPhotoGalleries[name]||[]);
 if(!gallery.length)return exact;
 const isShirt=/Crew Neck|V-Neck/.test(name);
 const isApparel=/Tote/.test(name);
 const isPuzzle=/Puzzle/.test(name);
 // Only these blank garment colors could be visually verified in official
 // Printify photographs of the same Gildan 5000 style. The source gallery
 // mostly shows white examples, so we must not pretend every colored SKU
 // has a matching photo or recolor the photographed garment.
 if(isShirt){
  const color=selectedColor(name,option);
  const confirmedColorPhotos:Record<string,Record<string,string>>={
    "Classic Crew Neck":{
      "White":"https://images.printify.com/api/catalog/66d81786ae1f0775ec0aef82?s=520",
      "Sport Grey":"https://images.printify.com/api/catalog/6ab609eca5e8f791a30f2140?s=520",
    },
  };
  const confirmed=color?confirmedColorPhotos[name]?.[color]:undefined;
  if(confirmed)return {url:confirmed,index:0,kind:"exact"};
  return {url:gallery[0],index:0,kind:"general"};
 }
 let index=0;
 if(isApparel){
  const colors=Array.from(new Set(options.map(o=>selectedColor(name,o)).filter((v):v is string=>!!v)));
  const color=selectedColor(name,option);
  // For the editor's direct SKU links this still cycles consistently.
  index=color?Math.max(0,colors.indexOf(color)):0;
  if(color && !colors.length)index=Array.from(color).reduce((n,c)=>n+c.charCodeAt(0),0);
 }else if(isPuzzle){
  const count=Number(option.match(/^\d+/)?.[0]||110);
  const sizes=[110,252,520,1014];
  index=Math.max(0,sizes.indexOf(count))*2+(/Vertical/.test(option)?1:0);
 }
 const chosen=index%gallery.length;
 return {url:gallery[chosen],index:chosen,kind:"general"};
}
