"use client";
import {COLORING_DESIGNS} from "../../../lib/coloring-designs";
import {useState,useRef,useEffect} from 'react';
import type {PointerEvent,ChangeEvent} from 'react';
import Link from 'next/link';
import {frameGalleryDesign} from '../../../lib/gallery-image-framing';
import {sealColoringLineGaps} from '../../../lib/coloring-line-repair';
import {readLocalDesign,writeLocalDesign} from '../../../lib/local-design-backup';
import { supabase } from '../../../lib/supabase';
import {trackStudioActivity} from '../../../lib/studio-activity';
type Item={id:number;kind:'photo'|'text';src:string;text:string;color:string;font:string;x:number;y:number;w:number;h:number;angle:number;locked:boolean;background?:boolean;decoration?:string;shape?:boolean;flipX?:boolean;flipY?:boolean;bold?:boolean;italic?:boolean;align?:'left'|'center'|'right';outline?:boolean;shadow?:boolean};
type Snapshot={items:Item[];ink:ImageData|null;bg:string;transparent:boolean;backImage:string};
const onlineColoringDesigns: Record<string,string> = {"butterfly-garden":"/creative-studio/designs/v2/butterfly-garden.png","christmas-magic":"/creative-studio/designs/v2/christmas-magic.png","cozy-winter-cottage":"/creative-studio/designs/v2/cozy-winter-cottage.png","woodland-fox":"/creative-studio/designs/v2/woodland-fox.png","christmas-cottage-2026":"/creative-studio/designs/v2/christmas-cottage-2026.png","christmas-woodland-friends-2026":"/creative-studio/designs/v2/christmas-woodland-friends-2026.png","new-years-celebration-2026":"/creative-studio/designs/v2/new-years-celebration-2026.png","new-years-eve-fireworks-2026":"/creative-studio/designs/v2/new-years-eve-fireworks-2026.png","christmas-bells-and-blooms":"/creative-studio/designs/v2/christmas-bells-and-blooms.png","christmas-tree-companions":"/creative-studio/designs/v2/christmas-tree-companions.png","cozy-cat-reading-nook":"/creative-studio/designs/v2/cozy-cat-reading-nook.png","midnight-village-fireworks":"/creative-studio/designs/v2/midnight-village-fireworks.png","snowy-holiday-bakery":"/creative-studio/designs/v2/snowy-holiday-bakery.png","winter-woodland-fox":"/creative-studio/designs/v2/winter-woodland-fox.png","winter-robin-snowy-garden":"/creative-studio/designs/winter-robin-snowy-garden.png","snowy-log-cabin":"/creative-studio/designs/v2/snowy-log-cabin.png","cozy-fireplace-sleeping-cat":"/creative-studio/designs/v2/cozy-fireplace-sleeping-cat.png","new-year-village-fireworks":"/creative-studio/designs/new-year-village-fireworks.png","cozy-deer-family":"/creative-studio/designs/v2/cozy-deer-family.png","cozy-winter-bunny":"/creative-studio/designs/v2/cozy-winter-bunny.png"};
const colorNames:Record<string,string>={'#000000':'Black','#FFFFFF':'White','#652C46':'NOVÉA plum','#E8A4B8':'Pink','#E53935':'Red','#FF9800':'Orange','#FFEB3B':'Yellow','#8BC34A':'Light green','#4CAF50':'Green','#009688':'Teal','#BFD3E3':'Light blue','#2196F3':'Blue','#673AB7':'Purple','#C5ACD3':'Lavender','#795548':'Brown','#E6E1DD':'Light gray'};
const productHandoffKey = "novea-studio-product-handoff-v1";
const palette=['#000000','#FFFFFF','#652C46','#E8A4B8','#E53935','#FF9800','#FFEB3B','#8BC34A','#4CAF50','#009688','#BFD3E3','#2196F3','#673AB7','#C5ACD3','#795548','#E6E1DD'];
const btn={background:'#602840',color:'white',border:0,borderRadius:16,padding:'12px 16px',cursor:'pointer',fontSize:15,fontWeight:600,minHeight:44};


