"use client";
import {useEffect,useState} from "react";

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
      fetch("/api/catalog-product-photos?title="+encodeURIComponent(title),{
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
    // The public catalog already includes the genuine supplier photos
    // approved for NOVÉA. Use them without making a Printify API request
    // for every visible card. Only find an additional supplier photo when
    // a listing has no usable fallback images at all.
    if(fallback.some(src=>typeof src==="string"&&
      src.startsWith("https://images.printify.com/"))){
      setResolved({title,images:[]});
      return;
    }
    let mounted=true;
    void loadGallery(title).then(images=>{
      if(mounted)setResolved({title,images});
    });
    return()=>{mounted=false;};
  },[title,fallback.length]);
  // Do not mix photographs between products while the selection changes.
  // Already configured NOVÉA photos are used first. Only an empty photo
  // collection triggers the supplier lookup.
  const official=resolved?.title===title?resolved.images:[];
  return official.length?official:
    Array.from(new Set(fallback.filter(Boolean)));
}
