/**
 * Six free Christmas cursive worksheets. All letterforms are original
 * connected vector pen strokes, drawn into both PDF and SVG previews.
 * No external fonts, network requests, payments, or storage required.
 */
type WorksheetPen = {
 path:(d:string,gray?:number,width?:number,closed?:boolean)=>void;
 line:(x:number,y:number,x2:number,y2:number,gray?:number,width?:number)=>void;
 text:(x:number,y:number,value:string,size?:number,bold?:boolean,gray?:number)=>void;
 ellipse:(x:number,y:number,rx:number,ry?:number,gray?:number,width?:number)=>void;
};

export const christmasCursiveSheets = [
 { id:"christmas-cursive-6-8-words",name:"Christmas Cursive: First Words",age:"Ages 6–8",level:"Beginner",words:["joy","snow","star","tree","bell"] },
 { id:"christmas-cursive-6-8-cheer",name:"Christmas Cursive: Gifts & Cheer",age:"Ages 6–8",level:"Beginner",words:["gift","elf","santa","candy","holly"] },
 { id:"christmas-cursive-9-11-nature",name:"Christmas Cursive: Winter Words",age:"Ages 9–11",level:"Growing Skills",words:["winter","wreath","snowflake","reindeer","evergreen"] },
 { id:"christmas-cursive-9-11-traditions",name:"Christmas Cursive: Traditions",age:"Ages 9–11",level:"Growing Skills",words:["ornament","stocking","present","fireplace","christmas"] },
 { id:"christmas-cursive-12-phrases",name:"Christmas Cursive: Holiday Phrases",age:"Ages 12+",level:"Advanced",words:["merry christmas","peace and joy","winter wonderland","season of giving"] },
 { id:"christmas-cursive-12-writing",name:"Christmas Cursive: Festive Writing",age:"Ages 12+",level:"Advanced",words:["gingerbread house","sparkling snowflakes","a joyful christmas","warm winter wishes"] },
] as const;

