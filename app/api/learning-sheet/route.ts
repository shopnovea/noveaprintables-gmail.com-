import {NextRequest,NextResponse} from "next/server";
import {christmasCursiveSheets} from "./christmas-cursive";
import {createTraditionalCursive,traditionalCursiveIds} from "./traditional-cursive";

export const runtime="nodejs";
const W=612,H=792;
type Cmd={svg:string;pdf:string};
const escapeXml=(v:string)=>v.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const pdfEscape=(v:string)=>v.replace(/[^\x20-\x7e]/g,"").replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)");

class Sheet{
  items:Cmd[]=[];
  path(d:string,gray=0,width=1.9,closed=true){
    const tokens=d.match(/[MLCQZ]|-?\d+(?:\.\d+)?/gi)||[];
    let idx=0,x=0,y=0,sx=0,sy=0;
    let pdf="";
    while(idx<tokens.length){
      const c=tokens[idx++].toUpperCase();
      const num=()=>Number(tokens[idx++]);
      if(c==="M"){x=num();y=num();sx=x;sy=y;pdf+=x+" "+y+" m\n";}
      else if(c==="L"){x=num();y=num();pdf+=x+" "+y+" l\n";}
      else if(c==="Q"){
        const cx=num(),cy=num(),nx=num(),ny=num();
        const ax=x+2*(cx-x)/3,ay=y+2*(cy-y)/3;
        const bx=nx+2*(cx-nx)/3,by=ny+2*(cy-ny)/3;
        pdf+=ax+" "+ay+" "+bx+" "+by+" "+nx+" "+ny+" c\n";x=nx;y=ny;
      }
      else if(c==="C"){const a=num(),b=num(),cc=num(),dd=num();x=num();y=num();pdf+=a+" "+b+" "+cc+" "+dd+" "+x+" "+y+" c\n";}
      else if(c==="Z"){pdf+="h\n";x=sx;y=sy;}
    }
    const op=closed?"B":"S";
    const shade=Math.max(0,Math.min(1,gray));
    this.items.push({svg:'<path d="'+escapeXml(d)+'" fill="'+(closed?"white":"none")+'" stroke="'+(gray?"#999":"#141414")+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>',
      pdf:"q\n"+shade+" G\n1 g\n"+width+" w\n"+pdf+op+"\nQ\n"});
  }
  line(x:number,y:number,x2:number,y2:number,gray=0,width=1.8){this.path("M "+x+" "+y+" L "+x2+" "+y2,gray,width,false);}
  rect(x:number,y:number,w:number,h:number,gray=0,width=1.8){
    this.path("M "+x+" "+y+" L "+(x+w)+" "+y+" L "+(x+w)+" "+(y+h)+" L "+x+" "+(y+h)+" Z",gray,width);
  }
  ellipse(x:number,y:number,rx:number,ry=rx,gray=0,width=1.8){
    const k=.552285;
    const d="M "+(x+rx)+" "+y+
      " C "+(x+rx)+" "+(y+ry*k)+" "+(x+rx*k)+" "+(y+ry)+" "+x+" "+(y+ry)+
      " C "+(x-rx*k)+" "+(y+ry)+" "+(x-rx)+" "+(y+ry*k)+" "+(x-rx)+" "+y+
      " C "+(x-rx)+" "+(y-ry*k)+" "+(x-rx*k)+" "+(y-ry)+" "+x+" "+(y-ry)+
      " C "+(x+rx*k)+" "+(y-ry)+" "+(x+rx)+" "+(y-ry*k)+" "+(x+rx)+" "+y+" Z";
    this.path(d,gray,width);
  }
  text(x:number,y:number,value:string,size=17,bold=false,gray=0){
    const font=bold?"F2":"F1";
    this.items.push({svg:'<text x="'+x+'" y="'+y+'" font-family="Arial,sans-serif" font-size="'+size+'" font-weight="'+(bold?"700":"400")+'" fill="'+(gray?"#999":"#333")+'">'+escapeXml(value)+'</text>',
      pdf:"q\n"+gray+" g\nBT /"+font+" "+size+" Tf 1 0 0 -1 "+x+" "+y+" Tm ("+pdfEscape(value)+") Tj ET\nQ\n"});
  }
  svg(){
    return '<svg xmlns="http://www.w3.org/2000/svg" width="612" height="792" viewBox="0 0 612 792"><rect width="612" height="792" fill="white"/>'+this.items.map(x=>x.svg).join("")+"</svg>";
  }
  pdf(){
    const stream="q\n1 0 0 -1 0 792 cm\n"+this.items.map(i=>i.pdf).join("")+"Q\n";
    const objs=[
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>",
      "<< /Length "+Buffer.byteLength(stream,"ascii")+" >>\nstream\n"+stream+"endstream",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"
    ];
    let result="%PDF-1.4\n",offsets=[0];
    for(let i=0;i<objs.length;i++){offsets.push(Buffer.byteLength(result,"ascii"));result+=(i+1)+" 0 obj\n"+objs[i]+"\nendobj\n";}
    const at=Buffer.byteLength(result,"ascii");
    result+="xref\n0 7\n0000000000 65535 f \n";
    for(let i=1;i<=objs.length;i++)result+=String(offsets[i]).padStart(10,"0")+" 00000 n \n";
    result+="trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n"+at+"\n%%EOF\n";
    return Buffer.from(result,"ascii");
  }
}
function star(p:Sheet,x:number,y:number,r:number,points=5){
  const coords:number[][]=[];
  for(let k=0;k<points*2;k++){const t=-Math.PI/2+k*Math.PI/points,rr=k%2?r*.48:r;coords.push([Math.round(x+rr*Math.cos(t)),Math.round(y+rr*Math.sin(t))]);}
  p.path("M "+coords.map(v=>v.join(" ")).join(" L ")+" Z");
}
function flake(p:Sheet,x:number,y:number,r:number){
  for(let k=0;k<3;k++){
    const angle=k*Math.PI/3,dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;
    p.line(x-dx,y-dy,x+dx,y+dy,0,1.4);
    for(let side of [-1,1])for(let near of [-1,1]){
      const xx=x+side*dx*.68,yy=y+side*dy*.68,theta=angle+(near===1?Math.PI/4:-Math.PI/4);
      p.line(xx,yy,xx-side*Math.cos(theta)*r*.26,yy-side*Math.sin(theta)*r*.26,0,1.3);
    }
  }
}
function present(p:Sheet,x:number,y:number,w:number,h:number,pattern=0){
  p.rect(x,y,w,h,0,2);p.rect(x+w*.37,y,w*.20,h,0,1.7);
  p.line(x,y+h*.14,x+w,y+h*.14);
  p.path("M "+(x+w*.47)+" "+y+" Q "+(x+w*.02)+" "+(y-50)+" "+(x+w*.19)+" "+(y-10)+" Q "+(x+w*.31)+" "+(y+1)+" "+(x+w*.47)+" "+y+" Z");
  p.path("M "+(x+w*.47)+" "+y+" Q "+(x+w*.87)+" "+(y-49)+" "+(x+w*.81)+" "+(y-10)+" Q "+(x+w*.65)+" "+(y+2)+" "+(x+w*.47)+" "+y+" Z");
  if(pattern===0){for(let k=0;k<6;k++)p.ellipse(x+18+(k%3)*w*.30,y+h*.42+Math.floor(k/3)*h*.31,5);}
  if(pattern===1){for(let k=1;k<5;k++)p.line(x+8+k*w*.16,y+h*.21,x+8+k*w*.16-20,y+h*.88,0,1.1);}
}
function evergreen(p:Sheet,x:number,y:number,s:number){
  p.rect(x-8*s,y+106*s,16*s,45*s);
  for(const [width,top] of [[46,0],[59,35],[74,73]]){
    const y0=y+top*s,xx=width*s;
    p.path("M "+x+" "+y0+" Q "+(x-xx*.37)+" "+(y0+36*s)+" "+(x-xx)+" "+(y0+54*s)+
      " Q "+(x-xx*.68)+" "+(y0+65*s)+" "+(x-xx*.47)+" "+(y0+59*s)+
      " Q "+x+" "+(y0+79*s)+" "+(x+xx*.46)+" "+(y0+59*s)+
      " Q "+(x+xx*.68)+" "+(y0+67*s)+" "+(x+xx)+" "+(y0+54*s)+
      " Q "+(x+xx*.37)+" "+(y0+36*s)+" "+x+" "+y0+" Z",0,2);
  }
}
function holly(p:Sheet,x:number,y:number,s=1){
  p.path("M "+x+" "+y+" Q "+(x-42*s)+" "+(y-62*s)+" "+(x-84*s)+" "+(y-35*s)+
    " Q "+(x-64*s)+" "+(y-23*s)+" "+(x-80*s)+" "+(y-9*s)+
    " Q "+(x-47*s)+" "+(y-8*s)+" "+x+" "+y+" Z");
  p.path("M "+x+" "+y+" Q "+(x+37*s)+" "+(y-59*s)+" "+(x+85*s)+" "+(y-32*s)+
    " Q "+(x+65*s)+" "+(y-19*s)+" "+(x+80*s)+" "+(y-3*s)+
    " Q "+(x+49*s)+" "+(y-8*s)+" "+x+" "+y+" Z");
  for(let dx of [-17,2,20])p.ellipse(x+dx*s,y+13*s,9*s);
}
function bow(p:Sheet,x:number,y:number,s=1){
  p.ellipse(x,y,12*s,10*s);
  p.path("M "+(x-10*s)+" "+y+" Q "+(x-82*s)+" "+(y-58*s)+" "+(x-84*s)+" "+(y-5*s)+
     " Q "+(x-65*s)+" "+(y+30*s)+" "+(x-10*s)+" "+y+" Z");
  p.path("M "+(x+10*s)+" "+y+" Q "+(x+80*s)+" "+(y-63*s)+" "+(x+88*s)+" "+(y-7*s)+
     " Q "+(x+67*s)+" "+(y+30*s)+" "+(x+10*s)+" "+y+" Z");
  p.path("M "+(x-7*s)+" "+(y+8*s)+" Q "+(x-38*s)+" "+(y+69*s)+" "+(x-4*s)+" "+(y+65*s)+
     " L "+(x+12*s)+" "+(y+23*s)+" Z");
  p.path("M "+(x+9*s)+" "+(y+8*s)+" Q "+(x+54*s)+" "+(y+70*s)+" "+(x+27*s)+" "+(y+79*s)+
     " L "+(x-4*s)+" "+(y+27*s)+" Z");
}
function background(p:Sheet){
  p.rect(27,27,558,738,0,2.1);
  p.text(40,747,"NOVEA ODELIS  |  FREE CHRISTMAS PRINTABLE",9,false,.45);
}
function ornament(p:Sheet,x:number,y:number,r:number,k:number){
  p.rect(x-9,y-r-17,18,18);p.ellipse(x,y,r);
  p.ellipse(x,y-r-20,8,5,0,1.5);
  if(k===0){for(let j=-2;j<=2;j++)p.path("M "+(x-r*.7)+" "+(y+j*13)+" Q "+x+" "+(y+j*13-16)+" "+(x+r*.7)+" "+(y+j*13),0,1.3,false);}
  if(k===1){for(let xx of [-16,16])for(let yy of [-18,18])star(p,x+xx,y+yy,8);}
  if(k===2){flake(p,x,y,20);for(let xx of [-25,25])p.ellipse(x+xx,y+28,4);}
}
function treeScene(){
 const p=new Sheet();background(p);
 for(const [x,y,r] of [[79,114,14],[516,141,17],[100,272,14],[523,310,13],[93,505,15],[514,521,16]])flake(p,x,y,r);
 evergreen(p,306,106,2.15);
 star(p,306,115,30);
 for(const [x,y,r,k] of [[300,271,22,0],[225,394,23,2],[379,398,23,1],[283,488,27,1],[367,555,20,0],[199,565,20,2]])ornament(p,x,y,r,k);
 for(let j=0;j<5;j++){const x=260+j*19,y=350+Math.sin(j*.8)*12;p.ellipse(x,y,7,7);}
 bow(p,301,462,.44);
 present(p,71,633,136,93,0);present(p,233,627,142,110,1);present(p,403,653,127,76,0);
 holly(p,109,603,.38);holly(p,489,624,.38);
 return p;
}
function snowmanScene(){
 const p=new Sheet();background(p);
 evergreen(p,118,225,.88);evergreen(p,497,244,.82);
 for(const [x,y,r] of [[96,107,15],[522,106,18],[91,414,15],[518,443,16],[440,152,12],[191,171,10],[340,75,9]])flake(p,x,y,r);
 p.ellipse(306,567,162,140);
 p.ellipse(306,370,123,117);
 p.ellipse(304,198,101,95);
 p.path("M 211 152 Q 210 110 228 103 L 373 103 Q 396 122 398 153 Z");
 p.path("M 225 104 Q 245 61 283 66 Q 322 66 353 104 Z");
 p.ellipse(290,69,22);
 for(const x of [271,336])p.ellipse(x,190,7);
 p.path("M 302 205 Q 316 214 300 230 Q 284 236 276 223",0,2,false);
 p.path("M 303 202 L 337 215 L 307 221 Z");
 p.path("M 200 291 Q 300 263 405 292 L 407 330 Q 300 309 205 329 Z");
 p.path("M 213 316 Q 197 362 224 427 L 265 402 Q 239 359 249 321 Z");
 for(let y of [352,370,390])p.line(219,y,255,y-9,0,1.4);
 for(let y of [372,443,512])p.ellipse(308,y,11);
 p.path("M 196 329 Q 146 304 117 340 L 111 362 L 156 352 L 181 369 Z");
 p.path("M 412 332 Q 463 310 495 349 L 490 375 L 446 354 L 430 374 Z");
 present(p,58,633,157,91,0);present(p,389,634,154,93,1);
 p.path("M 59 600 Q 126 569 197 594 Q 276 572 358 595 Q 460 570 555 606",0,1.5,false);
 return p;
}
function cottageScene(){
 const p=new Sheet();background(p);
 evergreen(p,91,330,.78);evergreen(p,522,352,.75);
 for(const [x,y,r] of [[80,106,13],[486,109,16],[515,268,14],[140,232,11],[306,102,14]])flake(p,x,y,r);
 p.rect(176,331,262,306);
 p.path("M 147 348 Q 166 300 207 270 L 290 194 Q 302 180 316 194 L 399 276 Q 442 313 463 351 L 437 367 Q 409 349 398 338 L 309 256 L 222 335 Q 201 349 177 365 Z");
 p.path("M 169 341 Q 186 369 202 351 Q 217 370 233 348 Q 249 367 267 350 Q 284 365 300 347 Q 323 368 340 349 Q 359 369 379 351 Q 397 369 417 352 Q 433 369 452 343",0,2.3,false);
 p.rect(355,190,45,86);p.path("M 349 188 Q 369 169 400 181 L 402 203 Q 380 191 361 202 Z");
 p.path("M 265 635 L 265 469 Q 266 424 309 424 Q 349 425 349 473 L 349 635 Z");
 p.path("M 279 635 L 279 478 Q 277 448 309 449 Q 333 449 334 476 L 334 635 Z");
 p.ellipse(324,544,6);
 for(let x of [209,377]){
   p.rect(x,418,48,68);
   p.path("M "+(x-6)+" 416 Q "+(x+6)+" 397 "+(x+17)+" 411 Q "+(x+30)+" 395 "+(x+54)+" 418 L "+(x+54)+" 429 L "+(x-6)+" 429 Z");
   p.line(x+24,421,x+24,486);p.line(x,450,x+48,450);
 }
 p.ellipse(309,341,43);p.line(268,341,350,341);p.line(309,299,309,383);
 for(let x of [224,388])for(let y of [537,592])p.ellipse(x,y,8);
 for(const [x,y] of [[111,568],[507,552]]){
   p.path("M "+x+" "+y+" Q "+(x-42)+" "+(y-15)+" "+(x-43)+" "+(y+29)+" Q "+(x-38)+" "+(y+57)+" "+(x-14)+" "+(y+47)+" L "+(x-14)+" "+(y+27)+" Q "+(x-28)+" "+(y+29)+" "+(x-28)+" "+(y+12)+" Q "+(x-25)+" "+(y-7)+" "+x+" "+y+" Z");
 }
 bow(p,305,670,.7);holly(p,124,690,.5);holly(p,501,696,.5);
 return p;
}
function sprigLeaf(p:Sheet,x:number,y:number,t:number,len:number,spread:number){
 const ux=Math.cos(t),uy=Math.sin(t),nx=-uy,ny=ux;
 const pt=(along:number,across:number)=>[
   Math.round(x+ux*along+nx*across),Math.round(y+uy*along+ny*across)];
 const start=pt(0,0),tip=pt(len,0),upper=pt(len*.42,spread),lower=pt(len*.52,-spread*.74);
 p.path("M "+start.join(" ")+" Q "+upper.join(" ")+" "+tip.join(" ")+
   " Q "+lower.join(" ")+" "+start.join(" ")+" Z",0,1.5);
 p.line(start[0],start[1],tip[0],tip[1],0,.85);
}
function wreathScene(){
 const p=new Sheet();background(p);
 // Organic overlapping pine-and-holly leaves, rather than repeated shapes.
 bow(p,307,142,1.1);
 p.ellipse(307,421,174,194,0,1.7);
 for(let n=0;n<23;n++){
  const t=n*Math.PI*2/23;
  const offset=5*Math.sin(n*2.37);
  const x=307+(170+offset)*Math.cos(t),y=421+(193+offset)*Math.sin(t);
  const tangent=t+Math.PI/2;
  sprigLeaf(p,x,y,tangent-.48,53+5*Math.sin(n),16);
  sprigLeaf(p,x-6*Math.cos(t),y-7*Math.sin(t),tangent+.48,46+7*Math.cos(n*.7),14);
  if(n%4===0){
    p.ellipse(x+10,y-7,7);p.ellipse(x-3,y-10,7);p.ellipse(x+1,y+2,7);
  }
 }
 for(const [x,y,r,k] of [[241,398,56,0],[377,399,56,2],[305,542,53,1]])ornament(p,x,y,r,k);
 holly(p,137,622,.38);holly(p,472,643,.38);
 for(const [x,y,r] of [[95,102,15],[508,99,15],[93,698,13],[530,706,13]])flake(p,x,y,r);
 return p;
}
function ruled(p:Sheet,start=165,end=686,rows=8){
 const dy=(end-start)/rows;
 for(let k=0;k<rows;k++){
  const y=start+dy*k;p.line(48,y,563,y,.78,.9);p.line(48,y+dy*.54,563,y+dy*.54,.78,.8);
  p.line(48,y+dy*.91,563,y+dy*.91,.78,.9);
 }
}
function worksheet(id:string){
 const p=new Sheet();p.text(49,65,"NOVEA  |  PRACTICE & PLAY",12,true);
 const name:Record<string,string>={
 "cursive-loops":"Cursive: Loop Warm-Ups","cursive-waves":"Cursive: Smooth Waves",
 "cursive-joins":"Cursive: Connected Humps","cursive-ovals":"Cursive: Oval Practice",
 "cursive-baseline":"Cursive: Flow & Baselines","letter-practice":"Letter Writing Practice",
 "counting":"Count the Snowflakes","addition":"Winter Addition",
 "subtraction":"Winter Subtraction","patterns":"Finish the Pattern",
 "word-search":"Winter Word Search","scramble":"Holiday Word Scramble",
 "shapes":"Match the Shapes","drawing":"Winter Drawing Prompts"
 };
 p.text(48,105,name[id]||"Practice Page",24,true);
 p.line(48,117,560,117,0,1.5);
 if(id.startsWith("cursive")){
   p.text(48,143,"Trace the light strokes, then practice on the blank lines.",11);
   ruled(p,182,704,7);
   for(let row=0;row<4;row++){
     const y=202+row*75;let d="M 63 "+y;
     if(id==="cursive-loops"){
       for(let k=0;k<8;k++){const x=63+k*61;d+=" Q "+(x+14)+" "+(y-42)+" "+(x+31)+" "+(y-7)+" Q "+(x+47)+" "+(y+18)+" "+(x+61)+" "+y;}
     }else if(id==="cursive-ovals"){
       for(let k=0;k<7;k++){const x=63+k*67;d+=" Q "+(x+18)+" "+(y-35)+" "+(x+37)+" "+(y-6)+" Q "+(x+48)+" "+(y+30)+" "+(x+18)+" "+(y+23)+" Q "+x+" "+(y+13)+" "+(x+67)+" "+y;}
     }else if(id==="cursive-joins"){
       for(let k=0;k<8;k++){const x=63+k*61;d+=" Q "+(x+17)+" "+(y-29)+" "+(x+31)+" "+y+" Q "+(x+47)+" "+(y+17)+" "+(x+61)+" "+y;}
     }else if(id==="cursive-waves"){
       for(let k=0;k<8;k++){const x=63+k*61;d+=" Q "+(x+16)+" "+(y-25)+" "+(x+31)+" "+y+" Q "+(x+45)+" "+(y+26)+" "+(x+61)+" "+y;}
     }else{
       for(let k=0;k<6;k++){const x=63+k*79;d+=" Q "+(x+19)+" "+(y-26)+" "+(x+38)+" "+y+" Q "+(x+56)+" "+(y+23)+" "+(x+79)+" "+y;}
     }
     p.path(d,.72,1.45,false);
   }
 } else if(id==="letter-practice"){
   p.text(48,146,"Trace the letters. Then write each letter in your own handwriting.",11);
   ruled(p,181,708,8);
   ["A a    B b    C c    D d","E e    F f    G g    H h","I i    J j    K k    L l",
     "M m    N n    O o    P p","Q q    R r    S s    T t","U u    V v    W w    X x",
     "Y y    Z z"].forEach((t,i)=>p.text(75,214+i*65,t,24,false,.58));
 } else if(id==="counting"){
   p.text(48,148,"Count the snowflakes in each box. Write your answer on the line.",11);
   const counts=[2,5,3,7,4,6];
   counts.forEach((count,i)=>{const x=52+i%2*263,y=180+Math.floor(i/2)*165;p.rect(x,y,243,142,.15,1.1);
     for(let k=0;k<count;k++)flake(p,x+32+(k%4)*56,y+38+Math.floor(k/4)*54,13);
     p.text(x+18,y+131,"Count: ______",13);});
 }else if(id==="addition"||id==="subtraction"){
   p.text(48,145,"Solve each problem. You may draw pictures to help.",12);
   for(let i=0;i<12;i++){let x=64+(i%2)*261,y=204+Math.floor(i/2)*83;
     p.text(x,y,String(i+2)+" "+(id==="addition"?"+":"-")+" "+String((i*3)%5+1)+" = ______",19);
     p.line(x,y+21,x+200,y+21,.75,.8);
   }
 }else if(id==="patterns"){
  p.text(48,146,"Draw the missing symbol to continue each winter pattern.",12);
  for(let i=0;i<7;i++){const y=208+i*75;for(let k=0;k<6;k++){
    const x=80+k*85;
    if(k===5){p.rect(x-23,y-27,47,47,.7,1.2);continue;}
    if((k+i)%3===0)star(p,x,y,17);
    else if((k+i)%3===1)p.ellipse(x,y,18);
    else p.rect(x-16,y-16,32,32);
  }}
 }else if(id==="word-search"){
   p.text(48,145,"Find: SNOW  TREE  STAR  GIFT  WINTER  COZY",12);
   const rows=["SNOWHETRAZ","GIFTELRZWE","ATRPXOEILO","RNSOOCVITL","YWINTERRAZ",
     "BEXYTARMSP","TREETOPAXL","COZYLETRAO","SPARKLEARL","GIFTSNOWTE"];
   rows.forEach((row,i)=>[...row].forEach((letter,j)=>{p.rect(56+j*49,180+i*49,43,43,.55,.8);p.text(68+j*49,212+i*49,letter,22,true);}));
 }else if(id==="scramble"){
   p.text(48,145,"Unscramble the words. Draw your favorite holiday moment below.",12);
   ["WONS","EERT","FITS G","LLBE","AKCETJ","NDEER","YLLOH","EALDNC"].forEach((v,i)=>{
     const x=66+i%2*263,y=207+Math.floor(i/2)*70;
     p.text(x,y,v,17,true);p.line(x,y+33,x+190,y+33,.7,1.1);
   });
   p.rect(61,495,491,210,.55,1.5);
 }else if(id==="shapes"){
   p.text(48,147,"Draw a line to connect the matching shapes.",12);
   for(let i=0;i<6;i++){
     let y=211+i*88;const k=i%3;
     if(k===0){star(p,124,y,26);p.ellipse(488,211+(i+2)%6*88,27);}
     else if(k===1){p.ellipse(124,y,24);p.rect(464,211+(i+2)%6*88-22,46,44);}
     else {p.rect(102,y-22,44,44);star(p,488,211+(i+2)%6*88,25);}
   }
 }else{
   p.text(48,145,"Draw something creative in each box.",12);
   [["A cozy snowy cottage","A friendly winter animal"],["A magical Christmas tree","Your favorite holiday treat"]].forEach((row,i)=>row.forEach((text,j)=>{
     const x=48+j*262,y=174+i*269;p.rect(x,y,247,248,.55,1.2);p.text(x+12,y+23,text,11);
   }));
 }
 p.text(51,750,"NOVEA ODELIS  |  FREE FOR PERSONAL USE",9,false,.65);
 return p;
}
const christmasIds=["christmas-tree-gifts","christmas-snowman","christmas-gingerbread","christmas-wreath"];
const practiceIds=["cursive-loops","cursive-waves","cursive-joins","cursive-ovals","cursive-baseline",
 "letter-practice","counting","addition","subtraction","patterns","word-search","scramble","shapes","drawing",
 ...christmasCursiveSheets.map(sheet=>sheet.id)];

