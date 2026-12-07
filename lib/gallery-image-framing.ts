/** Display-only clean white framing for newer NOVÉA coloring images.
 * Original four gallery designs and their source files stay untouched.
 * Newer images that were clipped at their original edge get a short
 * white feather to avoid half-drawn rectangular edge lines.
 */
export const newerGalleryDesignIds = new Set([
  "cheerful-snowman-new","christmas-bells-and-blooms",
  "christmas-fireside-cat","christmas-snowy-cabin",
  "christmas-tree-companions","cozy-cup-of-cocoa",
  "daisy-meadow","holiday-ornaments",
  "lighthouse-by-the-sea","midnight-celebration",
  "owl-in-the-pines","seaside-escape"
]);
export const softEdgeDesignIds = new Set([
  "christmas-bells-and-blooms","christmas-fireside-cat",
  "christmas-snowy-cabin","christmas-tree-companions"
]);
/** The online editor gets the SAME clean margins as its gallery thumbnail. */
export function frameGalleryDesign(
  original:HTMLImageElement,id:string
):string|null {
  if(!newerGalleryDesignIds.has(id))return null;
  const width=original.naturalWidth,height=original.naturalHeight;
  if(!width||!height||width>3000||height>3000)return null;
  const pad=Math.max(16,Math.round(Math.max(width,height)*0.055));
  const canvas=document.createElement("canvas");
  canvas.width=width+2*pad;
  canvas.height=height+2*pad;
  const ctx=canvas.getContext("2d");
  if(!ctx)return null;
  ctx.fillStyle="#ffffff";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(original,pad,pad,width,height);
  if(softEdgeDesignIds.has(id)){
    const feather=Math.max(8,Math.round(Math.min(width,height)*0.038));
    const strips:[
      number,number,number,number,number,number,number,number
    ]=[pad,pad,feather,height,pad+width-feather,pad,feather,height];
    const g1=ctx.createLinearGradient(pad,0,pad+feather,0);
    g1.addColorStop(0,"white");g1.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=g1;ctx.fillRect(strips[0],strips[1],strips[2],strips[3]);
    const g2=ctx.createLinearGradient(pad+width-feather,0,pad+width,0);
    g2.addColorStop(0,"rgba(255,255,255,0)");g2.addColorStop(1,"white");
    ctx.fillStyle=g2;ctx.fillRect(strips[4],strips[5],strips[6],strips[7]);
    const g3=ctx.createLinearGradient(0,pad,0,pad+feather);
    g3.addColorStop(0,"white");g3.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=g3;ctx.fillRect(pad,pad,width,feather);
    const g4=ctx.createLinearGradient(0,pad+height-feather,0,pad+height);
    g4.addColorStop(0,"rgba(255,255,255,0)");g4.addColorStop(1,"white");
    ctx.fillStyle=g4;ctx.fillRect(pad,pad+height-feather,width,feather);
  }
  try{return canvas.toDataURL("image/png");}catch{return null;}
}