/** Original single-line, flowing, joined lowercase alphabet in normalized pen coordinates. */
const glyphs:Record<string,[number,string]>={
a:[29,"M 0 0 Q 7 -6 11 -17 Q 17 -26 24 -19 Q 29 -10 20 -6 Q 7 -1 10 -13 Q 14 -24 23 -18 Q 26 -12 24 -5 Q 24 0 29 0"],
b:[30,"M 0 0 Q 9 -18 12 -38 Q 14 -51 19 -38 Q 22 -25 10 0 Q 17 -19 24 -17 Q 33 -14 26 -6 Q 20 1 30 0"],
c:[27,"M 0 0 Q 8 -6 12 -17 Q 17 -24 25 -18 Q 26 -14 22 -13 Q 17 -22 12 -11 Q 6 -1 27 0"],
d:[31,"M 0 0 Q 7 -6 11 -17 Q 17 -25 23 -18 Q 28 -9 19 -5 Q 8 -2 12 -14 Q 17 -24 22 -18 Q 28 -9 29 -39 Q 30 -46 31 -34 Q 28 -12 27 -5 Q 26 0 31 0"],
e:[27,"M 0 0 Q 8 -7 12 -17 Q 17 -23 20 -18 Q 24 -13 13 -10 Q 6 -7 14 -2 Q 20 2 27 0"],
f:[28,"M 0 0 Q 9 -16 11 -36 Q 14 -49 22 -43 Q 27 -37 17 -28 Q 7 -19 10 8 Q 15 24 25 8 Q 29 1 28 0"],
g:[31,"M 0 0 Q 8 -7 12 -18 Q 19 -27 26 -17 Q 29 -9 20 -4 Q 9 1 11 -13 Q 16 -23 25 -17 Q 27 -12 22 8 Q 18 23 28 18 Q 34 15 31 0"],
h:[32,"M 0 0 Q 8 -19 11 -38 Q 13 -49 17 -42 Q 22 -29 10 0 Q 16 -20 21 -17 Q 28 -13 24 -5 Q 22 0 32 0"],
i:[18,"M 0 0 Q 7 -5 9 -15 Q 11 -21 12 -16 Q 9 -6 10 -2 Q 12 2 18 0"],
j:[20,"M 0 0 Q 8 -5 10 -16 Q 12 -21 13 -16 Q 11 -5 6 8 Q 4 20 12 17 Q 19 14 20 0"],
k:[31,"M 0 0 Q 8 -17 10 -38 Q 14 -51 18 -40 Q 20 -28 10 0 Q 17 -19 26 -18 Q 22 -12 14 -9 Q 23 -14 24 -4 Q 25 1 31 0"],
l:[20,"M 0 0 Q 8 -18 11 -38 Q 13 -47 17 -42 Q 21 -30 11 -14 Q 5 -3 12 0 Q 16 2 20 0"],
m:[48,"M 0 0 Q 8 -5 10 -17 Q 13 -22 15 -17 Q 12 -6 11 0 Q 17 -18 22 -18 Q 28 -18 25 -7 Q 24 -2 23 0 Q 32 -18 38 -17 Q 45 -17 41 -7 Q 38 1 48 0"],
n:[32,"M 0 0 Q 8 -6 10 -17 Q 13 -21 16 -17 Q 14 -8 12 0 Q 20 -19 25 -17 Q 33 -15 28 -5 Q 24 2 32 0"],
o:[30,"M 0 0 Q 7 -7 12 -17 Q 18 -25 25 -18 Q 30 -9 21 -5 Q 8 -1 11 -14 Q 15 -24 24 -16 Q 28 -9 25 -5 Q 24 0 30 0"],
p:[30,"M 0 0 Q 7 -5 11 -17 Q 13 -25 14 -13 Q 14 -1 9 17 Q 13 22 18 7 Q 23 -18 26 -15 Q 33 -11 25 -4 Q 20 0 30 0"],
q:[31,"M 0 0 Q 8 -7 12 -18 Q 18 -25 24 -18 Q 28 -11 20 -5 Q 8 -1 11 -13 Q 16 -23 24 -18 Q 27 -12 23 13 Q 22 25 31 0"],
r:[25,"M 0 0 Q 8 -5 11 -15 Q 14 -23 17 -15 Q 19 -11 23 -17 Q 24 -20 23 -12 Q 20 -4 25 0"],
s:[26,"M 0 0 Q 8 -6 13 -17 Q 18 -25 22 -17 Q 25 -11 16 -11 Q 7 -12 13 -6 Q 26 2 14 1 Q 6 -2 26 0"],
t:[24,"M 0 0 Q 7 -6 11 -31 Q 15 -42 16 -31 Q 14 -18 12 -7 Q 10 2 24 0"],
u:[32,"M 0 0 Q 7 -6 11 -17 Q 14 -22 15 -16 Q 10 -7 14 -3 Q 17 1 22 -13 Q 26 -22 26 -13 Q 21 -2 25 0 Q 28 2 32 0"],
v:[29,"M 0 0 Q 7 -4 10 -16 Q 13 -24 13 -15 Q 10 -5 16 0 Q 21 -1 25 -16 Q 28 -21 25 -10 Q 23 -1 29 0"],
w:[43,"M 0 0 Q 7 -5 10 -16 Q 13 -22 14 -15 Q 10 -6 17 0 Q 22 0 24 -14 Q 27 -22 27 -13 Q 24 -5 31 0 Q 37 -1 39 -16 Q 43 -22 40 -9 Q 38 -1 43 0"],
x:[30,"M 0 0 Q 8 -9 10 -17 Q 13 -21 17 -9 Q 20 0 30 0"],
y:[31,"M 0 0 Q 7 -5 10 -18 Q 13 -24 14 -15 Q 10 -5 17 -4 Q 23 -5 26 -18 Q 27 -22 25 -10 Q 19 9 21 16 Q 26 25 31 0"],
z:[29,"M 0 0 Q 7 -6 10 -16 Q 15 -24 23 -18 Q 25 -14 16 -10 Q 10 -9 19 -5 Q 26 0 18 10 Q 14 16 25 11 Q 30 7 29 0"]
};
function vectorPath(d:string,x:number,y:number,scale:number){
 const toks=d.match(/[MLCQ]|-?\d+(?:\.\d+)?/g)||[];
 const arity:Record<string,number>={M:2,L:2,Q:4,C:6};
 const output:string[]=[];
 let i=0;
 while(i<toks.length){
  const command=toks[i++];
  const n=arity[command];
  if(!n)throw new Error("Unrecognized cursive stroke");
  const coords=[];
  for(let k=0;k<n;k++){
   const value=Number(toks[i++]);
   coords.push(String(Math.round(((k%2===0?x:y)+value*scale)*10)/10));
  }
  output.push(command+" "+coords.join(" "));
 }
 return output.join(" ");
}
function writeWord(p:WorksheetPen,word:string,y:number,age:string){
 const text=word.toLowerCase();
 const total=[...text].reduce((sum,ch)=>sum+(ch===" "?18: glyphs[ch]?.[0]??0),0);
 const nominal=age==="Ages 6–8"?1.36:age==="Ages 9–11"?1.18:1.08;
 const scale=Math.min(nominal,470/Math.max(1,total));
 let x=69;
 for(const ch of text){
  if(ch===" "){x+=18*scale;continue;}
  const glyph=glyphs[ch];
  if(!glyph)continue;
  p.path(vectorPath(glyph[1],x,y,scale),.51,1.55,false);
  if(ch==="i"||ch==="j")p.ellipse(x+12*scale,y-29*scale,1.7,1.7,.51,1.1);
  if(ch==="t")p.line(x+7*scale,y-22*scale,x+21*scale,y-23*scale,.51,1.35);
  if(ch==="x")p.line(x+9*scale,y-4*scale,x+21*scale,y-19*scale,.51,1.35);
  x+=glyph[0]*scale;
 }
}
function rules(p:WorksheetPen,baseY:number){
 const left=58,right=554;
 p.line(left,baseY-38,right,baseY-38,.85,.75);
 p.line(left,baseY-20,right,baseY-20,.87,.7);
 p.line(left,baseY,right,baseY,.7,1);
 p.line(left,baseY+16,right,baseY+16,.87,.7);
}
function miniSnowflake(p:WorksheetPen,x:number,y:number){
 for(let k=0;k<3;k++){
  const t=k*Math.PI/3,dx=14*Math.cos(t),dy=14*Math.sin(t);
  p.line(x-dx,y-dy,x+dx,y+dy,.36,1.1);
 }
}
export function drawChristmasCursiveWords(p:WorksheetPen,id:string):boolean{
 const sheet=christmasCursiveSheets.find(v=>v.id===id);
 if(!sheet)return false;
 p.text(50,54,"NOVEA ODELIS  |  FREE CURSIVE PRACTICE",11,true,.15);
 miniSnowflake(p,551,48);
 p.text(50,86,sheet.name,22,true,.1);
 p.text(50,109,sheet.age+"  |  "+sheet.level+"  |  Christmas Words",12,false,.26);
 p.text(50,131,"Trace each connected cursive word or phrase, then write it yourself.",11,false,.28);
 p.text(50,155,"Name: ___________________________     Date: _______________",11,false,.38);
 p.line(50,164,560,164,.52,1.2);
 const isPhrases=sheet.words.length===4;
 const first=isPhrases?246:227,space=isPhrases?130:108;
 sheet.words.forEach((word,index)=>{
  const y=first+index*space;
  p.text(60,y-53,String(index+1)+". "+word,12,true,.19);
  rules(p,y);
  writeWord(p,word,y,sheet.age);
  rules(p,y+51);
 });
 p.line(50,727,560,727,.82,.8);
 p.text(50,747,"Always free  |  US Letter  |  For personal use",10,false,.52);
 return true;
}
