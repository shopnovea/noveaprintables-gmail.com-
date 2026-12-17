"use client";
import {colorNameRgb} from "../../../lib/color-names";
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
function nameColumn(values:string[]):"Size"|"Color"|"Style"|"Quantity"{
  const n=values.length||1;
  if(values.filter(v=>/^\d+\s*(?:pcs?|pieces?|pack|ct)\b/i.test(v.trim())).length/n>=0.6)return "Quantity";
  if(values.filter(v=>SIZE_RE.test(v.trim())).length/n>=0.6)return "Size";
  if(values.filter(v=>COLOR_WORDS.test(v)).length/n>=0.6)return "Color";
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
export default function SplitOptionPicker({rows,value,onChange,fallbackLabel}:{
  rows:Row[];value:string;onChange:(id:string)=>void;fallbackLabel:string;
}){
  if(rows.length<2)return null;
  const split=splitOptionColumns(rows);
  if(!split){
    // All sizes: label it "Size" and list small to large (S, M, L…).
    const kind=singleColumnKind(rows.map(r=>r.label));
    const ordered=kind==="Size"
      ?sortValues("Size",[...new Set(rows.map(r=>r.label))]).flatMap(l=>rows.filter(r=>r.label===l))
      :rows;
    return <label style={{display:"block",fontWeight:600,fontSize:15}}>{kind==="Size"?"Size":fallbackLabel}
      <select value={value} onChange={e=>onChange(e.target.value)} style={selectStyle}>
        {ordered.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}
      </select></label>;
  }
  const {parts,names}=split;
  // Always the same layout: Size (left), Color (right), then anything else.
  const rankName=(n:string)=>n.startsWith("Size")?0:n.startsWith("Color")?1:2;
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
  return <div style={{display:"grid",gridTemplateColumns:names.filter((_,i)=>new Set(parts.map(p=>p[i])).size>1).length>1?"1fr 1fr":"1fr",gap:8}}>
    {columnOrder.map(col=>{const name=names[col];
      const all=sortValues(name,[...new Set(parts.map(p=>p[col]))]);
      if(all.length<2)return null;
      // Values that exist together with the shopper's other choices.
      const fits=new Set(parts.filter(p=>p.every((v,i)=>i===col||v===current[i])).map(p=>p[col]));
      return <label key={name} style={{display:"block",fontWeight:600,fontSize:15}}>{name.replace(/ \d+$/,"")}
        {name.startsWith("Color")&&<Swatch color={current[col]}/>}
        <select aria-label={"Choose "+name.toLowerCase()} value={current[col]}
          onChange={e=>pick(col,e.target.value)} style={selectStyle}>
          {all.map(v=><option key={v} value={v}>{v}{fits.has(v)?"":" (not in "+current.filter((_,i)=>i!==col).join(" / ")+")"}</option>)}
        </select></label>;
    })}
  </div>;
}
