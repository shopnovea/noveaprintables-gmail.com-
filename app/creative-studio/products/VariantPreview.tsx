"use client";

// Selection-specific illustrations. Supplier photos often illustrate a different
// variant and are kept separately; do not represent these as actual mockups.
type Props = {category:string; name:string; option:string};
const neutral="#f8f3ed";
const approximateFabricColors: Record<string,string> = {"Sand": "#d5c3a5", "White": "#ffffff", "Black": "#222222", "Natural": "#e8dfc9", "Navy": "#28354e", "Red": "#b92d36", "Royal": "#3156a2", "Sport Grey": "#b7b7b7", "Ash": "#dedede", "Charcoal": "#55565a", "Light Blue": "#a8c9e5", "Light Pink": "#efc6d1", "Soft Cream": "#f0e4ca", "Forest Green": "#344d3b", "Maroon": "#70323e", "Military Green": "#646b49", "Athletic Heather": "#b5b5b5", "Dark Grey": "#555555", "Solid Black Blend": "#222222", "Aqua": "#36a9bd", "Army": "#575d42", "Asphalt": "#505457", "Autumn": "#b45b36", "Azalea": "#e76b9c", "Baby Blue": "#b6d8ed", "Berry": "#a83e72", "Black Heather": "#393939", "Brown": "#654838", "Cardinal": "#932d40", "Cardinal Red": "#9b253b", "Carolina Blue": "#83add5", "Charity Pink": "#ed81b1", "Coral Silk": "#f58283", "Dark Chocolate": "#49332c", "Dark Grey Heather": "#55565a", "Dark Heather": "#55585b", "Deep Heather": "#777779", "Forest": "#304d3c", "Gold": "#f3b923", "Graphite Heather": "#66686b", "Heather Aqua": "#68b9c0", "Heather Clay": "#b98570", "Heather Columbia Blue": "#83b4d4", "Heather Green": "#719b75", "Heather Ice Blue": "#b8d6e0", "Heather Kelly": "#55a16d", "Heather Mauve": "#b58b94", "Heather Mint": "#a6d9c3", "Heather Navy": "#414f68", "Heather Olive": "#83866b", "Heather Peach": "#edb39e", "Heather Red": "#c45e63", "Heather Team Purple": "#806b9d", "Heather True Royal": "#5378b6", "Heliconia": "#d52d83", "Ice Grey": "#d5d5d3", "Irish Green": "#24994e", "Kelly": "#249b56", "Kiwi": "#9dc34d", "Leaf": "#648c43", "Olive": "#77794b", "Orange": "#ed792b", "Pink": "#ec8cb5", "Purple": "#67448b", "Sapphire": "#168ac0", "Silver": "#c4c6c8", "Soft Pink": "#f4cbd6", "Steel Blue": "#63869d", "Team Purple": "#573e82", "Tropical Blue": "#008cb4", "True Royal": "#315ab1", "Turf Green": "#438849", "Turquoise": "#32b9c1", "Yellow": "#f5d34b", "Yellow Haze": "#f4e7a0"};
const specialToteColors:Record<string,string> = {
  "Deep Black":"#252525","Deep Red":"#a62b35",
  "River Blue Navy":"#29384c","Storm Grey":"#77797c",
  "True Royal":"#315ab1","Natural":"#e8dfc9",
  "Natural/ Black":"#252525","Natural/ Navy":"#28354e",
  "Natural/ True Royal":"#315ab1"
};
function shapeFromOption(name:string, option:string):string {
  const s=(name+" "+option).toLowerCase();
  if(/car coaster/i.test(name))return "round";
  if(/snowflake/.test(s))return "snowflake";
  if(/christmas stocking/.test(s))return "stocking";
  if(/\bheart\b/.test(s))return "heart";
  if(/\bstar\b/.test(s))return "star";
  if(/\boval\b/.test(s))return "oval";
  if(/\btree\b/.test(s))return "tree";
  if(/\bbell\b/.test(s))return "bell";
  if(/\brectangle\b/.test(s))return "rectangle";
  if(/\bsquare\b/.test(s))return "square";
  if(/\bcircle\b|\bround\b/.test(s))return "round";
  if(/die-cut|custom shape/i.test(name))return "custom";
  return "square";
}
function points(count:number,outer:number,inner:number):string {
  const values:string[]=[];
  for(let i=0;i<count*2;i++){
    const angle=-Math.PI/2+i*Math.PI/count;
    const r=i%2?inner:outer;
    values.push((150+Math.cos(angle)*r).toFixed(1)+","+(133+Math.sin(angle)*r).toFixed(1));
  }
  return values.join(" ");
}
function VariantShape({shape,fill,stroke="#b6aba4"}:{shape:string;fill:string;stroke?:string}){
  const common={fill,stroke,strokeWidth:2,strokeLinejoin:"round" as const};
  if(shape==="round")return <circle cx="150" cy="136" r="76" {...common}/>;
  if(shape==="oval")return <ellipse cx="150" cy="136" rx="63" ry="85" {...common}/>;
  if(shape==="square")return <rect x="81" y="67" width="138" height="138" rx="9" {...common}/>;
  if(shape==="rectangle")return <rect x="70" y="88" width="160" height="108" rx="9" {...common}/>;
  if(shape==="heart")return <path d="M150 207 C131 189 77 157 75 116 C73 77 120 60 150 94 C180 60 227 77 225 116 C223 157 169 189 150 207 Z" {...common}/>;
  if(shape==="star" || shape==="snowflake")return <polygon points={shape==="star"?points(5,85,40):points(6,86,25)} {...common}/>;
  if(shape==="tree")return <path d="M150 49 L112 112 H128 L91 165 H118 L104 192 H196 L182 165 H209 L172 112 H188 Z" {...common}/>;
  if(shape==="bell")return <path d="M150 61 C120 61 114 89 114 108 L109 170 L87 190 H213 L191 170 L186 108 C186 89 180 61 150 61 Z" {...common}/>;
  if(shape==="stocking")return <path d="M112 60 H175 L169 125 C169 151 195 151 216 161 C247 181 224 216 187 216 H122 C93 216 81 180 103 163 L121 149 Z" {...common}/>;
  // A neutral irregular outline for die-cut items. The cut line is illustrative.
  return <path d="M109 64 Q148 50 167 76 L204 73 Q232 99 211 135 Q236 180 194 195 L163 219 Q111 220 99 185 Q58 162 81 123 Q66 80 109 64 Z" {...common}/>;
}
function rgbColor(color:string):string {
  return approximateFabricColors[color] || specialToteColors[color] ||
    (color.toLowerCase().includes("navy")?"#28354e":
     color.toLowerCase().includes("black")?"#252525":
     color.toLowerCase().includes("blue")?"#6da8d2":
     color.toLowerCase().includes("red")?"#bf4951":
     color.toLowerCase().includes("grey") || color.toLowerCase().includes("gray")?"#8c9297":
     color.toLowerCase().includes("white")?"#f9f9f9":
     color.toLowerCase().includes("natural")?"#e8dfc9":"#ece3d6");
}
function sizeScale(option:string, category:string):number{
  if(category==="T-Shirts")return 1; // size labels below are exact, silhouette not to scale
  const m=option.match(/(\d+(?:\.\d+)?)\s*(?:"|″|inches)/i);
  if(!m)return 1;
  const n=Number(m[1]);
  if(n<=2.5)return .79;
  if(n<=3.5)return .88;
  if(n<=4)return .96;
  return 1.04;
}
function optionParts(category:string,name:string,option:string){
  let color="";
  let trim="";
  if(category==="T-Shirts")color=option.split(" / ").slice(1).join(" / ").trim();
  else if(category==="Tote Bags"){
    if(option.startsWith("One size / ")){
      color=option.slice("One size / ".length).trim();
      if(color.startsWith("Natural/ ")) {trim=color.slice("Natural/ ".length);color="Natural";}
    }else color=option.split(" / ")[0].trim();
  }
  const size=option.match(/(?:\d+(?:\.\d+)?\s*[×x]\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:"|″|inches))/i)?.[0]||"";
  const count=category==="Puzzles"?Number(option.match(/^\d+/)?.[0]||0):
    category==="Ornaments"&&/glass/i.test(name)?Number(option.match(/^\d+/)?.[0]||1):
    Number(option.match(/(?:\/\s*|^)(\d+)\s*(?:pcs?|pieces?)/i)?.[1]||1);
  return {color,trim,size,count,shape:shapeFromOption(name,option)};
}
export default function VariantPreview({category,name,option}:Props){
  const {color,trim,size,count,shape}=optionParts(category,name,option);
  const isShirt=category==="T-Shirts";
  const isTote=category==="Tote Bags";
  const isOrnament=category==="Ornaments";
  const isKeychain=category==="Keychains";
  const isCoaster=category==="Coasters";
  const isMagnet=category==="Magnets";
  const isSticker=category==="Stickers";
  const isPuzzle=category==="Puzzles";
  const isMouse=category==="Mouse Pads";
  const isWood=/wooden/i.test(name);
  const isGlass=/glass/i.test(name);
  const isAcrylic=/acrylic/i.test(name);
  const isMetal=/aluminum|steel|metal/i.test(name);
  const isPorcelain=/ceramic|porcelain/i.test(name);
  const fill=isWood?"#cda87a":isGlass||isAcrylic?"#e2ecf0":isMetal?"#d8dce0":
    isPorcelain?"#fafafa":isSticker?"#ffffff":isCoaster?"#f1e6d9":"#f7f5f2";
  const scale=sizeScale(option,category);
  const dimensions=option.match(/(\d+(?:\.\d+)?)\s*(?:["″])?\s*[×x]\s*(\d+(?:\.\d+)?)/i);
  const aspect=dimensions?Number(dimensions[1])/Number(dimensions[2]):1;
  const stretchX=(category==="Magnets"||category==="Stickers")?Math.min(1.22,Math.max(.83,Math.pow(aspect,.35))):1;
  const stretchY=(category==="Magnets"||category==="Stickers")?Math.min(1.22,Math.max(.83,Math.pow(1/aspect,.35))):1;
  const garmentSize=category==="T-Shirts"?option.split(" / ")[0]:"";
  const stickerTransparent=isSticker&&/transparent/i.test(option);
  const shirtColor=rgbColor(color||"White");
  const toteColor=rgbColor(color||"Natural");
  const toteTrim=rgbColor(trim||color||"Natural");
  const isV=/v-neck/i.test(name);
  const vertical=isPuzzle&&/vertical/i.test(option);
  const gridLines=count>=1000?6:count>=500?5:count>=250?4:3;
  const needsShape=isOrnament||isKeychain||isCoaster||isMagnet||isSticker;
  return <div aria-label={name+" — selected variation: "+option+" (illustrative preview)"}
    style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",background:neutral,overflow:"hidden",padding:"8px 10px"}}>
    <svg viewBox="0 0 300 240" aria-hidden="true" style={{display:"block",width:"100%",maxWidth:310,flex:"1 1 auto",minHeight:0}}>
      {isShirt&&<g style={{filter:"drop-shadow(0 5px 3px #0002)"}}>
        <path d={isV?
          "M101 36 L49 56 L17 105 L67 135 L83 109 L83 215 H217 V109 L233 135 L283 105 L251 56 L199 36 L150 86 Z":
          "M101 36 L49 56 L17 105 L67 135 L83 109 L83 215 H217 V109 L233 135 L283 105 L251 56 L199 36 Q150 92 101 36 Z"}
          fill={shirtColor} stroke="#8d8888" strokeWidth="2" strokeLinejoin="round"/>
        <path d={isV?"M126 45 L150 86 L174 45":"M123 52 Q150 79 177 52"} fill="none" stroke="#8d8888" strokeWidth="2"/>
        <path d="M84 110 L84 206 M216 110 L216 206" stroke="#fff" strokeOpacity=".25" strokeWidth="2"/>
      </g>}
      {isTote&&<g style={{filter:"drop-shadow(0 5px 3px #0002)"}}>
        <path d="M102 89 V67 Q102 12 150 12 Q198 12 198 67 V89" stroke={toteTrim} strokeWidth="14" fill="none"/>
        <path d={/large/i.test(name)?"M56 86 H244 L233 217 H67 Z":/medium/i.test(name)?"M72 91 H228 L216 215 H84 Z":"M63 85 H237 L224 217 H76 Z"}
          fill={toteColor} stroke="#978979" strokeWidth="2"/>
        {(trim||/medium|large/i.test(name))&&<>
          <path d="M81 178 H219 L224 217 H76 Z" fill={toteTrim} opacity=".85"/>
          <path d="M98 86 V177 M202 86 V177" stroke={toteTrim} strokeWidth="10"/>
        </>}
        <path d="M112 118 H188 V174 H112 Z" fill="#fff" fillOpacity=".12" stroke="#fff" strokeOpacity=".35"/>
      </g>}
      {isPuzzle&&<g style={{filter:"drop-shadow(0 5px 3px #0002)"}}>
        <rect x={vertical?91:55} y={vertical?23:52} width={vertical?118:190} height={vertical?197:144}
          rx="4" fill="#e9d4c6" stroke="#826d6c" strokeWidth="2"/>
        {Array.from({length:gridLines-1},(_,i)=><line key={"h"+i}
          x1={vertical?91:55} x2={vertical?209:245}
          y1={(vertical?23:52)+(i+1)*(vertical?197:144)/gridLines}
          y2={(vertical?23:52)+(i+1)*(vertical?197:144)/gridLines} stroke="#fff" strokeWidth="2" strokeDasharray="11 3 7"/>)}
        {Array.from({length:gridLines-1},(_,i)=><line key={"v"+i}
          y1={vertical?23:52} y2={vertical?220:196}
          x1={(vertical?91:55)+(i+1)*(vertical?118:190)/gridLines}
          x2={(vertical?91:55)+(i+1)*(vertical?118:190)/gridLines} stroke="#fff" strokeWidth="2" strokeDasharray="7 3 11"/>)}
        <text x="150" y="135" fontSize="25" fill="#652c46" textAnchor="middle" fontWeight="bold">{count}</text>
        <text x="150" y="152" fontSize="12" fill="#652c46" textAnchor="middle">pieces</text>
      </g>}
      {isMouse&&<g style={{filter:"drop-shadow(0 5px 3px #0002)"}}>
        <rect x="39" y="53" width="222" height="139" rx="13" fill="#ced9e1" stroke="#7e8892" strokeWidth="4"/>
        <path d="M46 177 H254" stroke="#888" strokeWidth="3"/>
        <path d="M65 78 H235 V161 H65 Z" fill="white" opacity=".35"/>
      </g>}
      {needsShape&&<g transform={"translate(150 136) scale("+scale+") translate(-150 -136)"}
        style={{filter:"drop-shadow(0 5px 3px #0003)"}}>
        {(isOrnament||isKeychain)&&<>
          {isOrnament?<path d="M151 66 C135 28 158 12 172 36 C184 55 166 69 150 67" stroke="#b38c42" strokeWidth="4" fill="none"/>:
            <><circle cx="151" cy="39" r="22" stroke="#9da0a4" strokeWidth="8" fill="none"/><path d="M151 63 V82" stroke="#9da0a4" strokeWidth="6"/></>}
        </>}
        {isSticker&&<g>
          <rect x="63" y="50" width="174" height="176" rx="8" fill="#e4e0dd"/>
          {Array.from({length:8},(_,i)=>Array.from({length:8},(_,j)=>(i+j)%2===0?
            <rect key={i+"-"+j} x={63+i*21.75} y={50+j*22} width="21.75" height="22" fill="#cdd1d6"/>:null))}
        </g>}
        <g transform={"translate(150 136) scale("+stretchX+" "+stretchY+") translate(-150 -136)"}>
          <VariantShape shape={shape} fill={stickerTransparent?"#ffffff88":fill}
            stroke={isMetal?"#afb5ba":isWood?"#8f6d4d":"#bcb4ad"}/>
        </g>
        {(isOrnament||isKeychain)&&<circle cx="150" cy="75" r="4" fill="#a79a8d"/>}
        {isCoaster&&<path d="M93 184 Q150 215 206 184" fill="none" stroke="#aa8f79" strokeWidth="4" opacity=".4"/>}
        {isSticker&&<text x="150" y="146" textAnchor="middle" fill="#ad7c8d" fontSize="42">✦</text>}
        {isMagnet&&<circle cx="150" cy="132" r="29" stroke="#93a8bc" strokeWidth="3" fill="none" opacity=".75"/>}
      </g>}
      {!isShirt&&!isTote&&!isPuzzle&&!isMouse&&!needsShape&&<g>
        <rect x="77" y="60" width="146" height="136" rx="14" fill="#f5e4dd" stroke="#bea5aa" strokeWidth="2"/>
        <text x="150" y="143" textAnchor="middle" fontSize="52" fill="#876776">✦</text>
      </g>}
      {(count>1&&!isPuzzle || garmentSize) && <g>
        <rect x="229" y="12" width="59" height="30" rx="15" fill="#652c46" />
        <text x="258.5" y="32" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="bold">
          {garmentSize || "×"+count}
        </text>
      </g>}
    </svg>
    <div style={{flex:"0 0 auto",fontSize:12,fontWeight:700,lineHeight:1.35,color:"#652c46",textAlign:"center",padding:"2px 4px 0",maxWidth:"100%"}}>
      {option}
    </div>
    <div style={{fontSize:10,color:"#7b6e68",marginTop:2}}>Illustrative selection · not a supplier mockup</div>
  </div>;
}
