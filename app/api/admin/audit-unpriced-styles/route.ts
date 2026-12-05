import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { printifyRequest } from "../../../../lib/printify";
import { UNPRICED_STYLES } from "../../../../lib/keepsake-unpriced-styles";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const headers={"Cache-Control":"private, no-store"};
type Blueprint={id:number;title:string};
type Provider={id:number;title:string};
type V={id:number;placeholders?:Array<{position:string;width?:number;height?:number}>};
type VResponse=V[]|{variants?:V[]};
type Shipping={profiles?:Array<{variant_ids?:number[];countries?:string[];
  first_item?:{currency?:string;cost?:number}}>} ;
function variantsOf(v:VResponse){return Array.isArray(v)?v:Array.isArray(v.variants)?v.variants:[];}
const keywords:Record<string,string[]>={
  "MDF Square Coaster":["mdf","coaster"],
  "Corkwood Coaster Set":["corkwood","coaster"],
  "Hardboard Coasters with Cork Bottom (Set of 4)":["hardboard","coaster"],
  "Round Stainless Steel Keychain":["stainless","keychain"],
  "Acrylic Ornament with Ribbon":["acrylic","ornament"],
  "Aluminum Ornaments, 1pc":["aluminum","ornament"],
  "Ceramic Ornament, 1-Pack":["ceramic","ornament"],
  "Ceramic Ornament, 4 Shapes":["ceramic","ornament"],
  "Ceramic Ornaments, 1-Side Print":["ceramic","ornament"],
  "Porcelain Square Magnet":["porcelain","magnet"],
  "Die-Cut Magnet":["die-cut","magnet"],
  "Custom Shape Magnet":["custom shape","magnet"],
  "Large Cotton Canvas Tote":["cotton","canvas","tote"],
  "Medium Cotton Canvas Tote":["cotton","canvas","tote"],
};
function ranked(b:Blueprint,title:string){
  const low=b.title.toLowerCase(), terms=keywords[title]??title.toLowerCase().split(/[^a-z]+/).filter(w=>w.length>3);
  let score=0;
  for(const term of terms){if(low.includes(term))score+=term.length>6?6:4;}
  const family=/coaster/i.test(title)?/coaster/i:/keychain|keyring/i.test(title)?/key.?chain|key.?ring/i:
    /ornament/i.test(title)?/ornament/i:/tote/i.test(title)?/tote/i:/magnet/i;
  if(family.test(low))score+=10;
  return score;
}
export async function GET(request:Request){
  const owner=process.env.KEEPSAKE_OWNER_EMAIL?.trim().toLowerCase();
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token=request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if(!owner||!url||!anon||!token)
    return NextResponse.json({error:"Owner access is not configured."},{status:401,headers});
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error}=await auth.auth.getUser(token);
  if(error||!user?.email_confirmed_at||user.email?.trim().toLowerCase()!==owner)
    return NextResponse.json({error:"Owner authorization required."},{status:403,headers});
  const offset=Number(new URL(request.url).searchParams.get("offset")??0);
  if(!Number.isSafeInteger(offset)||offset<0||offset>=UNPRICED_STYLES.length||offset%2!==0)
    return NextResponse.json({error:"Invalid supplier audit batch."},{status:400,headers});
  try{
    const blueprints=await printifyRequest<Blueprint[]>("/catalog/blueprints.json");
    if(!Array.isArray(blueprints))throw new Error("Printify blueprint catalog unavailable.");
    const selected=UNPRICED_STYLES.slice(offset,offset+2);
    const output=[];
    for(const style of selected){
      const rankedBlueprints=blueprints.map(b=>({...b,rank:ranked(b,style.title)}))
        .filter(b=>b.rank>=10).sort((a,b)=>b.rank-a.rank||a.id-b.id).slice(0,3);
      const valid=[];
      let checked=0,errors=0;
      // Seek exact blueprint/provider/variant/print-area matches first. Check
      // shipping only AFTER a provider actually supports the editor variants.
      // Stop as soon as a fully matched US-shippable supplier is confirmed.
      let complete=false;
      for(const bp of rankedBlueprints){
        let providers:Provider[];
        try{
          providers=await printifyRequest<Provider[]>("/catalog/blueprints/"+bp.id+"/print_providers.json");
        }catch{errors++;continue;}
        if(!Array.isArray(providers)){errors++;continue;}
        for(const provider of providers.slice(0,3)){
          checked++;
          try{
            const base="/catalog/blueprints/"+bp.id+"/print_providers/"+provider.id;
            const variants=await printifyRequest<VResponse>(base+"/variants.json");
            const ids=new Map(variantsOf(variants).map(v=>[v.id,v]));
            const matched=style.variants.filter(w=>{
              const found=ids.get(w.id);
              return !!found && Array.isArray(found.placeholders) &&
                found.placeholders.some(area=>area.position===w.position&&
                  area.width===w.width&&area.height===w.height);
            });
            if(!matched.length)continue;
            const shipping=await printifyRequest<Shipping>(base+"/shipping.json");
            const profiles=Array.isArray(shipping.profiles)?shipping.profiles:[];
            const ships=new Set(profiles.filter(p=>p.countries?.includes("US")&&
              p.first_item?.currency==="USD"&&Number.isSafeInteger(p.first_item?.cost)&&
              (p.first_item?.cost??-1)>=0).flatMap(p=>p.variant_ids??[]));
            const covered=matched.filter(w=>ships.has(w.id));
            valid.push({blueprintId:bp.id,blueprint:bp.title,providerId:provider.id,
              provider:provider.title,variantsMatched:matched.length,usShippable:covered.length,
              variantIds:matched.map(w=>w.id),allVariants:style.variants.length});
            if(covered.length===style.variants.length){complete=true;break;}
          }catch{errors++;}
        }
        if(complete)break;
      }
      valid.sort((a,b)=>b.usShippable-a.usShippable||
        b.variantsMatched-a.variantsMatched||a.blueprintId-b.blueprintId);
      output.push({
        title:style.title,category:style.category,
        desiredVariants:style.variants.length,
        selectedVariantIds:style.variants.map(w=>w.id),
        providerCandidates:valid.slice(0,5),
        checkedBlueprints:rankedBlueprints.length,checkedProviders:checked,
        lookupErrors:errors,status:valid.some(c=>c.variantsMatched===style.variants.length&&
          c.usShippable===style.variants.length)?"Supplier and US shipping candidates found":
          "Supplier selection remains unresolved",
        retailPriceApproved:false,
      });
    }
    return NextResponse.json({readOnly:true,offset,processed:output.length,total:22,
      nextOffset:offset+output.length<22?offset+output.length:null,
      results:output,
      note:"Read-only Printify supplier discovery; no prices chosen, Supabase records written, Printify templates created, checkout opened, payments taken or manufacturing enabled."
    },{headers});
  }catch{
    return NextResponse.json({error:"Supplier discovery unavailable. No changes made."},{status:502,headers});
  }
}
