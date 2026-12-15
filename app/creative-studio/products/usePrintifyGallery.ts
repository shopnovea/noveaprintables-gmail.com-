"use client";
import {useEffect,useMemo,useState} from "react";

// Fetch one supplier gallery only when the product has no usable built-in
// supplier photos. Existing NOVÉA photos render without live supplier calls.
const promises=new Map<string,Promise<string[]>>();
const MAX_PARALLEL=3;
let inFlight=0;
const pending:Array<()=>void>=[];
function runNext(){
  while(inFlight<MAX_PARALLEL&&pending.length){
    const next=pending.shift()!;
    inFlight++;
    next();
  }
}
function loadGallery(title:string):Promise<string[]>{
  const previous=promises.get(title);
  if(previous)return previous;
  const loaded=new Promise<string[]>(resolve=>{
    pending.push(()=>{
      fetch("/api/catalog-product-photos?v=3&title="+encodeURIComponent(title),{
        cache:"default",
      }).then(response=>response.ok?response.json():null)
        .then(data=>{
          if(data?.source!=="printify-catalog"||
            !Array.isArray(data.images))return resolve([]);
          const seen=new Set<string>();
          const images=data.images.filter((value:unknown)=>{
            if(typeof value!=="string"||seen.has(value))return false;
            try{
              const url=new URL(value);
              if(url.protocol!=="https:"||url.hostname!=="images.printify.com")return false;
              seen.add(value);return true;
            }catch{return false;}
          });
          resolve(images);
        }).catch(()=>resolve([]))
        .finally(()=>{inFlight--;runNext();});
    });
    runNext();
  });
  promises.set(title,loaded);
  return loaded;
}
export function usePrintifyGallery(title:string,fallback:readonly string[]){
  const [resolved,setResolved]=useState<{title:string;images:string[]}|null>(null);
  useEffect(()=>{
    // Always load the product's full Printify photo set (cached per title,
    // max 3 requests at a time) so shoppers can arrow through every angle.
    let mounted=true;
    void loadGallery(title).then(images=>{
      if(mounted)setResolved({title,images});
    });
    return()=>{mounted=false;};
  },[title,fallback.length]);
  // Built-in NOVÉA photo first, then every other Printify photo, without
  // repeats (the same photo can appear with a different ?size suffix).
  const official=resolved?.title===title?resolved.images:null;
  const fallbackKey=fallback.join("|");
  return useMemo(()=>{
    const seen=new Set<string>();
    // Real-photo list (drawings removed) replaces the saved photo once loaded.
    return (official?.length?official:fallback.filter(Boolean)).filter(src=>{
      // Printify serves one photo at several addresses (/api/catalog/ID?s=520,
      // /ID, …); its 24-character photo ID identifies it.
      let key=src.match(/[0-9a-f]{24}/i)?.[0]?.toLowerCase()??src;
      if(key===src){try{key=new URL(src).pathname;}catch{/* keep full string */}}
      if(seen.has(key))return false;seen.add(key);return true;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[fallbackKey,official]);
}
