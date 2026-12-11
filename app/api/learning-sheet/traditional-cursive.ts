import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { christmasCursiveSheets } from "./christmas-cursive";
import { paidCursiveSheets } from "../../../lib/paid-cursive";

/**
 * All handwriting models use Playwrite US Trad, a traditional American
 * school-cursive typeface (SIL OFL). Do not hand-draw letter approximations.
 * Both PDFs and SVG previews use font-derived vector outlines, ensuring
 * every connecting stroke appears identically when printed and previewed.
 */
const W=612,H=792;
const fontFilename="playwrite-us-trad.ttf";
const warmups=[
  {id:"cursive-loops",name:"Cursive Alphabet A–E",letters:["A a","B b","C c","D d","E e"]},
  {id:"cursive-waves",name:"Cursive Alphabet F–J",letters:["F f","G g","H h","I i","J j"]},
  {id:"cursive-joins",name:"Cursive Alphabet K–O",letters:["K k","L l","M m","N n","O o"]},
  {id:"cursive-ovals",name:"Cursive Alphabet P–T",letters:["P p","Q q","R r","S s","T t"]},
  {id:"cursive-baseline",name:"Cursive Alphabet U–Z",letters:["U u","V v","W w","X x","Y y","Z z"]},
] as const;

export const traditionalCursiveIds:string[]=[
  ...warmups.map(item=>item.id),
  ...christmasCursiveSheets.map(item=>item.id)
];

const escapeXml=(value:string)=>value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");

