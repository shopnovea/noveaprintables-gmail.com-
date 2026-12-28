"use client";
import {useState} from "react";
import {colorNameRgb as keywordRgb} from "../../../lib/color-names";
import {approximateFabricColors,extraCanvasColors} from "./productSelectionColor";
/** Store-known swatch hex first, then the general color-name list. */
function colorNameRgb(name:string):[number,number,number]|null{
  const hex=approximateFabricColors[name]??extraCanvasColors[name];
  if(hex&&/^#[0-9a-f]{6}$/i.test(hex))return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)) as [number,number,number];
  return keywordRgb(name);
}
/**
 * Shows a product's options as separate, simple choices (Size, Color, Style…)
 * instead of one long "S / Black, S / White, M / Black…" list. Each choice
 * still resolves to one exact supplier option id; nothing about pricing,
 * checkout or the option list itself changes.
 */
type Row={id:string;label:string};
const SIZE_ORDER=["XXS","XS","S","M","L","XL","2XL","XXL","3XL","XXXL","4XL","5XL","6XL"];
const SIZE_RE=/^(?:XXS|XS|S|M|L|XL|XXL|XXXL|[2-6]XL|one size|small|medium|large|x-?large|youth.*|toddler.*|newborn|nb|\d+T|\d+\s*-\s*\d+\s*(?:m|mo|months|y|yrs)|\d+(?:\.\d+)?\s*(?:oz|ml|l|in|inch|inches|cm|mm|"|″|')(?:\b|$).*|\d+(?:\.\d+)?\s*["″]?\s*[x×]\s*\d+.*|\d+\s*(?:pcs?|pieces?|pack|ct)\b.*)$/i;
const COLOR_WORDS=/\b(?:black|white|navy|blue|red|green|grey|gray|heather|pink|purple|yellow|orange|brown|maroon|burgundy|olive|tan|beige|cream|natural|ivory|sand|charcoal|silver|gold|rose|teal|aqua|mint|lavender|coral|khaki|forest|royal|cardinal|sport|ash|military|lime|peach|mauve|berry|denim|clear|transparent|wood|walnut|oak|bamboo|kelly|irish|daisy|sapphire|azalea|cornsilk|orchid|violet|turquoise|indigo|slate|stone|bone|camel|chocolate|espresso|wine|plum|sky|light|dark|solid|vintage|frost|smoke|graphite|steel|fuchsia|magenta|salmon|mustard|cranberry|pine|hunter|jade|emerald|ruby|caramel)\b/i;
// Owner 12/25: ornament shapes (Round, Heart, Star, Snowflake…) were read as
// colors and shown as colored dots, so shoppers couldn't pick a heart.
const SHAPE_WORDS=/^(?:round|circle|circular|heart|star|snowflake|oval|square|rectangle|rectangular|bell|tree|christmas tree|stocking|christmas stocking|hexagon|octagon|diamond|teardrop|bone|paw|cross|house|moon|angel|ornament|triangle|arch|cloud)(?:\s*shape)?(?:\b.*)?$/i;
function nameColumn(values:string[]):"Size"|"Color"|"Style"|"Quantity"|"Shape"{
  const n=values.length||1;
  if(values.filter(v=>SHAPE_WORDS.test(v.trim())).length/n>=0.5)return "Shape";
  if(values.filter(v=>/^\d+\s*(?:pcs?|pieces?|pack|ct)\b/i.test(v.trim())).length/n>=0.6)return "Quantity";
  if(values.filter(v=>SIZE_RE.test(v.trim())).length/n>=0.6)return "Size";
  if(values.filter(v=>COLOR_WORDS.test(v)||colorNameRgb(v)).length/n>=0.6)return "Color";
  return "Style";
}
const collator=new Intl.Collator("en-US",{numeric:true,sensitivity:"base"});
function sortValues(kind:string,values:string[]){
  return [...values].sort((a,b)=>{
    if(kind==="Size"){
      const ia=SIZE_ORDER.indexOf(a.toUpperCase()),ib=SIZE_ORDER.indexOf(b.toUpperCase());
      if(ia>=0&&ib>=0)return ia-ib;
      if(ia>=0)return -1;if(ib>=0)return 1;
    }
    if(kind==="Color"){
      // White first (the usual choice for printing), then A–Z.
      const w=(x:string)=>/^white$/i.test(x.trim())?0:/^white\b/i.test(x.trim())?1:2;
      if(w(a)!==w(b))return w(a)-w(b);
    }
    return collator.compare(a,b);
  });
}
export function splitOptionColumns(rows:Row[]){
  const parts=rows.map(r=>r.label.split(" / ").map(x=>x.trim()));
  const width=parts[0]?.length??0;
  if(width<2||parts.some(p=>p.length!==width))return null;
  const used=new Map<string,number>();
  const names=Array.from({length:width},(_,i)=>{
    const base=nameColumn([...new Set(parts.map(p=>p[i]))]);
    const count=(used.get(base)??0)+1;used.set(base,count);
    return count>1?(base==="Style"?"Option":base+" "+count):base;
  });
  return {parts,names};
}
// A small dot in the chosen color, so shoppers see the real color even when
// no photo of that exact color exists.
function Swatch({color}:{color:string}){
  const rgb=colorNameRgb(color);
  if(!rgb)return null;
  return <span title={color} aria-hidden="true" style={{display:"inline-block",width:14,height:14,borderRadius:"50%",
    marginLeft:8,verticalAlign:"-2px",background:"rgb("+rgb.join(",")+")",border:"1px solid #00000033"}}/>;
}
const selectStyle:React.CSSProperties={display:"block",width:"100%",marginTop:4,padding:9,
  fontSize:15,border:"1px solid #c9bfc4",borderRadius:8,background:"white",color:"#333"};
/** One-column options (e.g. socks: S / M / L): "Size" when they are all
 * sizes, so a size-only product isn't shown one identical photo per size. */
export function singleColumnKind(labels:string[]){
  return nameColumn(labels.map(l=>l.trim()));
}
/** Store-style option choices (owner, 12/21: "like JCPenney"): colors as
 * circles, sizes and short styles as buttons. A choice that doesn't come
 * with the shopper's other picks is greyed and crossed out; tapping it still
 * works and switches the other picks to ones that do. Long lists or long
 * labels stay a dropdown so a card never turns into a wall of buttons. */
const MAX_BUTTONS=16,MAX_LABEL=22,COLORS_FIRST=12;
function usesButtons(kind:string,values:string[]){
  if(kind==="Color")return true;
  // Owner 12/24: a long list of style buttons (e.g. 12 birthstones) made
  // cards uneven, so styles show as buttons only when there are a few.
  // Owner 12/28: long size lists (banners, posters, wall art) are a dropdown.
  // Clothing sizes (S, M, L, XL…) stay buttons; a few short sizes stay buttons.
  if(kind==="Size")return values.length<=4&&values.every(v=>v.length<=MAX_LABEL)||
    values.length<=MAX_BUTTONS&&values.every(v=>v.trim().length<=5);
  return values.length<=6&&values.every(v=>v.length<=MAX_LABEL);
}
function ChoiceGroup({name,values,current,fits,onPick}:{name:string;values:string[];current:string;
  fits:(v:string)=>boolean;onPick:(v:string)=>void}){
  const [more,setMore]=useState(false);
  const label=name.replace(/ \d+$/,"");
  const isColor=name.startsWith("Color");
  const curIndex=values.indexOf(current);
  const shown=isColor&&!more&&values.length>COLORS_FIRST
    ?(curIndex>=COLORS_FIRST?[...values.slice(0,COLORS_FIRST-1),current]:values.slice(0,COLORS_FIRST)):values;
  return <div role="radiogroup" aria-label={"Choose "+label.toLowerCase()} className="nov-choice">
    <div className="nov-choice-label">{label}: <b>{current}</b></div>
    <div className="nov-choice-row">
      {shown.map(v=>{const on=v===current,ok=fits(v);
        const rgb=isColor?colorNameRgb(v):null;
        const title=v+(ok?"":" (not with your other choices; tap to switch)");
        // A color name we don't know yet still gets a circle (never spelled
        // out); the "Color: …" line above shows its real name (owner, 12/21).
        return isColor
          ?<button key={v} type="button" role="radio" aria-checked={on} aria-label={title} title={title}
              onClick={()=>onPick(v)} className={"nov-dot"+(on?" nov-on":"")+(ok?"":" nov-off")}>
              <span style={{background:rgb?"rgb("+rgb.join(",")+")":"conic-gradient(#e57373,#ffd54f,#81c784,#64b5f6,#ba68c8,#e57373)"}}/></button>
          :<button key={v} type="button" role="radio" aria-checked={on} title={title}
              onClick={()=>onPick(v)} className={"nov-btn"+(on?" nov-on":"")+(ok?"":" nov-off")}>{v}</button>;
      })}
      {isColor&&values.length>COLORS_FIRST&&<button type="button" className="nov-more" onClick={()=>setMore(m=>!m)}>
        {more?"Fewer":"+"+(values.length-shown.length)+" more"}</button>}
    </div>
  </div>;
}
const choiceCss=`.nov-choice{display:flex;flex-direction:column;gap:6px;font-size:14px}
.nov-choice-label{color:#4D3A42}.nov-choice-label b{color:#2B1D23}
.nov-choice-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.nov-dot{width:34px;height:34px;border-radius:50%;padding:3px;border:2px solid transparent;background:#fff;cursor:pointer;position:relative}
.nov-dot span{display:block;width:100%;height:100%;border-radius:50%;border:1px solid #00000033}
.nov-dot.nov-on{border-color:#652C46}
.nov-btn{min-width:44px;min-height:38px;padding:6px 12px;border:1px solid #c9bfc4;border-radius:8px;background:#fff;color:#2B1D23;font-size:14px;cursor:pointer}
.nov-btn.nov-on{border:2px solid #652C46;color:#652C46;font-weight:700;background:#FBF4F7}
.nov-off{opacity:.38;background-image:linear-gradient(to top right,transparent calc(50% - 1px),#8a7a80 50%,transparent calc(50% + 1px))}
.nov-dot.nov-off span{opacity:.6}
.nov-more{border:0;background:none;color:#652C46;font-weight:700;text-decoration:underline;cursor:pointer;font-size:13px;min-height:34px}`;
export default function SplitOptionPicker({rows,value,onChange,fallbackLabel}:{
  rows:Row[];value:string;onChange:(id:string)=>void;fallbackLabel:string;
}){
  if(rows.length<2)return null;
  const split=splitOptionColumns(rows);
  if(!split){
    // One column: sizes small to large; colors as circles; short lists as buttons.
    const kind=singleColumnKind(rows.map(r=>r.label));
    const labels=[...new Set(rows.map(r=>r.label))];
    const ordered=kind==="Size"||kind==="Color"?sortValues(kind,labels):labels;
    const cur=rows.find(r=>r.id===value)?.label??ordered[0];
    if(usesButtons(kind,ordered))return <><style>{choiceCss}</style>
      <ChoiceGroup name={kind==="Size"||kind==="Color"||kind==="Shape"?kind:fallbackLabel} values={ordered} current={cur} fits={()=>true}
        onPick={v=>{const r=rows.find(x=>x.label===v);if(r)onChange(r.id);}}/></>;
    const orderedRows=ordered.flatMap(l=>rows.filter(r=>r.label===l));
    return <label style={{display:"block",fontWeight:600,fontSize:15}}>{kind==="Size"||kind==="Shape"?kind:fallbackLabel}
      <select value={value} onChange={e=>onChange(e.target.value)} style={selectStyle}>
        {orderedRows.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}
      </select></label>;
  }
  const {parts,names}=split;
  // Color first (what people look at), then Size, then anything else.
  const rankName=(n:string)=>n.startsWith("Color")?0:n.startsWith("Size")?1:2;
  const columnOrder=names.map((_,i)=>i).sort((a,b)=>rankName(names[a])-rankName(names[b])||a-b);
  const cur=Math.max(0,rows.findIndex(r=>r.id===value));
  const current=parts[cur];
  const pick=(col:number,val:string)=>{
    const want=current.map((v,i)=>i===col?val:v);
    // Exact match keeps the other choices; otherwise keep as many earlier
    // choices as possible, then the first option with the new value.
    let idx=parts.findIndex(p=>p.every((v,i)=>v===want[i]));
    for(let keep=names.length;idx<0&&keep>=0;keep--)
      idx=parts.findIndex(p=>p[col]===val&&p.every((v,i)=>i===col||i>=keep||v===want[i]));
    if(idx>=0)onChange(rows[idx].id);
  };
  return <div style={{display:"flex",flexDirection:"column",gap:12}}><style>{choiceCss}</style>
    {columnOrder.map(col=>{const name=names[col];
      const all=sortValues(name,[...new Set(parts.map(p=>p[col]))]);
      if(all.length<2)return null;
      // Values that exist together with the shopper's other choices.
      const fits=new Set(parts.filter(p=>p.every((v,i)=>i===col||v===current[i])).map(p=>p[col]));
      if(usesButtons(name.replace(/ \d+$/,""),all))
        return <ChoiceGroup key={name} name={name} values={all} current={current[col]} fits={v=>fits.has(v)} onPick={v=>pick(col,v)}/>;
      return <label key={name} style={{display:"block",fontWeight:600,fontSize:15}}>{name.replace(/ \d+$/,"")}
        {name.startsWith("Color")&&<Swatch color={current[col]}/>}
        <select aria-label={"Choose "+name.toLowerCase()} value={current[col]}
          onChange={e=>pick(col,e.target.value)} style={selectStyle}>
          {all.map(v=><option key={v} value={v}>{v}{fits.has(v)?"":" (not in "+current.filter((_,i)=>i!==col).join(" / ")+")"}</option>)}
        </select></label>;
    })}
  </div>;
}
