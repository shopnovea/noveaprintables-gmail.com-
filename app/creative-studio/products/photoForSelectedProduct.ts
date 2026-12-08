import { productPhotoGalleries } from "./productPhotoGalleries";
import { selectedColor } from "./productSelectionColor";
import { supplierPhotoForOption, type SupplierPhotoResult } from "./supplierPhoto";

/** Use only verified exact-variant Printify photos where available.
 * Marketing gallery order cannot be used to infer sizes, shapes or colors.
 * Otherwise display an honestly labeled supplier example, never a drawing.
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
 // Gallery position is unrelated to SKU identity. Never show a different
 // product or finish as if it matched the customer's current selection.
 return {url:gallery[0],index:0,kind:"general"};
}
