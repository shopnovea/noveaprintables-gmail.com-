import "server-only";
import { deflateSync } from "node:zlib";

// Fixed, highly visible, deliberately unusable internal artwork. It is only
// attached to unpublished Printify templates and MUST be replaced with the
// customer's hash-verified artwork before any manufacturing action.
export const TEMPLATE_IMAGE_NAME = "novea-internal-do-not-print-red-x-v1.png";
const SIDE = 1536;

const font: Record<string, string[]> = {
  "D":["11110","10001","10001","10001","10001","10001","11110"],
  "I":["11111","00100","00100","00100","00100","00100","11111"],
  "N":["10001","11001","10101","10011","10001","10001","10001"],
  "O":["01110","10001","10001","10001","10001","10001","01110"],
  "P":["11110","10001","10001","11110","10000","10000","10000"],
  "R":["11110","10001","10001","11110","10100","10010","10001"],
  "T":["11111","00100","00100","00100","00100","00100","00100"],
  " ":["00000","00000","00000","00000","00000","00000","00000"],
};

const crcTable = new Uint32Array(256);
for (let n=0;n<256;n++) {
  let value=n;
  for(let i=0;i<8;i++) value = (value&1) ? (0xedb88320^(value>>>1)) : (value>>>1);
  crcTable[n]=value>>>0;
}
function pngChunk(type:string,content:Buffer):Buffer {
  const data=Buffer.concat([Buffer.from(type,"ascii"),content]);
  let checksum=0xffffffff;
  for(const byte of data) checksum=crcTable[(checksum^byte)&255]^(checksum>>>8);
  const size=Buffer.alloc(4);size.writeUInt32BE(content.length,0);
  const crc=Buffer.alloc(4);crc.writeUInt32BE((checksum^0xffffffff)>>>0,0);
  return Buffer.concat([size,data,crc]);
}

export function internalTemplateImageBase64():string {
  // PNG: 8-bit RGB, zero-filtered scanlines.
  const stride=1+SIDE*3;
  const raw=Buffer.alloc(stride*SIDE);
  for(let y=0;y<SIDE;y++) {
    const row=y*stride;
    for(let x=0;x<SIDE;x++) {
      const n=row+1+x*3;
      const border=x<32 || x>=SIDE-32 || y<32 || y>=SIDE-32;
      const cross=Math.abs(x-y)<86 || Math.abs(x-(SIDE-1-y))<86;
      const color=border ? [33,28,38] : cross ? [185,40,48] : [250,242,224];
      raw[n]=color[0];raw[n+1]=color[1];raw[n+2]=color[2];
    }
  }
  const rect=(x:number,y:number,w:number,h:number,r:number,g:number,b:number)=>{
    for(let yy=Math.max(0,y);yy<Math.min(SIDE,y+h);yy++){
      const row=yy*stride+1;
      for(let xx=Math.max(0,x);xx<Math.min(SIDE,x+w);xx++){
        const n=row+xx*3;raw[n]=r;raw[n+1]=g;raw[n+2]=b;
      }
    }
  };
  // Contrasting panels ensure the placeholder cannot be mistaken for art.
  rect(135,445,1266,274,250,242,224);
  rect(135,817,1266,274,250,242,224);
  const draw=(line:string,cy:number,scale:number)=>{
    const width=line.length*6*scale;
    const startX=Math.round((SIDE-width)/2);
    for(let i=0;i<line.length;i++){
      const glyph=font[line[i]];
      if(!glyph) throw new Error("Unsupported template label");
      for(let yy=0;yy<glyph.length;yy++){
        for(let xx=0;xx<5;xx++){
          if(glyph[yy][xx]==="1"){
            rect(startX+(i*6+xx)*scale,cy+yy*scale,scale,scale,33,28,38);
          }
        }
      }
    }
  };
  draw("DO NOT",482,27);
  draw("PRINT",850,27);
  const header=Buffer.alloc(13);
  header.writeUInt32BE(SIDE,0);header.writeUInt32BE(SIDE,4);
  header[8]=8;header[9]=2;header[10]=0;header[11]=0;header[12]=0;
  const png=Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    pngChunk("IHDR",header),
    pngChunk("IDAT",deflateSync(raw,{level:9})),
    pngChunk("IEND",Buffer.alloc(0)),
  ]);
  if(png.length>4_000_000) throw new Error("Template placeholder is too large");
  return png.toString("base64");
}
