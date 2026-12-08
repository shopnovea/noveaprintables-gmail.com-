/**
 * Real product imagery only. These URLs are already in NOVÉA's Printify
 * supplier catalog and have been visually checked against their shapes.
 * Never infer a photo from the Printify variant array position:
 * product images and SKU variant arrays have DIFFERENT orders.
 *
 * An "assortment" photo shows several real variants together and is used
 * only when the supplier has no isolated photograph of the selected shape.
 */
type PhotoMatch = { url: string; kind: "exact" | "assortment" };
export type SupplierPhotoResult = {
  url: string | null;
  index: number;
  kind: "exact" | "assortment" | "cropped" | "general" | "missing";
  crop?: {column:0|1|2; row:0|1};
};

const printify = "https://images.printify.com/";
const photoMap: Record<string, Record<string, {id: string; kind: "exact" | "assortment" | "cropped"; crop?:{column:0|1|2;row:0|1}}>> = {
  // Shape-specific photographs from Printify's supplier galleries:
  // 480 Cork Back Coaster (Printed Mint) and 1523 Ceramic Coaster (WOYC).
  // Catalog SKU ordering and image ordering are independent.
  "Cork Back Coaster": {
    "Square": {id:"66d5c1b8b827aa477403b425",kind:"exact"},
    "Round": {id:"61fcde4e51095f1234446eff",kind:"exact"},
  },
  "Ceramic Coaster": {
    "Round": {id:"67b341b83b4deee9ed080364",kind:"exact"},
    "Square": {id:"67b341b9b5d69468f90ab1c3",kind:"exact"},
  },
  "Ceramic Ornament, 4 Shapes": {
    "Circle": {id:"66dadb61a9991ba7c400ab41",kind:"exact"},
    "Star": {id:"65575ff0c7b047a5330ddc26",kind:"exact"},
    "Heart": {id:"6a62f6f01aca7870dc0b7931",kind:"exact"},
    "Snowflake": {id:"6a62f6f191599227920354f0",kind:"exact"},
  },
  "Ceramic Ornament, 1-Pack": {
    "Circle": {id:"66d6e0d0333cb662f000fa9c",kind:"exact"},
    "Oval": {id:"630f6f1fa64d41e1ca0d242e",kind:"exact"},
  },
  "Aluminum Ornaments, 1pc": {
    "Rectangle": {id:"66e02343830151c5d5019f75",kind:"exact"},
    "Square": {id:"66e02350b38ece1e960eada2",kind:"exact"},
  },
  "Wooden Ornaments": {
    "Heart": {id:"66d70a43650830a5b305c266",kind:"exact"},
    "Tree": {id:"67ee2d713577acad400e5f82",kind:"exact"},
    // Printify's real six-shape catalog photograph is a 3-column × 2-row
    // montage. Display only the customer's selected ONE wooden ornament.
    // Top row: tree, star, bell. Bottom: heart, stocking, oval.
    "Star": {id:"64c26de87b5f101ff502c593",kind:"cropped",crop:{column:1,row:0}},
    "Bell": {id:"64c26de87b5f101ff502c593",kind:"cropped",crop:{column:2,row:0}},
    "Christmas Stocking": {id:"64c26de87b5f101ff502c593",kind:"cropped",crop:{column:1,row:1}},
    "Oval": {id:"64c26de87b5f101ff502c593",kind:"cropped",crop:{column:2,row:1}},
  },
  "Acrylic Keychain": {
    "Circle": {id:"6ae0868d8e650da769077882",kind:"exact"},
    "Heart": {id:"6ae0868e84966619630a9f13",kind:"exact"},
    "Square": {id:"6ae0868ec9f01f1ea10e1912",kind:"exact"},
  },
};

/** Read shape from the actual catalog option label, not from numeric SKU IDs. */
function shapeKey(name:string,option:string):string {
  if(!photoMap[name])return "";
  return option.split(" / ")[0].trim();
}

/** Shared by the catalog cards and the Creative Studio editor selector. */
export function supplierPhotoForOption(
  name:string,
  option:string,
  images:readonly string[],
  genericPhoto?:string,
):SupplierPhotoResult {
  const entry=photoMap[name]?.[shapeKey(name,option)];
  if(entry){
    const url=printify+entry.id;
    const index=images.indexOf(url);
    // The editor stores one general reference image per SKU, while the
    // catalog stores the full supplier gallery. Both use the same verified URLs.
    // The verified exact shape image belongs to the supplier even if it
    // is not in the shortened gallery array or uses a different ?s= query.
    // Never fall back to a mismatched general photo in that case.
    return {url,index:Math.max(index,0),kind:entry.kind,crop:entry.crop};
  }
  const url=images[0]||genericPhoto||null;
  return {url,index:0,kind:url?"general":"missing"};
}
