import "server-only";
import sharp from "sharp";
/** Real photos first: flat drawings have most neighbouring product
 * pixels exactly equal (drawings ≈0.8–0.95, camera photos ≤0.5). Checked on
 * small thumbnails; anything that can't be checked is kept. */
export const photoStats={checked:0,failed:0,drawings:0};
async function isDrawing(url:string):Promise<boolean>{
  photoStats.checked++;
  try{
    const r=await fetch(url,{signal:AbortSignal.timeout(10000),cache:"force-cache"});
    if(!r.ok){photoStats.failed++;return false;}
    const {data}=await sharp(Buffer.from(await r.arrayBuffer())).resize(128,128,{fit:"fill",kernel:"nearest"})
      .removeAlpha().raw().toBuffer({resolveWithObject:true});
    const bg=[data[0],data[1],data[2]];
    const isBg=(i:number)=>Math.abs(data[i]-bg[0])+Math.abs(data[i+1]-bg[1])+Math.abs(data[i+2]-bg[2])<12||
      (data[i]>246&&data[i+1]>246&&data[i+2]>246);
    let flat=0,n=0;
    for(let i=3;i<data.length;i+=3){
      if(isBg(i)||isBg(i-3))continue;
      n++;
      if(data[i]===data[i-3]&&data[i+1]===data[i-2]&&data[i+2]===data[i-1])flat++;
    }
    // Mostly-blank line drawings (thin outlines on white) count as drawings.
    const drawing=n<=500||flat/n>0.65;
    if(drawing)photoStats.drawings++;
    return drawing;
  }catch{photoStats.failed++;return false;}
}
export async function realPhotosOnly(urls:string[]):Promise<string[]>{
  const out:boolean[]=new Array(urls.length).fill(false);
  let next=0;
  await Promise.all(Array.from({length:4},async()=>{
    while(next<urls.length){const i=next++;out[i]=await isDrawing(urls[i]);}
  }));
  // Real photos first; drawings are kept but only after them.
  return [...urls.filter((_,i)=>!out[i]),...urls.filter((_,i)=>out[i])];
}
