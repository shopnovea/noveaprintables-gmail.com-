"use client";
import {useEffect,useState} from "react";

// Cache one supplier gallery per product, including across catalog tiles and
// product-detail dialogs. The API returns images in Printify's original order.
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
    let mounted=true;
    void loadGallery(title).then(images=>{
      if(mounted)setResolved({title,images});
    });
    return()=>{mounted=false;};
  },[title]);
  // Do not mix photographs between products while the selection changes.
  // The server's original array order takes priority; fallback is used only
  // when Printify has no current catalog gallery for that specific product.
  const official=resolved?.title===title?resolved.images:[];
  return official.length?official:
    Array.from(new Set(fallback.filter(Boolean)));
}