export async function createTraditionalCursive(id:string,format:"pdf"|"svg",access:"free"|"paid"="free"){
 const wordSheet=access==="paid"?paidCursiveSheets.find(item=>item.id===id):christmasCursiveSheets.find(item=>item.id===id);
 const letterSheet=access==="paid"?undefined:warmups.find(item=>item.id===id);
 if(!wordSheet&&!letterSheet)throw new Error("Unknown handwriting worksheet");
 const isWords=Boolean(wordSheet);
 const title=wordSheet?.name??letterSheet?.name??"Cursive Practice";
 const words=(wordSheet?.words??letterSheet?.letters??[]) as readonly string[];
 const groups=words.length;
 const fontBytes=await readFile(path.join(process.cwd(),"public","assets",fontFilename));
 const sheetWords=words.map(word=>isWords?word.replace(/\b[a-z]/g,(c)=>c.toUpperCase()):word);
 const pdf=await PDFDocument.create();
 const face=(fontkit as typeof fontkit & {create:(data:Uint8Array)=>{unitsPerEm:number;layout:(text:string)=>{glyphs:Array<{path:{toSVG:()=>string}}>;positions:Array<{xOffset:number;yOffset:number;xAdvance:number;yAdvance:number}>}}}).create(fontBytes);
 const plain=await pdf.embedFont(StandardFonts.Helvetica);
 const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const page=pdf.addPage([W,H]);
 const isBeginner=wordSheet?.age==="Ages 6–8";
 const isIntermediate=wordSheet?.age==="Ages 9–11";
 const rowGap=groups===6?87:groups===5?104:135;
 const startY=groups===6?213:groups===5?215:238;
 // PDF is bottom-up, SVG is top-down. Both use the same page positions.
 const pY=(top:number)=>H-top;
 const lines:Array<string>=[];
 const line=(x1:number,y1:number,x2:number,y2:number,shade=.78,width=.75)=>{
   page.drawLine({start:{x:x1,y:pY(y1)},end:{x:x2,y:pY(y2)},color:rgb(shade,shade,shade),thickness:width});
   lines.push('<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+(shade>.74?"#C4C4C4":"#9F9F9F")+'" stroke-width="'+width+'"/>');
 };
 const text=(x:number,y:number,t:string,size=11,boldText=false,color=.35)=>{
   page.drawText(t.replace(/–/g,"-"),{x,y:pY(y),font:boldText?bold:plain,size,color:rgb(color,color,color)});
   lines.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-family="Arial,sans-serif" font-weight="'+(boldText?"700":"400")+'" fill="#555">'+escapeXml(t)+'</text>');
 };
 const cursive=(x:number,y:number,t:string,size:number)=>{
   const run=face.layout(t);
   const advance=run.positions.reduce((sum,pos)=>sum+pos.xAdvance,0);
   const width=advance*size/face.unitsPerEm;
   const adjusted=Math.min(size,size*493/Math.max(width,1));
   // The typeface provides contextual joining glyphs. pdf-lib's drawText
   // omits some of those joiners, so draw the actual positioned glyph paths
   // in BOTH media to avoid detached or incorrect handwritten letters.
   let penX=0,penY=0;
   const scale=adjusted/face.unitsPerEm;
   run.glyphs.forEach((glyph,i)=>{
     const pos=run.positions[i];
     const originX=x+(penX+pos.xOffset)*scale;
     const originY=y-(penY+pos.yOffset)*scale;
     const glyphPath=glyph.path.toSVG();
     // pdf-lib's drawSvgPath reverses Y internally. Font outlines are already
     // Y-up, so invert the SVG path's Y coordinates before passing them in.
     const commandNames:Record<string,string>={moveTo:"M",lineTo:"L",quadraticCurveTo:"Q",bezierCurveTo:"C",closePath:"Z"};
     const pdfPath=(glyph.path as typeof glyph.path & {commands:Array<{command:string;args:number[]}>}).commands.map(part=>{
       const operation=commandNames[part.command];
       if(!operation)throw new Error("Unsupported school cursive outline command: "+part.command);
       return operation+" "+part.args.map((num,idx)=>String(idx%2===1?-num:num)).join(" ");
     }).join(" ");
     page.drawSvgPath(pdfPath,{x:originX,y:pY(originY),scale,color:rgb(.55,.55,.55)});
     lines.push('<path d="'+glyphPath+'" fill="#888" transform="translate('+originX.toFixed(3)+' '+originY.toFixed(3)+') scale('+scale.toFixed(6)+' -'+scale.toFixed(6)+')"/>');
     penX+=pos.xAdvance;penY+=pos.yAdvance;
   });
 };
 const guides=(baseline:number)=>{
   line(57,baseline-36,554,baseline-36,.79,.7);
   line(57,baseline-18,554,baseline-18,.86,.75);
   line(57,baseline,554,baseline,.60,1);
   line(57,baseline+16,554,baseline+16,.86,.7);
 };
 text(49,51,access==="paid"?"NOVEA ODELIS  |  CURSIVE WRITING PRACTICE":"NOVEA ODELIS  |  FREE CURSIVE PRACTICE",11,true,.2);
 text(49,87,title,22,true,.21);
 text(49,108,wordSheet?wordSheet.age.replace("–","-")+(access==="paid"?"  |  Cursive Writing Practice":"  |  Christmas Word Practice"):"Traditional American School Cursive",11,false,.35);
 text(49,130,"Trace the genuine cursive lettering, then write it yourself on the next lines.",11,false,.3);
 text(49,155,"Name: _____________________________   Date: _____________",11,false,.4);
 line(49,169,561,169,.7,1);
 sheetWords.forEach((word,i)=>{
   const y=startY+i*rowGap;
   const letter=groups===6?30:isBeginner?28:isIntermediate?27:23;
   text(50,y-43,String(i+1)+".",11,true,.3);
   guides(y);
   cursive(67,y-2,word,letter);
   if(groups===6) {
     // Six alphabet rows have compact independent-practice baselines.
     line(57,y+42,554,y+42,.65,1);
   } else {
     guides(y+(groups===5?49:53));
   }
 });
 line(49,740,561,740,.82,.7);
 text(50,758,access==="paid"?"US Letter printable  |  NOVEA ODELIS  |  Personal use only":"Free US Letter printable  |  NOVÉA ODELIS  |  Personal use only",9,false,.47);
 if(format==="pdf")return{body:Buffer.from(await pdf.save()),mime:"application/pdf"};
 // Self-contained vector paths make the preview reliable without web fonts.
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="612" height="792" viewBox="0 0 612 792">'+
  '<rect x="0" y="0" width="612" height="792" fill="#fff"/>'+
  lines.join("")+(access==="paid"?'<text x="306" y="400" transform="rotate(-27 306 400)" fill="#5F3A50" opacity="0.28" font-family="Arial,sans-serif" font-size="40" font-weight="700" text-anchor="middle">NOVEA PREVIEW</text>':"")+'</svg>';
 return{body:svg,mime:"image/svg+xml; charset=utf-8"};
}

/** Paid PDF is only used after /api/download verifies Stripe payment. */
export async function createPaidCursive(id:string,format:"pdf"|"svg"){
 if(!paidCursiveSheets.some(sheet=>sheet.id===id))throw new Error("Unknown paid cursive worksheet");
 return createTraditionalCursive(id,format,"paid");
}