export async function GET(req:NextRequest){
 const params=new URL(req.url).searchParams;
 const id=params.get("id")||"";
 const format=params.get("format")==="svg"?"svg":"pdf";
 if(traditionalCursiveIds.includes(id)){
  try{
   const result=await createTraditionalCursive(id,format);
   return new NextResponse(result.body,{
    headers:{
     "Content-Type":result.mime,
     "Cache-Control":format==="svg"?"no-store, max-age=0, must-revalidate":"public,max-age=3600",
     "X-Content-Type-Options":"nosniff",
     ...(format==="pdf"?{"Content-Disposition":'attachment; filename="novea-'+id+'.pdf"'}:{})
    }
   });
  }catch(error){
   console.error("Cursive sheet generation failed",error);
   return NextResponse.json({error:"Unable to prepare worksheet"},{status:500});
  }
 }
 if(!christmasIds.includes(id)&&!practiceIds.includes(id))
  return NextResponse.json({error:"This worksheet is not available."},{status:404});
 const sheet=christmasIds.includes(id)?
  id==="christmas-tree-gifts"?treeScene():
  id==="christmas-snowman"?snowmanScene():
  id==="christmas-gingerbread"?cottageScene():wreathScene():
  worksheet(id);
 const headers:Record<string,string>={
  "Cache-Control":"public,max-age=3600",
  "X-Content-Type-Options":"nosniff"
 };
 if(format==="svg"){
  headers["Content-Type"]="image/svg+xml; charset=utf-8";
  return new NextResponse(sheet.svg(),{headers});
 }
 headers["Content-Type"]="application/pdf";
 headers["Content-Disposition"]='attachment; filename="novea-'+id+'.pdf"';
 return new NextResponse(sheet.pdf(),{headers});
}