const shapes:Record<string,string>={"Circle": "<circle cx=\"50\" cy=\"50\" r=\"44\"/>", "Square": "<rect x=\"6\" y=\"6\" width=\"88\" height=\"88\"/>", "Triangle": "<path d=\"M50 5 96 94H4Z\"/>", "Diamond": "<path d=\"M50 3 97 50 50 97 3 50Z\"/>", "Heart": "<path d=\"M50 92C40 80 3 55 3 30C3 5 35 0 50 23C65 0 97 5 97 30C97 55 60 80 50 92Z\"/>", "Star": "<path d=\"M50 3 64 35 98 38 72 61 80 96 50 78 20 96 28 61 2 38 36 35Z\"/>", "Moon": "<path d=\"M70 5A46 46 0 1 0 91 76A40 40 0 0 1 70 5Z\"/>", "Hexagon": "<path d=\"M25 6H75L99 50 75 94H25L1 50Z\"/>", "Arrow": "<path d=\"M4 36H57V12L98 50 57 88V64H4Z\"/>", "Line": "<rect x=\"4\" y=\"46\" width=\"92\" height=\"8\" rx=\"4\"/>"};
const stickers:Record<string,string>={"Flower": "<g fill=\"#E8A4B8\"><ellipse cx=\"50\" cy=\"24\" rx=\"16\" ry=\"23\"/><ellipse cx=\"50\" cy=\"76\" rx=\"16\" ry=\"23\"/><ellipse cx=\"24\" cy=\"50\" rx=\"23\" ry=\"16\"/><ellipse cx=\"76\" cy=\"50\" rx=\"23\" ry=\"16\"/></g><circle cx=\"50\" cy=\"50\" r=\"17\" fill=\"#F4C65D\"/>", "Butterfly": "<g fill=\"#C5ACD3\" stroke=\"#602840\" stroke-width=\"2\"><path d=\"M48 48C0 -15 -15 55 43 58C0 100 44 108 48 62Z\"/><path d=\"M52 48C100 -15 115 55 57 58C100 100 56 108 52 62Z\"/></g><path d=\"M50 30V78M50 32L40 15M50 32L60 15\" stroke=\"#602840\" stroke-width=\"4\" fill=\"none\"/>", "Leaf": "<path d=\"M10 90Q-5 10 95 5Q95 90 10 90Z\" fill=\"#78A77B\"/><path d=\"M8 95 77 22\" stroke=\"#365D43\" stroke-width=\"4\"/>", "Rainbow": "<g fill=\"none\" stroke-width=\"10\"><path d=\"M8 82A42 42 0 0 1 92 82\" stroke=\"#E8A4B8\"/><path d=\"M19 82A31 31 0 0 1 81 82\" stroke=\"#F4C65D\"/><path d=\"M30 82A20 20 0 0 1 70 82\" stroke=\"#BFD3E3\"/></g>", "Sparkles": "<g fill=\"#E7B74D\"><path d=\"M50 5 60 40 95 50 60 60 50 95 40 60 5 50 40 40Z\"/><path d=\"M85 0 89 11 100 15 89 19 85 30 81 19 70 15 81 11Z\"/></g>", "Paw": "<g fill=\"#795548\"><ellipse cx=\"50\" cy=\"68\" rx=\"29\" ry=\"23\"/><ellipse cx=\"15\" cy=\"39\" rx=\"11\" ry=\"15\"/><ellipse cx=\"38\" cy=\"22\" rx=\"11\" ry=\"16\"/><ellipse cx=\"62\" cy=\"22\" rx=\"11\" ry=\"16\"/><ellipse cx=\"85\" cy=\"39\" rx=\"11\" ry=\"15\"/></g>", "Bow": "<path d=\"M50 48Q0 0 5 50Q0 90 50 55Q100 90 95 50Q100 0 50 48M45 55 20 95 47 82 50 60 55 82 80 95 55 55\" fill=\"#E8A4B8\" stroke=\"#A65D7A\" stroke-width=\"2\"/><circle cx=\"50\" cy=\"50\" r=\"10\" fill=\"#A65D7A\"/>", "Sun": "<g stroke=\"#E7B74D\" stroke-width=\"6\" stroke-linecap=\"round\"><path d=\"M50 3V15M50 85V97M3 50H15M85 50H97M17 17 25 25M75 75 83 83M17 83 25 75M75 25 83 17\"/></g><circle cx=\"50\" cy=\"50\" r=\"29\" fill=\"#F4C65D\"/>", "Snowflake": "<g stroke=\"#80B6D5\" stroke-width=\"5\" stroke-linecap=\"round\"><path d=\"M50 5V95M11 27 89 73M11 73 89 27M35 15 50 30 65 15M35 85 50 70 65 85\"/></g>", "Balloon": "<ellipse cx=\"50\" cy=\"34\" rx=\"29\" ry=\"32\" fill=\"#E8A4B8\"/><path d=\"M50 65 44 73H56Z\" fill=\"#A65D7A\"/><path d=\"M50 73Q65 84 48 98\" fill=\"none\" stroke=\"#795548\" stroke-width=\"2\"/>", "Sunflower": "<g fill=\"#F4C65D\"><ellipse cx=\"50\" cy=\"18\" rx=\"12\" ry=\"18\" transform=\"rotate(0 50 50)\"/><ellipse cx=\"50\" cy=\"18\" rx=\"12\" ry=\"18\" transform=\"rotate(45 50 50)\"/><ellipse cx=\"50\" cy=\"18\" rx=\"12\" ry=\"18\" transform=\"rotate(90 50 50)\"/><ellipse cx=\"50\" cy=\"18\" rx=\"12\" ry=\"18\" transform=\"rotate(135 50 50)\"/><ellipse cx=\"50\" cy=\"18\" rx=\"12\" ry=\"18\" transform=\"rotate(180 50 50)\"/><ellipse cx=\"50\" cy=\"18\" rx=\"12\" ry=\"18\" transform=\"rotate(225 50 50)\"/><ellipse cx=\"50\" cy=\"18\" rx=\"12\" ry=\"18\" transform=\"rotate(270 50 50)\"/><ellipse cx=\"50\" cy=\"18\" rx=\"12\" ry=\"18\" transform=\"rotate(315 50 50)\"/></g><circle cx=\"50\" cy=\"50\" r=\"23\" fill=\"#795548\"/>", "Autumn leaf": "<path d=\"M50 4 63 29 88 20 80 48 98 62 60 80 50 96 40 80 2 62 20 48 12 20 37 29Z\" fill=\"#C77C43\"/><path d=\"M50 25V98\" stroke=\"#795548\" stroke-width=\"3\"/>", "Bee": "<g fill=\"#BFD3E3\"><ellipse cx=\"35\" cy=\"25\" rx=\"17\" ry=\"23\"/><ellipse cx=\"65\" cy=\"25\" rx=\"17\" ry=\"23\"/></g><ellipse cx=\"50\" cy=\"57\" rx=\"35\" ry=\"26\" fill=\"#F4C65D\"/><path d=\"M35 34V80M55 32V82\" stroke=\"#403A38\" stroke-width=\"10\"/><circle cx=\"77\" cy=\"52\" r=\"3\"/>", "Heart sticker": "<path d=\"M50 92C40 80 3 55 3 30C3 5 35 0 50 23C65 0 97 5 97 30C97 55 60 80 50 92Z\" fill=\"#D85C78\"/>", "Christmas tree": "<path d=\"M50 3 80 40H66L92 72H58V96H42V72H8L34 40H20Z\" fill=\"#477D6A\"/><g fill=\"#E7B74D\"><circle cx=\"50\" cy=\"20\" r=\"4\"/><circle cx=\"35\" cy=\"52\" r=\"5\"/><circle cx=\"66\" cy=\"61\" r=\"5\"/></g>"};
function decorationSrc(name:string,isShape:boolean,color:string){return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 100 100" fill="${color}">${(isShape?shapes:stickers)[name]}</svg>`);}
function LargeColorPicker({label,value,onApply}:{label:string;value:string;onApply:(v:string)=>void}){
 const [open,setOpen]=useState(false),[h,setH]=useState(0),[sat,setSat]=useState(0),[val,setVal]=useState(100),[hex,setHex]=useState(value);
 function toHex(h:number,s:number,v:number){const f=(n:number)=>{const k=(n+h/60)%6;return Math.round(255*(v/100)*(1-s/100*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0');};return '#'+f(5)+f(3)+f(1);}
 function fromHex(c:string){const r=parseInt(c.slice(1,3),16)/255,g=parseInt(c.slice(3,5),16)/255,b=parseInt(c.slice(5,7),16)/255;const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;let hue=0;if(d)hue=60*(max===r?((g-b)/d+6)%6:max===g?(b-r)/d+2:(r-g)/d+4);setH(hue);setSat(max?100*d/max:0);setVal(max*100);setHex(c);}
 function update(a:number,b:number,c:number){setH(a);setSat(b);setVal(c);setHex(toHex(a,b,c));}
 function pick(e:PointerEvent<HTMLDivElement>){const r=e.currentTarget.getBoundingClientRect();update(h,Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)),Math.max(0,Math.min(100,100-(e.clientY-r.top)/r.height*100)));}
 const valid=/^#[0-9a-fA-F]{6}$/.test(hex);
 return <div style={{margin:'16px 0'}}><button type="button" aria-expanded={open} onClick={()=>{if(!open)fromHex(value);setOpen(!open);}} style={{width:'100%',display:'flex',alignItems:'center',gap:12,padding:12,border:'1px solid #D6C7BC',borderRadius:8,background:'white',color:'#602840',fontSize:16,cursor:'pointer'}}><span style={{width:42,height:32,background:value,border:'1px solid #aaa',borderRadius:5}}/>{label}<span style={{marginLeft:'auto'}}>{open?'−':'+'}</span></button>{open&&<div style={{padding:12,marginTop:8,border:'1px solid #D6C7BC',borderRadius:10,background:'#F4EFE8'}}><div aria-label="Color saturation and brightness" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pick(e);}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))pick(e);}} style={{height:220,position:'relative',touchAction:'none',cursor:'crosshair',borderRadius:8,background:`linear-gradient(to top,black,transparent),linear-gradient(to right,white,hsl(${h},100%,50%))`}}><span style={{position:'absolute',left:`${sat}%`,top:`${100-val}%`,width:18,height:18,border:'3px solid white',boxShadow:'0 0 3px black',borderRadius:'50%',transform:'translate(-50%,-50%)',pointerEvents:'none'}}/></div><label>Hue<input aria-label="Hue" type="range" min={0} max={360} value={h} onChange={e=>update(+e.target.value,sat,val)} style={{background:'linear-gradient(to right,red,yellow,lime,cyan,blue,magenta,red)',appearance:'none',borderRadius:8,height:20}}/></label><label>Saturation<input type="range" min={0} max={100} value={sat} onChange={e=>update(h,+e.target.value,val)}/></label><label>Brightness<input type="range" min={0} max={100} value={val} onChange={e=>update(h,sat,+e.target.value)}/></label><div style={{display:'flex',alignItems:'center',gap:10,margin:'10px 0'}}><span style={{width:48,height:40,background:valid?hex:value,border:'1px solid #aaa',borderRadius:5}}/><label style={{flex:1}}>HEX color<input aria-label="HEX color" value={hex} maxLength={7} onChange={e=>{const c=e.target.value;setHex(c);if(/^#[0-9a-fA-F]{6}$/.test(c))fromHex(c);}} style={{width:'100%'}}/></label></div><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button style={btn} disabled={!valid} onClick={()=>{if(valid){onApply(hex);setOpen(false);}}}>Apply Color</button><button style={{...btn,background:'#806775'}} onClick={()=>setOpen(false)}>Cancel</button></div></div>}</div>;
}

/** The old Creative Studio editor is retired (owner, 12/21: "not a fan").
 * Coloring opens the new coloring window; creating and uploading happen in
 * the product tool. Saved creations (?saved=) still open here so nothing
 * a customer made is lost. */
export default function StudioEditor(){
 const [mode,setMode]=useState<"wait"|"legacy">("wait");
 useEffect(()=>{
   const q=new URLSearchParams(window.location.search);
   if(q.has("saved")){setMode("legacy");return;}
   const d=q.get("design");
   if(d&&COLORING_DESIGNS.some(x=>x.id===d)){window.location.replace("/creative-studio/color?design="+encodeURIComponent(d));return;}
   if(d==="christmas-cottage-2026"||d==="christmas-woodland-friends-2026"){window.location.replace("/creative-studio/gallery");return;}
   if(d){setMode("legacy");return;}
   window.location.replace("/creative-studio/products");
 },[]);
 return mode==="legacy"?<LegacyStudioEditor/>:null;
}
function LegacyStudioEditor(){
 const canvas=useRef<HTMLCanvasElement>(null),stage=useRef<HTMLDivElement>(null),file=useRef<HTMLInputElement>(null),seq=useRef(0);
 const [items,setItems]=useState<Item[]>([]),[selected,setSelected]=useState<number|null>(null),[tool,setTool]=useState('select'),[color,setColor]=useState('#602840'),[size,setSize]=useState(30),[bg,setBg]=useState('#FFFFFF'),[text,setText]=useState(''),[font,setFont]=useState('Georgia'),[message,setMessage]=useState('');
 const [textColor,setTextColor]=useState('#602840');
 const [transparent,setTransparent]=useState(false),[backImage,setBackImage]=useState(''),[dirty,setDirty]=useState(false);
 const backgroundFile=useRef<HTMLInputElement>(null);
 const [past,setPast]=useState<Snapshot[]>([]),[future,setFuture]=useState<Snapshot[]>([]);
 const gesture=useRef<{id:number;mode:string;start:Item;px:number;py:number}|null>(null),stroke=useRef<{x:number;y:number}|null>(null);
 const current=items.find(i=>i.id===selected);
 const [section,setSection]=useState('Drawing Tools');
 const [draggingFile,setDraggingFile]=useState(false);
 useEffect(()=>{const q=new URLSearchParams(window.location.search);if(q.get('mode')==='upload'||q.has('upload'))setSection('Photos &amp; Images');},[]);
 const toolbar=useRef<HTMLElement>(null);
 useEffect(()=>{const el=toolbar.current;if(!el||!window.matchMedia('(min-width:1000px)').matches)return;const active=el.querySelector('details[open]');if(active){el.scrollTop+=active.getBoundingClientRect().top-el.getBoundingClientRect().top-12;}},[section,selected]);
 useEffect(()=>{if(current)setSection(current.background?'Background':current.kind==='text'?'Text Tools':current.decoration?'Shapes &amp; Stickers':'Photos &amp; Images');},[selected]);
 const [designSrc,setDesignSrc]=useState('');
 const [{w:W,h:H},setDimensions]=useState({w:1200,h:1200});
 const designImage=useRef<HTMLImageElement|null>(null);
 const [savedId,setSavedId]=useState<string|null>(null);
 const [designTitle,setDesignTitle]=useState('');
 const [saving,setSaving]=useState(false),[opening,setOpening]=useState(false);
 const [sendingToProduct,setSendingToProduct]=useState(false);
 const [pendingInk,setPendingInk]=useState<string|null>(null);
 const [needsLogin,setNeedsLogin]=useState(false);
 const [localDraftChecked,setLocalDraftChecked]=useState(false);
 const [localDraftRestored,setLocalDraftRestored]=useState(false);
 const [draftVersion,setDraftVersion]=useState(0);
 const workingDesignKey=()=>{
   const id=new URLSearchParams(window.location.search).get('design')||'blank';
   return 'novea-coloring-working-v1:'+id;
 };
 useEffect(()=>{
   let active=true;
   void (async()=>{
     try{
       if(new URLSearchParams(window.location.search).has('saved'))return;
       const d=await readLocalDesign<{
         version:number;items:Item[];w:number;h:number;bg:string;
         transparent:boolean;backImage:string;designSrc:string;ink:string
       }>(workingDesignKey());
       if(!active||!d||d.version!==1||!Array.isArray(d.items)||!d.items.length||
          !Number.isInteger(d.w)||!Number.isInteger(d.h)||
          d.w<1||d.h<1||d.w>1200||d.h>1200||
          typeof d.ink!=='string'||!d.ink.startsWith('data:image/png;base64,'))
         return;
       let loaded:HTMLImageElement|null=null;
       if(d.designSrc){
         loaded=new Image();loaded.src=d.designSrc;
         await loaded.decode();
       }
       if(!active)return;
       setOpening(true);designImage.current=loaded;
       setDesignSrc(d.designSrc||'');setDimensions({w:d.w,h:d.h});
       setItems(d.items);seq.current=Math.max(0,...d.items.map(i=>i.id));
       setBg(d.bg||'#FFFFFF');setTransparent(!!d.transparent);
       setBackImage(d.backImage||'');setPendingInk(d.ink);
       setLocalDraftRestored(true);
       setMessage('Your last coloring design was recovered after leaving the page.');
     }catch{}
     finally{if(active)setLocalDraftChecked(true);}
   })();
   return()=>{active=false;};
 },[]);
 useEffect(()=>{
   if(!localDraftChecked||opening||pendingInk!==null||
      new URLSearchParams(window.location.search).has('saved')||
      (!items.length&&!designSrc&&!backImage))return;
   const timer=window.setTimeout(()=>{
     try{
       const ink=canvas.current?.toDataURL('image/png');
       if(!ink)return;
       void writeLocalDesign(workingDesignKey(),{
         version:1,items,w:W,h:H,bg,transparent,backImage,designSrc,ink
       }).catch(()=>{setMessage('Local automatic backup unavailable. Please download your artwork.');});
     }catch{}
   },650);
   return()=>window.clearTimeout(timer);
 },[localDraftChecked,opening,pendingInk,items,W,H,bg,transparent,backImage,designSrc,past.length,draftVersion]);

 useEffect(()=>{if(pendingInk===null)return;let active=true;const im=new Image();im.onload=()=>{if(!active)return;const c=canvas.current?.getContext('2d');if(c){c.clearRect(0,0,W,H);c.drawImage(im,0,0,W,H);}setPendingInk(null);setOpening(false);setMessage('Saved design opened.');};im.onerror=()=>{if(active){setPendingInk(null);setOpening(false);setMessage('Unable to restore drawing layer.');}};im.src=pendingInk;return()=>{active=false;};},[pendingInk,W,H]);
 useEffect(()=>{const id=new URLSearchParams(window.location.search).get('saved');if(!id)return;let active=true;setOpening(true);async function open(){try{const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error('Sign in to My Designs before opening a saved design.');const {data,error}=await supabase.from('saved_designs').select('id,title,design_data').eq('id',id).eq('user_id',user.id).eq('product_type','creative-studio').single();if(error||!data)throw new Error('Saved design not found.');const d=data.design_data;if(d.version!==1||!Array.isArray(d.items)||!Number.isInteger(d.w)||!Number.isInteger(d.h)||d.w<1||d.h<1||d.w>1200||d.h>1200||typeof d.ink!=='string')throw new Error('Unsupported saved design.');let im:HTMLImageElement|null=null;if(d.designSrc){im=new Image();im.src=d.designSrc;await im.decode();}if(!active)return;designImage.current=im;setDesignSrc(d.designSrc||'');setDimensions({w:d.w,h:d.h});setItems(d.items);seq.current=Math.max(0,...d.items.map((i:Item)=>i.id));setBg(d.bg);setTransparent(d.transparent);setBackImage(d.backImage||'');setSavedId(data.id);setDesignTitle(data.title);setSelected(null);setPast([]);setFuture([]);setDirty(false);setPendingInk(d.ink);}catch(e){if(active){setOpening(false);setMessage(e instanceof Error?e.message:'Unable to open design.');}}}void open();return()=>{active=false;};},[]);
 async function saveDesign(){if(saving||opening)return;setSaving(true);setMessage('');setNeedsLogin(false);try{const {data:{user}}=await supabase.auth.getUser();if(!user){setNeedsLogin(true);setMessage('Sign in to My Designs in a new tab, then return here and click Save My Design again.');return;}if(!canvas.current)throw new Error('Canvas is not ready.');const rendered=await renderArtwork();const thumb=document.createElement('canvas');const scale=Math.min(1,320/Math.max(W,H));thumb.width=Math.max(1,Math.round(W*scale));thumb.height=Math.max(1,Math.round(H*scale));const tc=thumb.getContext('2d')!;tc.fillStyle='#FFFFFF';tc.fillRect(0,0,thumb.width,thumb.height);tc.drawImage(rendered,0,0,thumb.width,thumb.height);const thumbnail=thumb.toDataURL('image/jpeg',0.8);const design_data={thumbnail,version:1,w:W,h:H,items,bg,transparent,backImage,designSrc,ink:canvas.current.toDataURL('image/png')};if(new Blob([JSON.stringify(design_data)]).size>8*1024*1024)throw new Error('This design is too large to save online. Download a copy or use smaller photos.');const values={user_id:user.id,title:designTitle.trim().slice(0,120)||'Untitled Design',product_type:'creative-studio',design_data,updated_at:new Date().toISOString()};const result=savedId?await supabase.from('saved_designs').update(values).eq('id',savedId).eq('user_id',user.id).select('id').single():await supabase.from('saved_designs').insert(values).select('id').single();if(result.error||!result.data)throw new Error(result.error?.message||'Unable to save design.');setSavedId(result.data.id);trackStudioActivity('design-saved');setMessage('Your design is saved to My Designs.');}catch(e){setMessage(e instanceof Error?e.message:'Unable to save design.');}finally{setSaving(false);}}

 useEffect(()=>{if(!localDraftChecked||localDraftRestored)return;const id=new URLSearchParams(window.location.search).get('design');if(!id||new URLSearchParams(window.location.search).has('saved'))return;if(!Object.prototype.hasOwnProperty.call(onlineColoringDesigns,id)){setMessage('Unknown coloring design. Please choose one from the gallery.');return;}const src=onlineColoringDesigns[id];setDesignSrc(src);let active=true;const im=new Image();
 function openDesign(art:HTMLImageElement,asset:string){
   if(!active)return;
   designImage.current=art;
   const scale=1200/Math.max(art.width,art.height);
   const w=Math.max(1,Math.round(art.width*scale)),h=Math.max(1,Math.round(art.height*scale));
   setDesignSrc(asset);setDimensions({w,h});
   setItems([{id:++seq.current,kind:'photo',src:asset,text:'',color:'#000000',font:'Georgia',x:w/2,y:h/2,w,h,angle:0,locked:true,background:true}]);
   setTool('fill');
 }

 function openWithClosedSmallGaps(art:HTMLImageElement,asset:string){
   if(!active)return;
   const repaired=sealColoringLineGaps(art,id);
   if(!repaired){openDesign(art,asset);return;}
   const corrected=new Image();
   corrected.onload=()=>openDesign(corrected,repaired);
   corrected.onerror=()=>openDesign(art,asset);
   corrected.src=repaired;
 }
 im.onload=()=>{
   if(!active)return;
   const framed=frameGalleryDesign(im,id);
   if(!framed){openWithClosedSmallGaps(im,src);return;}
   const cleaned=new Image();
   cleaned.onload=()=>openWithClosedSmallGaps(cleaned,framed);
   cleaned.onerror=()=>openWithClosedSmallGaps(im,src);
   cleaned.src=framed;
 };
 im.onerror=()=>{if(active)setMessage('Unable to load this coloring design.');};
 im.src=src;return()=>{active=false;};},[localDraftChecked,localDraftRestored]);
 function fillAt(x:number,y:number){
   const surface=canvas.current;
   const ctx=surface?.getContext('2d',{willReadFrequently:true});
   if(!surface||!ctx)return;
   const image=ctx.getImageData(0,0,W,H),data=image.data,total=W*H;
   const pixel=Math.max(0,Math.min(H-1,Math.floor(y)))*W+Math.max(0,Math.min(W-1,Math.floor(x)));
   const rgb=[parseInt(color.slice(1,3),16),parseInt(color.slice(3,5),16),parseInt(color.slice(5,7),16),255];
   const design=items.find(i=>i.background&&i.src===designSrc);
   let boundary:Uint8ClampedArray|null=null;
   if(design&&designImage.current){
     const frame=document.createElement('canvas');
     frame.width=W;frame.height=H;
     const ref=frame.getContext('2d',{willReadFrequently:true});
     if(ref){
       ref.fillStyle='#fff';ref.fillRect(0,0,W,H);
       ref.save();ref.translate(design.x,design.y);
       ref.rotate(design.angle*Math.PI/180);
       ref.scale(design.flipX?-1:1,design.flipY?-1:1);
       ref.drawImage(designImage.current,-design.w/2,-design.h/2,design.w,design.h);
       ref.restore();
       boundary=ref.getImageData(0,0,W,H).data;
     }
   }
   let virtualBarrier:Uint8Array|null=null;
   let virtualRadius=0;
   const sourceInk=(p:number)=>{if(!boundary)return false;const j=p*4;return Math.min(boundary[j],boundary[j+1],boundary[j+2])<195;};
   const ink=(p:number)=>virtualBarrier?!!virtualBarrier[p]:sourceInk(p);
   if(ink(pixel)){setMessage('Click inside the area, not on its black outline.');return;}
   const old=[data[pixel*4],data[pixel*4+1],data[pixel*4+2],data[pixel*4+3]];
   if(!boundary&&old.every((v,k)=>v===rgb[k]))return;
   let seen=new Uint8Array(total),queue=new Int32Array(total);
   let front=0,back=0;
   const visit=(p:number)=>{
     if(seen[p])return;seen[p]=1;
     if(boundary){if(ink(p))return;}
     else{
       const j=p*4;
       if(Math.abs(data[j]-old[0])>24||Math.abs(data[j+1]-old[1])>24||
          Math.abs(data[j+2]-old[2])>24||Math.abs(data[j+3]-old[3])>24)return;
     }
     queue[back++]=p;
   };
   visit(pixel);
   while(front<back){
     const p=queue[front++],cx=p%W;
     if(cx>0)visit(p-1);
     if(cx<W-1)visit(p+1);
     if(p>=W)visit(p-W);
     if(p<(H-1)*W)visit(p+W);
   }
   if(back===0)return;
   // All NOVÉA gallery designs use adaptive invisible barriers when imperfect
   // outlines let a roof, leaf or other small region leak into the page.
   // Unlike a visual thickening filter, these barriers do not modify the art.
   const onOuterMargin=Math.min(x,y,W-x,H-y)<Math.min(W,H)*.075;
   const touchesPageEdge=()=>{for(let k=0;k<back;k++){const p=queue[k],cx=p%W,cy=Math.floor(p/W);if(cx<2||cx>=W-2||cy<2||cy>=H-2)return true;}return false;};
   if(boundary&&(back>total*.18||(!onOuterMargin&&touchesPageEdge()))){
     const originalInk=new Uint8Array(total);
     for(let p=0;p<total;p++) originalInk[p]=sourceInk(p)?1:0;
     for(const radius of [2,4,6,9,12]){
       const horizontal=new Uint8Array(total),barrier=new Uint8Array(total);
       for(let row=0;row<H;row++)for(let col=0;col<W;col++){
         let found=0;
         for(let dx=-radius;dx<=radius;dx++){
           const nx=col+dx;
           if(nx>=0&&nx<W&&originalInk[row*W+nx]){found=1;break;}
         }
         horizontal[row*W+col]=found;
       }
       for(let row=0;row<H;row++)for(let col=0;col<W;col++){
         let found=0;
         for(let dy=-radius;dy<=radius;dy++){
           const ny=row+dy;
           if(ny>=0&&ny<H&&horizontal[ny*W+col]){found=1;break;}
         }
         barrier[row*W+col]=found;
       }
       if(barrier[pixel])continue;
       virtualBarrier=barrier;virtualRadius=radius;
       seen=new Uint8Array(total);queue=new Int32Array(total);front=0;back=0;
       visit(pixel);
       while(front<back){
         const p=queue[front++],cx=p%W;
         if(cx>0)visit(p-1);
         if(cx<W-1)visit(p+1);
         if(p>=W)visit(p-W);
         if(p<(H-1)*W)visit(p+W);
       }
       if(back>0&&(onOuterMargin||(back<=total*.18&&!touchesPageEdge())))break;
     }
     if(!onOuterMargin&&(back===0||back>total*.18||touchesPageEdge())){
       setMessage('This section has an unfinished outline. No color was applied. Try clicking farther inside the section.');
       return;
     }
   }
   // Fill the tiny halo next to the temporary barrier, stopping at real ink.
   if(virtualBarrier&&virtualRadius&&back){
     const paintSeen=new Uint8Array(total),distance=new Uint8Array(total);
     for(let k=0;k<back;k++)paintSeen[queue[k]]=1;
     let f=0;
     while(f<back){
       const p=queue[f++],cx=p%W;
       if(distance[p]>=virtualRadius)continue;
       for(const n of [cx>0?p-1:-1,cx<W-1?p+1:-1,p>=W?p-W:-1,p<(H-1)*W?p+W:-1]){
         if(n<0||paintSeen[n]||sourceInk(n))continue;
         paintSeen[n]=1;distance[n]=distance[p]+1;queue[back++]=n;
       }
     }
   }
   // Sketchy art (tree needles, branches) leaves tiny pockets walled off by
   // thin inner strokes. Pockets reachable across a thin stroke (≤4px) and
   // much smaller than the filled area get the same color (owner, 12/21:
   // "the color doesn't go all the way"). Thick outlines (eyes, pupils) stop it.
   const filled=new Uint8Array(total);
   for(let k=0;k<back;k++)filled[queue[k]]=1;
   if(boundary&&back>0){
     const cap=Math.min(total*.0012,back*.5),cross=4;
     const step=new Uint8Array(total);let ring:number[]=[];
     for(let k=0;k<back;k++)ring.push(queue[k]);
     const seeds:number[]=[];
     for(let d=1;d<=cross&&ring.length;d++){
       const next:number[]=[];
       for(const q of ring){const cx=q%W;
         for(const m of [cx>0?q-1:-1,cx<W-1?q+1:-1,q>=W?q-W:-1,q<(H-1)*W?q+W:-1]){
           if(m<0||filled[m]||step[m])continue;step[m]=d;
           if(sourceInk(m))next.push(m);else seeds.push(m);
         }}
       ring=next;
     }
     const tried=new Uint8Array(total);
     for(const s of seeds){
       if(tried[s]||filled[s])continue;
       const pocket:number[]=[s];tried[s]=1;let ok=true;
       for(let i=0;i<pocket.length&&ok;i++){const q=pocket[i],cx=q%W;
         if(cx<1||cx>=W-1||q<W||q>=(H-1)*W){ok=false;break;}
         for(const m of [q-1,q+1,q-W,q+W]){
           if(tried[m]||filled[m]||sourceInk(m))continue;tried[m]=1;pocket.push(m);
           if(pocket.length>cap){ok=false;break;}
         }}
       if(ok)for(const q of pocket){filled[q]=1;queue[back++]=q;}
     }
   }
   // Apply color only under the original artwork, never over black outlines.
   // Treat the background and enclosed details identically; existing fills can
   // be recolored because region boundaries come from the original line art.
   for(let k=0;k<back;k++){
     const j=queue[k]*4;
     if(boundary&&Math.min(boundary[j],boundary[j+1],boundary[j+2])<212)continue;
     data[j]=rgb[0];data[j+1]=rgb[1];data[j+2]=rgb[2];data[j+3]=255;
   }
   // Soft edge: the grey rim of each outline gets the color in proportion to
   // how light it is, so color meets the line with no white halo.
   if(boundary)for(let k=0;k<back;k++){const q=queue[k],cx=q%W;
     for(const m of [cx>0?q-1:-1,cx<W-1?q+1:-1,q>=W?q-W:-1,q<(H-1)*W?q+W:-1,cx>1?q-2:-1,cx<W-2?q+2:-1,q>=2*W?q-2*W:-1,q<(H-2)*W?q+2*W:-1]){
       if(m<0||filled[m])continue;const j=m*4;
       const lum=Math.min(boundary[j],boundary[j+1],boundary[j+2]);
       if(lum>=212||lum<40)continue;
       const a=Math.round(255*(lum-40)/172);
       data[j]=rgb[0];data[j+1]=rgb[1];data[j+2]=rgb[2];data[j+3]=Math.max(a,8);
     }}
   ctx.putImageData(image,0,0);
   trackStudioActivity(designSrc?'coloring-started':'design-started',true);
   setMessage('');
 }

 function snapshot():Snapshot{return {items:items.map(i=>({...i})),ink:canvas.current?.getContext('2d')?.getImageData(0,0,W,H)??null,bg,transparent,backImage};}
 function checkpoint(){setDirty(true);const s=snapshot();setPast(p=>[...p.slice(-14),s]);setFuture([]);}
 function restore(s:Snapshot){setItems(s.items);setBg(s.bg);setTransparent(s.transparent);setBackImage(s.backImage);setDirty(true);setSelected(null);const c=canvas.current?.getContext('2d');if(c){c.clearRect(0,0,W,H);if(s.ink)c.putImageData(s.ink,0,0);}}
 function undo(){if(!past.length)return;setFuture(f=>[snapshot(),...f]);restore(past[past.length-1]);setPast(p=>p.slice(0,-1));}
 function redo(){if(!future.length)return;setPast(p=>[...p,snapshot()]);restore(future[0]);setFuture(f=>f.slice(1));}
 function patch(id:number,p:Partial<Item>){setItems(a=>a.map(i=>i.id===id?{...i,...p}:i));}
 function change(p:Partial<Item>){if(!current)return;checkpoint();patch(current.id,p);}
 useEffect(()=>{const handle=(e:KeyboardEvent)=>{const target=e.target;if(e.isComposing||target instanceof HTMLElement&&(target.isContentEditable||!!target.closest('input,textarea,select,[contenteditable=true]')))return;const key=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&!e.altKey){if(key==='z'||key==='y'){e.preventDefault();if(key==='y'||e.shiftKey)redo();else undo();}return;}if(e.altKey)return;if(key==='escape'){setSelected(null);return;}if(!current||current.locked)return;if(key==='delete'||key==='backspace'){e.preventDefault();checkpoint();setItems(a=>a.filter(i=>i.id!==current.id));setSelected(null);return;}const delta:Record<string,[number,number]>={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]};const d=delta[key];if(d){e.preventDefault();const n=e.shiftKey?10:1;change({x:current.x+d[0]*n,y:current.y+d[1]*n});}};window.addEventListener('keydown',handle);return()=>window.removeEventListener('keydown',handle);});
 function point(e:{clientX:number;clientY:number}){const r=stage.current!.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};}
 function begin(e:PointerEvent<HTMLDivElement>,i:Item,mode:string){if(tool!=='select'||e.button!==0)return;e.stopPropagation();setSelected(i.id);setSection(i.background?'Background':i.kind==='text'?'Text Tools':i.decoration?'Shapes &amp; Stickers':'Photos &amp; Images');if(i.locked){setSection('Layers &amp; Objects');return;}e.preventDefault();checkpoint();const p=point(e);gesture.current={id:i.id,mode,start:{...i},px:p.x,py:p.y};e.currentTarget.setPointerCapture(e.pointerId);}
 function move(e:PointerEvent<HTMLDivElement>){const g=gesture.current;if(!g)return;const p=point(e),s=g.start;if(g.mode==='move'){patch(g.id,{x:s.x+p.x-g.px,y:s.y+p.y-g.py});}else if(g.mode==='rotate'){const a=Math.atan2(p.y-s.y,p.x-s.x)-Math.atan2(g.py-s.y,g.px-s.x);patch(g.id,{angle:s.angle+a*180/Math.PI});}else{const factor=Math.max(0.08,Math.min(5,Math.hypot(p.x-s.x,p.y-s.y)/Math.max(1,Math.hypot(g.px-s.x,g.py-s.y))));patch(g.id,{w:Math.max(30,s.w*factor),h:Math.max(10,s.h*factor)});}}
 function upload(e:ChangeEvent<HTMLInputElement>){const f=e.target.files?.[0];e.target.value='';if(f)uploadPhoto(f);}
 function uploadPhoto(f:File){if(opening)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>20*1024*1024){setMessage('Choose a PNG, JPG or WebP under 20 MB.');return;}const reader=new FileReader();reader.onload=()=>{const src=String(reader.result),im=new Image();im.onload=()=>{checkpoint();const scale=0.7*Math.min(W/im.width,H/im.height),id=++seq.current;setItems(a=>[...a,{id,kind:'photo',src,text:'',color,font,x:W/2,y:H/2,w:im.width*scale,h:im.height*scale,angle:0,locked:false}]);setSelected(id);setTool('select');trackStudioActivity('design-started',true);setMessage('Drag the photo or its corner handles.');};im.onerror=()=>setMessage('Could not open image.');im.src=src;};reader.readAsDataURL(f);}
 useEffect(()=>{
  function pasteArtwork(e:ClipboardEvent){
   if(opening||saving||sendingToProduct)return;
   const target=e.target;
   if(target instanceof HTMLElement&&target.closest('input,textarea,select,[contenteditable],[role="textbox"]'))return;
   const files=e.clipboardData?.items;
   if(!files)return;
   for(const item of Array.from(files)){
    if(!/^image\/(png|jpeg|webp)$/.test(item.type))continue;
    const photo=item.getAsFile();
    if(!photo)continue;
    e.preventDefault();
    uploadPhoto(photo);
    return;
   }
  }
  window.addEventListener('paste',pasteArtwork);
  return()=>window.removeEventListener('paste',pasteArtwork);
 });
 async function addText(){await document.fonts.load(`64px ${font}`).catch(()=>[]);if(!text.trim())return;checkpoint();const id=++seq.current;const c=canvas.current?.getContext('2d');if(c)c.font=`64px ${font}`;const w=Math.max(80,(c?.measureText(text).width??text.length*40)+8);setItems(a=>[...a,{id,kind:'text',src:'',text,color:textColor,font,x:W/2,y:H/2,w,h:80,angle:0,locked:false}]);setSelected(id);setTool('select');trackStudioActivity('design-started',true);}
 function reorder(delta:number){if(!current||current.locked||current.background)return;const index=items.findIndex(i=>i.id===current.id),next=index+delta;if(next<0||next>=items.length||items[next].background)return;checkpoint();const a=[...items];[a[index],a[next]]=[a[next],a[index]];setItems(a);}
 function addDecoration(name:string,isShape:boolean){checkpoint();trackStudioActivity('design-started',true);const id=++seq.current;setItems(a=>[...a,{id,kind:'photo',src:decorationSrc(name,isShape,color),text:'',color,font,x:W/2,y:H/2,w:300,h:300,angle:0,locked:false,decoration:name,shape:isShape}]);setSelected(id);setTool('select');}
 function duplicate(){if(!current)return;checkpoint();const id=++seq.current;setItems(a=>[...a,{...current,background:false,id,x:current.x+30,y:current.y+30,locked:false}]);setSelected(id);}
 const fonts=['Georgia','Arial','Times New Roman','Verdana','Tahoma','Trebuchet MS','Courier New','Impact','Palatino Linotype','Comic Sans MS','Great Vibes','Dancing Script','Allura','Pacifico','Sacramento','monospace'];
 function textFont(i:Item){return `${i.italic?'italic ':''}${i.bold?'bold ':''}${i.h*.8}px ${i.font}`;}
 async function editText(p:Partial<Item>){if(p.font)await document.fonts.load(`64px ${p.font}`).catch(()=>[]);if(!current||current.locked)return;const next={...current,...p};const c=canvas.current?.getContext('2d');if(c){c.font=textFont(next);p.w=Math.max(current.w,c.measureText(next.text).width+16);}change(p);}
 function uploadBackground(e:ChangeEvent<HTMLInputElement>){const f=e.target.files?.[0];e.target.value='';if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>20*1024*1024){setMessage('Choose a PNG, JPG or WebP under 20 MB.');return;}const reader=new FileReader();reader.onload=()=>{const src=String(reader.result),im=new Image();im.onload=()=>{checkpoint();const scale=Math.max(W/im.width,H/im.height),id=++seq.current;setBackImage('');setTransparent(false);setItems(a=>[{id,kind:'photo',background:true,src,text:'',color,font,x:W/2,y:H/2,w:im.width*scale,h:im.height*scale,angle:0,locked:false},...a.filter(i=>!i.background)]);setSelected(id);setTool('select');};im.onerror=()=>setMessage('Unable to open background image.');im.src=src;};reader.readAsDataURL(f);}
 useEffect(()=>{if(!dirty)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[dirty]);
 function drawStart(e:PointerEvent<HTMLCanvasElement>){if(e.button!==0)return;if(tool==='select'){setSelected(null);return;}checkpoint();const p=point(e),c=canvas.current!.getContext('2d')!;if(tool==='fill'){fillAt(p.x,p.y);return;}stroke.current=p;if(tool==='brush')trackStudioActivity(designSrc?'coloring-started':'design-started',true);e.currentTarget.setPointerCapture(e.pointerId);c.globalCompositeOperation=tool==='eraser'?'destination-out':'source-over';c.fillStyle=color;c.beginPath();c.arc(p.x,p.y,size/2,0,Math.PI*2);c.fill();}
 function drawMove(e:PointerEvent<HTMLCanvasElement>){if(!stroke.current)return;const p=point(e),c=canvas.current!.getContext('2d')!;c.globalCompositeOperation=tool==='eraser'?'destination-out':'source-over';c.strokeStyle=color;c.lineWidth=size;c.lineCap='round';c.beginPath();c.moveTo(stroke.current.x,stroke.current.y);c.lineTo(p.x,p.y);c.stroke();stroke.current=p;}
 async function renderArtwork(){await document.fonts.ready;const out=document.createElement('canvas');out.width=W;out.height=H;const c=out.getContext('2d')!;if(!transparent){c.fillStyle=bg;c.fillRect(0,0,W,H);}if(backImage){const im=new Image();im.src=backImage;await im.decode();const scale=Math.max(W/im.width,H/im.height);c.drawImage(im,(W-im.width*scale)/2,(H-im.height*scale)/2,im.width*scale,im.height*scale);}let drawingRendered=false;for(const i of items){if(!i.background&&!drawingRendered&&canvas.current){c.drawImage(canvas.current,0,0);drawingRendered=true;}c.save();c.translate(i.x,i.y);c.rotate(i.angle*Math.PI/180);if(i.kind==='photo'){const im=new Image();im.src=i.src;await im.decode();c.scale(i.flipX?-1:1,i.flipY?-1:1);c.drawImage(im,-i.w/2,-i.h/2,i.w,i.h);}else{c.fillStyle=i.color;c.font=textFont(i);c.textAlign=i.align||'center';c.textBaseline='middle';const tx=i.align==='left'?-i.w/2+4:i.align==='right'?i.w/2-4:0;if(i.shadow){c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=5;c.shadowOffsetX=4;c.shadowOffsetY=4;}if(i.outline){c.strokeStyle=i.color.toLowerCase()==='#000000'?'white':'black';c.lineWidth=3;c.strokeText(i.text,tx,0,i.w-8);}c.fillText(i.text,tx,0,i.w-8);}c.restore();}if(canvas.current&&!drawingRendered)c.drawImage(canvas.current,0,0);return out;}
 async function continueWithProduct(){
  if(sendingToProduct||opening||saving)return;
  if(!designSrc&&items.length===0&&!dirty){setMessage('Create or color some artwork first.');return;}
  setSendingToProduct(true);
  setMessage('Preparing your artwork for merchandise...');
  try{
    const output=await renderArtwork();
    const src=output.toDataURL('image/png');
    if(!src.startsWith('data:image/png;base64,') || src.length>4_500_000) throw new Error('Artwork is too large to transfer. Download a copy or simplify the design.');
    sessionStorage.setItem(productHandoffKey,JSON.stringify({src,width:output.width,height:output.height,created:Date.now()}));
    trackStudioActivity('artwork-to-product');
    window.location.assign('/creative-studio/products?fromStudio=1');
  }catch(err){
    setMessage(err instanceof Error?err.message:'Unable to transfer artwork. Please try again.');
    setSendingToProduct(false);
  }
 }
 async function download(){try{const out=await renderArtwork();out.toBlob(b=>{if(!b)return;const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='NOVEA-My-Creation.png';a.click();trackStudioActivity('artwork-downloaded');setDirty(false);setTimeout(()=>URL.revokeObjectURL(u),1000);});}catch{setMessage('Unable to download artwork. Please try again.');}}
 useEffect(()=>{try{window.localStorage.setItem("novea-return-to-design-v1","/creative-studio/editor");}catch{}},[]);
 // Choose tap-to-fill when a gallery coloring page opens; keep Select in create mode.
 useEffect(()=>{if(designSrc){setTool('fill');setSection('Drawing Tools');}},[designSrc]);
 const [stageWidth,setStageWidth]=useState(600);useEffect(()=>{const el=stage.current;if(!el)return;const ro=new ResizeObserver(()=>setStageWidth(el.clientWidth));ro.observe(el);return()=>ro.disconnect();},[]);
 return <main className="novea-editor" style={{background:'#F4F2F0',minHeight:'100vh',padding:20,color:'#602840',fontFamily:'Arial, sans-serif',fontSize:16}}><div style={{maxWidth:1800,margin:'auto'}}><nav aria-label="Studio navigation" style={{display:'flex',flexWrap:'wrap',gap:20}}>{[...(designSrc?[{href:'/creative-studio/gallery',label:'Back to Coloring Gallery'}]:[]),{href:'/creative-studio',label:'Back to Creative Studio'}].map(link=><Link key={link.href} href={link.href} style={{color:'#602840'}} onClick={e=>{if(dirty&&!window.confirm('Leave without downloading your latest artwork?'))e.preventDefault();}}> {link.label}</Link>)}</nav><div className="novea-editor-layout" style={{pointerEvents:opening?'none':undefined,display:'flex',flexWrap:'wrap',gap:12,alignItems:'flex-start'}}><aside ref={toolbar} className="novea-tools" style={{flex:'1 1 340px',minWidth:0,boxSizing:'border-box',background:'white',padding:24,borderRadius:16}}><button style={{...btn,width:'100%',marginBottom:8,background:tool==='select'?'#602840':'#806775'}} onClick={()=>{setTool('select');setSection('Layers &amp; Objects');}}>Select / Edit Objects</button><details open={section==='Drawing Tools'}><summary onClick={e=>{e.preventDefault();setSection(section==='Drawing Tools'?'':'Drawing Tools');}}>Drawing Tools</summary><div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:10}}>{['select','brush','eraser','fill'].map(t=><button key={t} style={{...btn,background:tool===t?'#602840':'#806775'}} onClick={()=>setTool(t)}>{t==='select'?'↔ Select / Move':t==='brush'?'✎ Brush':t==='fill'?'Fill Color':'Eraser'}</button>)}</div><p>Brush / fill color</p>{tool==='fill'&&<p>Choose a color and click a section, such as a roof, animal, ornament, or the picture background. Click again to recolor an area. Broken artwork outlines still need repair.</p>}<div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:9}}>{palette.map(p=><button key={p} aria-label={p} onClick={()=>setColor(p)} style={{background:p,height:44,cursor:'pointer',border:p===color?'3px solid #602840':'1px solid #ccc',borderRadius:6}}/>)}</div><LargeColorPicker label="Brush color" value={color} onApply={setColor}/><label>Brush / eraser size: {size}<input style={{width:'100%'}} type="range" min={2} max={100} value={size} onChange={e=>setSize(+e.target.value)}/></label></details><details open={section==='Background'}><summary onClick={e=>{e.preventDefault();setSection(section==='Background'?'':'Background');}}>Background</summary>{designSrc&&<p style={{background:'#F4F1EE',padding:10,borderRadius:8}}>Use <strong>Fill Color</strong> in Drawing Tools to color the background or enclosed areas by clicking directly on the picture.</p>}<LargeColorPicker label="Background color" value={bg} onApply={v=>{if(v!==bg||transparent){checkpoint();setBg(v);setTransparent(false);}}}/><label style={{display:'block'}}><input type="checkbox" checked={transparent} onChange={e=>{checkpoint();setTransparent(e.target.checked);}}/> Transparent background</label><button style={{...btn,width:'100%',marginTop:10}} onClick={()=>backgroundFile.current?.click()}>Upload background image</button><input ref={backgroundFile} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={uploadBackground}/>{items.some(i=>i.background)&&<><button style={{...btn,width:'100%',marginTop:8}} onClick={()=>{const i=items.find(i=>i.background)!;setSelected(i.id);setTool('select');}}>Edit background image</button><button style={{...btn,width:'100%',marginTop:8}} onClick={()=>{checkpoint();setItems(a=>a.filter(i=>!i.background));setSelected(null);}}>Remove background image</button></>}</details><details open={section==='Text Tools'}><summary onClick={e=>{e.preventDefault();setSection(section==='Text Tools'?'':'Text Tools');}}>Text Tools</summary>{items.filter(i=>i.kind==='text').map(i=><button key={i.id} style={{...btn,width:'100%',marginBottom:6}} onClick={()=>{setTool('select');setSelected(i.id);setSection('Layers &amp; Objects');}}>Edit: {i.text}</button>)}<input style={{width:'100%',boxSizing:'border-box',padding:12}} value={text} onChange={e=>setText(e.target.value)} placeholder="Your message"/><select style={{width:'100%',margin:'10px 0'}} value={font} onChange={e=>setFont(e.target.value)}>{fonts.map(f=><option key={f} style={{fontFamily:f}}>{f}</option>)}</select><div style={{fontFamily:font,fontSize:24,overflowWrap:'anywhere',color:textColor}}>{text||'Your text preview'}</div><LargeColorPicker key={current?.kind==='text'?current.id:'new'} label={current?.kind==='text'?'Selected text color':'New text color'} value={current?.kind==='text'?current.color:textColor} onApply={v=>{setTextColor(v);if(current?.kind==='text'&&!current.locked)change({color:v});}}/>{current?.kind==='text'&&current.locked&&<button style={btn} onClick={()=>change({locked:false})}>Unlock text to edit</button>} <button style={{...btn,width:'100%'}} onClick={addText}>Add Text</button></details><details open={section==='Photos &amp; Images'}><summary onClick={e=>{e.preventDefault();setSection(section==='Photos &amp; Images'?'':'Photos &amp; Images');}}>Photos &amp; Images</summary><button style={{...btn,width:'100%'}} onClick={()=>file.current?.click()}> Upload Photo</button><p style={{fontSize:13,lineHeight:1.5}}>Or copy an image, click the artwork area, and press Ctrl+V (Mac: ⌘V). Pasted images can be moved and resized.</p><input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={upload}/></details><details open={section==='Shapes &amp; Stickers'}><summary onClick={e=>{e.preventDefault();setSection(section==='Shapes &amp; Stickers'?'':'Shapes &amp; Stickers');}}>Shapes &amp; Stickers</summary>{[true,false].map(isShape=><div key={String(isShape)}><h3>{isShape?'Basic shapes':'Decorative stickers'}</h3><div style={{display:'grid',gridTemplateColumns:'repeat(5,minmax(0,1fr))',gap:6}}>{Object.keys(isShape?shapes:stickers).map(name=><button key={name} title={name} aria-label={'Add '+name} onClick={()=>addDecoration(name,isShape)} style={{background:'white',border:'1px solid #D6C7BC',borderRadius:8,padding:6,cursor:'pointer',minHeight:44}}><img src={decorationSrc(name,isShape,'#602840')} alt="" style={{width:'100%',height:32,objectFit:'contain'}}/></button>)}</div></div>)}</details><details open={section==='Layers &amp; Objects'}><summary onClick={e=>{e.preventDefault();setSection(section==='Layers &amp; Objects'?'':'Layers &amp; Objects');}}>Layers &amp; Objects</summary>{items.length===0&&<p style={{color:'#806775',fontSize:14}}>Upload a photo or add text to begin.</p>}{items.map((i,n)=><button key={i.id} style={{...btn,display:'block',width:'100%',marginBottom:5,background:selected===i.id?'#602840':'#806775'}} onClick={()=>{setSelected(i.id);setTool('select');}}>{i.background?'Background image':i.decoration?i.decoration:i.kind==='photo'?`Photo ${n+1}`:i.text} {i.locked?'(Placed)':''}</button>)}{current&&<div style={{background:'#F4EFE8',padding:16,borderRadius:12,marginTop:16}}><h3>{current.decoration|| (current.kind==='photo'?'Photo':'Text')} controls</h3><button style={btn} onClick={()=>change({locked:!current.locked})}>{current.locked?'Edit / Unplace':'Place / Lock'}</button>{!current.locked&&<>{current.shape&&current.decoration&&<LargeColorPicker key={current.id} label="Shape color" value={current.color} onApply={v=>change({color:v,src:decorationSrc(current.decoration!,true,v)})}/>}<div className="novea-actions"><button style={btn} onClick={()=>reorder(1)}>Bring forward</button><button style={btn} onClick={()=>reorder(-1)}>Send backward</button><button style={btn} onClick={duplicate}>Duplicate</button>{current.kind==='photo'&&<><button style={btn} onClick={()=>change({flipX:!current.flipX})} aria-pressed={!!current.flipX}>Flip horizontal{current.flipX?' ✓':''}</button><button style={btn} onClick={()=>change({flipY:!current.flipY})} aria-pressed={!!current.flipY}>Flip vertical{current.flipY?' ✓':''}</button></>}</div><p><label>Size <input type="range" min={30} max={1800} value={Math.min(1800,current.w)} onPointerDown={checkpoint} onChange={e=>patch(current.id,{w:+e.target.value,h:current.h*(+e.target.value/current.w)})}/></label></p><p><label>Rotation <input type="range" min={-180} max={180} value={((current.angle+180)%360+360)%360-180} onPointerDown={checkpoint} onChange={e=>patch(current.id,{angle:+e.target.value})}/></label></p>{current.kind==='text'&&<><input aria-label="Edit text" style={{width:'100%'}} value={current.text} onChange={e=>editText({text:e.target.value})}/><label>Font<select style={{width:'100%'}} value={current.font} onChange={e=>editText({font:e.target.value})}>{fonts.map(f=><option key={f} style={{fontFamily:f}}>{f}</option>)}</select></label><div className="novea-actions"><button style={{...btn,background:current.bold?'#602840':'#806775'}} aria-pressed={!!current.bold} onClick={()=>editText({bold:!current.bold})}>Bold</button><button style={{...btn,background:current.italic?'#602840':'#806775'}} aria-pressed={!!current.italic} onClick={()=>editText({italic:!current.italic})}>Italic</button><button style={{...btn,background:current.outline?'#602840':'#806775'}} aria-pressed={!!current.outline} onClick={()=>change({outline:!current.outline})}>Outline</button><button style={{...btn,background:current.shadow?'#602840':'#806775'}} aria-pressed={!!current.shadow} onClick={()=>change({shadow:!current.shadow})}>Shadow</button></div><label>Text alignment<select style={{width:'100%'}} value={current.align||'center'} onChange={e=>change({align:e.target.value as 'left'|'center'|'right'})}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label><LargeColorPicker label="Selected text color" value={current.color} onApply={v=>change({color:v})}/></>}</>}{!(designSrc&&current.background)&&<p><button style={btn} onClick={()=>{checkpoint();setItems(a=>a.filter(i=>i.id!==current.id));setSelected(null);}}>Delete selected</button></p>}</div>}</details></aside><section className="novea-workspace" style={{flex:'3 1 500px',minWidth:0}}><header className="novea-editor-heading" style={{textAlign:'center',padding:designSrc?'4px 8px':'8px 12px'}}><h1 style={{fontSize:designSrc?22:26,margin:'4px 0'}}>{designSrc?'Color Your Picture':'Create Your Own Design'}</h1>{!designSrc&&<p style={{margin:'4px 0'}}>Upload, draw, or add text to begin.</p>}</header>{designSrc&&<div className="novea-color-quickbar" aria-label="Quick coloring tools" style={{background:'#fff',border:'1px solid #e2d7ca',borderRadius:12,padding:'10px 12px',margin:'4px auto 10px',maxWidth:850}}><div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:8,justifyContent:'center'}}><strong style={{fontSize:14,marginRight:4}}>Color here:</strong>{[ ['fill','Fill areas'],['brush','Brush'],['eraser','Eraser'] ].map(([name,label])=><button key={name} type="button" aria-pressed={tool===name} onClick={()=>setTool(name)} style={{...btn,padding:'7px 12px',minHeight:38,fontSize:13,background:tool===name?'#602840':'#806775'}}>{label}</button>)}{(tool==='brush'||tool==='eraser')&&<span role="group" aria-label="Brush size" style={{display:'inline-flex',alignItems:'center',gap:4,border:'1px solid #d9c8cf',borderRadius:20,padding:'2px 6px'}}><span style={{fontSize:12,fontWeight:700,color:'#602840'}}>Size</span>{([[12,'S',6],[30,'M',10],[60,'L',15],[100,'XL',20]] as Array<[number,string,number]>).map(([v,l,d])=><button key={v} type="button" aria-label={'Brush size '+l} aria-pressed={size===v} onClick={()=>setSize(v)} style={{width:34,height:34,borderRadius:'50%',border:size===v?'2px solid #602840':'1px solid #c9bfc4',background:size===v?'#FBF4F7':'#fff',cursor:'pointer',display:'inline-flex',alignItems:'center',justifyContent:'center',padding:0}}><span style={{width:d,height:d,borderRadius:'50%',background:tool==='eraser'?'#bbb':color,display:'block'}}/></button>)}</span>}<button type="button" onClick={undo} aria-label="Undo" style={{...btn,padding:'7px 12px',minHeight:38,fontSize:13,background:'#fff',color:'#602840',border:'1px solid #602840',opacity:past.length?1:.45}}>↶ Undo</button><button type="button" onClick={redo} aria-label="Redo" style={{...btn,padding:'7px 12px',minHeight:38,fontSize:13,background:'#fff',color:'#602840',border:'1px solid #602840',opacity:future.length?1:.45}}>↷ Redo</button><button type="button" onClick={continueWithProduct} disabled={sendingToProduct||opening||saving} style={{...btn,padding:'7px 14px',minHeight:38,fontSize:14,background:'#477D6A'}}>{sendingToProduct?'Preparing…':'🎁 Put it on a gift'}</button></div><div style={{display:'flex',justifyContent:'center',gap:7,flexWrap:'wrap',marginTop:9}}>{palette.map(p=><button type="button" key={p} title={colorNames[p]??p} aria-label={'Choose color '+(colorNames[p]??p)} aria-pressed={color===p} onClick={()=>{setColor(p);setTool(t=>t==='brush'?'brush':'fill');}} style={{width:32,height:32,background:p,border:color===p?'3px solid #602840':'1px solid #a9a09a',borderRadius:6,cursor:'pointer',outline:color===p?'2px solid #eee4dc':'none'}}/>)}<label title="Pick any color" style={{display:'inline-flex',alignItems:'center',gap:6,fontSize:13,fontWeight:700,color:'#602840',border:'1px solid #a9a09a',borderRadius:18,padding:'3px 10px 3px 4px',cursor:'pointer'}}><input type="color" value={/^#[0-9a-f]{6}$/i.test(color)?color:'#652C46'} onChange={e=>{setColor(e.target.value.toUpperCase());setTool(t=>t==='brush'?'brush':'fill');}} aria-label="More colors" style={{width:26,height:26,border:'none',padding:0,background:'none',cursor:'pointer'}}/>More colors</label></div><p style={{textAlign:'center',fontSize:12,margin:'6px 0 0'}}>Color: <strong>{colorNames[color.toUpperCase()]??color.toUpperCase()}</strong> · Choose a color, then tap inside a white area of the picture. More tools are below on phones or to the left on computers.</p></div>}{!designSrc&&<div onDragOver={e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();e.dataTransfer.dropEffect='copy';setDraggingFile(true);}}} onDragLeave={()=>setDraggingFile(false)} onDrop={e=>{e.preventDefault();setDraggingFile(false);const f=e.dataTransfer.files[0];if(f)uploadPhoto(f);}} style={{display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'center',gap:8,padding:'2px 6px',margin:'0 auto 6px',width:'fit-content',maxWidth:'100%',boxSizing:'border-box',border:'1px dashed '+(draggingFile?'#602840':'transparent'),borderRadius:8,background:draggingFile?'#EADCE5':'transparent'}}><button type="button" style={{...btn,padding:"6px 12px",minHeight:36,fontSize:14,borderRadius:8}} disabled={opening} onClick={()=>file.current?.click()}> Upload Image</button><span style={{fontSize:12}}>or drag and drop here</span></div>}<div className="novea-canvas-area"><div className="novea-canvas-frame" style={{width:`min(100%, calc((100dvh - 200px) * ${W/H} + 12px))`,padding:6,boxSizing:'border-box',background:'#E6E1DD',borderRadius:12}}><div ref={stage} style={{position:'relative',width:'100%',aspectRatio:`${W} / ${H}`,background:transparent?'repeating-conic-gradient(#e9e7e4 0% 25%, #faf9f7 0% 50%) 0 0 / 40px 40px':bg,overflow:'hidden',touchAction:'none'}} onPointerDown={()=>{if(tool==='select')setSelected(null);}}>{backImage&&<img src={backImage} alt="Background artwork" draggable={false} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',pointerEvents:'none'}}/>}{items.map(i=><div key={i.id} onPointerDown={e=>begin(e,i,'move')} onPointerMove={move} onPointerUp={()=>gesture.current=null} onPointerCancel={()=>gesture.current=null} onLostPointerCapture={()=>gesture.current=null} style={{position:'absolute',left:`${i.x/W*100}%`,top:`${i.y/H*100}%`,width:`${i.w/W*100}%`,height:`${i.h/H*100}%`,transform:`translate(-50%,-50%) rotate(${i.angle}deg)`,touchAction:'none',cursor:i.locked?'default':'move',outline:selected===i.id?'2px solid #602840':'none',boxShadow:selected===i.id?'0 0 0 4px white':'none',zIndex:i.background?1:3,pointerEvents:tool==='select'?'auto':'none'}}>{i.kind==='photo'?<img src={i.src} alt="Uploaded artwork" draggable={false} style={{width:'100%',height:'100%',display:'block',pointerEvents:'none',transform:`scale(${i.flipX?-1:1},${i.flipY?-1:1})`}}/>:<div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:i.align==='left'?'flex-start':i.align==='right'?'flex-end':'center',boxSizing:'border-box',paddingInline:4*stageWidth/W,fontFamily:i.font,fontWeight:i.bold?'bold':'normal',fontStyle:i.italic?'italic':'normal',fontSize:i.h*.8*stageWidth/W,color:i.color,WebkitTextStroke:i.outline?`${1.5*stageWidth/W}px ${i.color.toLowerCase()==='#000000'?'white':'black'}`:undefined,textShadow:i.shadow?`${4*stageWidth/W}px ${4*stageWidth/W}px ${5*stageWidth/W}px rgba(0,0,0,.55)`:undefined,whiteSpace:'nowrap',overflow:'hidden',pointerEvents:'none'}}>{i.text}</div>}{selected===i.id&&!i.locked&&<>{[[0,0],[100,0],[0,100],[100,100]].map(([x,y])=><div key={`${x}-${y}`} onPointerDown={e=>begin(e,i,'resize')} style={{position:'absolute',left:`${x}%`,top:`${y}%`,width:18,height:18,transform:'translate(-50%,-50%)',background:'white',border:'2px solid #602840',borderRadius:3,cursor:'nwse-resize',touchAction:'none'}}/>)}<div onPointerDown={e=>begin(e,i,'rotate')} style={{position:'absolute',left:'50%',top:-28,transform:'translateX(-50%)',width:20,height:20,borderRadius:'50%',background:'white',border:'2px solid #602840',cursor:'grab',touchAction:'none'}}/></>}</div>)}<canvas ref={canvas} width={W} height={H} onPointerDown={drawStart} onPointerMove={drawMove} onPointerUp={()=>{stroke.current=null;setDraftVersion(v=>v+1);}} onPointerCancel={()=>{stroke.current=null;setDraftVersion(v=>v+1);}} onLostPointerCapture={()=>{stroke.current=null;setDraftVersion(v=>v+1);}} style={{position:'absolute',inset:0,width:'100%',height:'100%',zIndex:2,pointerEvents:tool==='select'?'none':'auto',touchAction:'none'}}/><div style={{position:'absolute',inset:0,zIndex:2,pointerEvents:'none'}}>{/* drawing layer is raised during drawing */}</div></div></div></div><div style={{display:'flex',flexWrap:'wrap',gap:8,justifyContent:'center',marginTop:16}}><button style={btn} disabled={!past.length} onClick={undo}>Undo</button><button style={btn} disabled={!future.length} onClick={redo}>Redo</button><button style={btn} onClick={()=>{if(!window.confirm(designSrc?'Clear your coloring? The original outline picture will remain.':'Clear everything on the canvas?'))return;checkpoint();const ctx=canvas.current?.getContext('2d');ctx?.clearRect(0,0,W,H);if(!designSrc){setItems([]);setSelected(null);}setDraftVersion(v=>v+1);setMessage(designSrc?'Colors cleared. Your original picture is still here.':'Canvas cleared.');}}>{designSrc?'Clear Colors':'Clear Canvas'}</button><button style={{...btn,background:'#477D6A'}} onClick={download}>Download My Artwork</button></div><div style={{display:'flex',flexWrap:'wrap',gap:8,justifyContent:'center',alignItems:'center',marginTop:16}}><input aria-label="Design name" placeholder="Untitled Design" maxLength={120} value={designTitle} onChange={e=>setDesignTitle(e.target.value)} style={{padding:12,border:'1px solid #D6C7BC',borderRadius:8,maxWidth:'100%'}}/><button style={btn} disabled={saving||opening} onClick={saveDesign}>{saving?'Saving…':opening?'Opening…':'Save My Design'}</button><Link href="/my-designs?from=design" target="_blank" rel="noopener noreferrer" style={{...btn,textDecoration:'none'}}>My Designs</Link></div><p role="status">{message}</p>{needsLogin&&<p><Link href="/my-designs?from=design" target="_blank" rel="noopener noreferrer">Sign in or create an account</Link></p>}<p style={{textAlign:'center'}}>Save your editable design to your account or download a copy before leaving.</p></section></div><section className="novea-keepsake" style={{background:'#F4F2F0',padding:25,borderRadius:16,marginTop:25,textAlign:'center'}}><h2>Put Your Colored Artwork on a Product</h2><p>Color for free, then choose a NOVÉA ornament, coaster, magnet, keychain, mouse pad or another personalized item. Your finished art travels with you to the product editor.</p><button type="button" style={{...btn,background:'#477D6A',padding:'14px 24px'}} disabled={sendingToProduct||opening||saving} onClick={continueWithProduct}>{sendingToProduct?'Preparing artwork…':'Use My Artwork on a Product '}</button><p style={{fontSize:14}}>Coloring is always free. Only pay if you order a gift. Your artwork stays editable here until you leave.</p></section></div><style>{`
 @import url('https://fonts.googleapis.com/css2?family=Allura&family=Dancing+Script:wght@400;700&family=Great+Vibes&family=Pacifico&family=Sacramento&display=swap');
 @media(min-width:1000px){.novea-tools{flex:0 1 350px!important;padding:18px!important;position:sticky;top:12px;max-height:calc(100vh - 24px);overflow-y:auto;overscroll-behavior-y:contain;scrollbar-gutter:stable;} .novea-tools button{min-height:36px!important;padding:8px 10px!important;font-size:14px!important;} .novea-tools button[aria-label^="#"]{height:34px!important;} .novea-tools details{padding:8px 0!important;} .novea-tools summary{font-size:16px!important;} }

 .novea-editor-heading{padding:8px 12px!important;} .novea-editor-heading p{margin:4px 0;} .novea-editor-heading h1{margin:6px 0;} .novea-canvas-area{width:100%;}
 .novea-canvas-frame{margin-inline:auto;}
 @media(min-width:1000px){.novea-editor .novea-tools{flex:0 0 300px!important;}.novea-editor .novea-workspace{flex:1 1 0!important;}}
 @media(max-width:700px){.novea-canvas-frame{width:100%!important;}}
 .novea-tools details { border-bottom:1px solid #E6E1DD; padding:12px 0; }
.novea-tools summary { font-weight:700; font-size:18px; cursor:pointer; margin-bottom:12px; }
.novea-actions { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin-top:12px; }
@media(min-width:1000px){.novea-workspace{position:sticky;top:12px;}}
@media(max-width:700px){.novea-workspace{order:-1;flex-basis:100%!important;} .novea-tools{padding:16px!important;} }
.novea-tools h3 { font-size: 19px; margin: 24px 0 12px; }
.novea-tools h3:first-child { margin-top: 0; }
.novea-tools label { font-size: 15px; line-height: 1.6; }
.novea-tools input[type="range"] { width: 100%; accent-color: #602840; min-height: 30px; display: block; }
.novea-tools input[type="color"] { width: 48px; height: 36px; vertical-align: middle; cursor: pointer; }
.novea-tools input:not([type]), .novea-tools select { box-sizing: border-box; max-width: 100%; border: 1px solid #D6C7BC; border-radius: 8px; padding: 12px; font: inherit; color: #602840; background: white; }
.novea-tools button { overflow-wrap: anywhere; }
.novea-tools button:focus-visible { outline: 3px solid #BFD3E3; outline-offset: 2px; }
`}</style></main>;
}
