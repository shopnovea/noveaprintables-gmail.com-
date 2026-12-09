"use client";
import {useEffect,useState} from "react";

export type SupplierBrowseChoice={
 variantId:number;option:string;approved:boolean;
};
type SupplierResponse={
 title:string;readOnly?:boolean;checkoutAuthorized?:boolean;
 variants?:SupplierBrowseChoice[];additionalCount?:number;
 allGroupsChecked?:boolean;error?:string;
};
const cached=new Map<string,{until:number;data:SupplierBrowseChoice[]}>();
const inflight=new Map<string,Promise<SupplierBrowseChoice[]>>();
const MAX_INFLIGHT=4;
const pending:Array<()=>void>=[];
let running=0;
function pump(){
 while(running<MAX_INFLIGHT&&pending.length){
   running++;pending.shift()!();
 }
}
function query(title:string):Promise<SupplierBrowseChoice[]>{
 const now=Date.now(),previous=cached.get(title);
 if(previous&&previous.until>now)return Promise.resolve(previous.data);
 const existing=inflight.get(title);
 if(existing)return existing;
 const task=new Promise<SupplierBrowseChoice[]>((resolve,reject)=>{
   pending.push(()=>{
     fetch("/api/merchandise-option-browse?title="+
       encodeURIComponent(title),{
         cache:"default",signal:AbortSignal.timeout(23000)
       }).then(async response=>{
         const data=await response.json() as SupplierResponse;
         if(!response.ok||data.readOnly!==true||
           data.checkoutAuthorized!==false||
           data.title!==title||!Array.isArray(data.variants))
           throw Error(data.error??"Supplier choices unavailable.");
         return data.variants.filter(row=>
           Number.isSafeInteger(row.variantId)&&row.variantId>0&&
           typeof row.option==="string"&&row.option.length>0&&
           typeof row.approved==="boolean");
       }).then(variants=>{
         cached.set(title,{until:Date.now()+300000,data:variants});
         if(cached.size>180){
           const oldest=cached.keys().next().value;
           if(oldest!==undefined)cached.delete(oldest);
         }
         resolve(variants);
       }).catch(reject).finally(()=>{
         inflight.delete(title);running--;pump();
       });
   });
   pump();
 });
 inflight.set(title,task);
 return task;
}

/** User-triggered, read-only extra Printify size/color discovery.
 * Nothing happens during catalog page load and no additional variant
 * is treated as an approved retail SKU.
 */
export function useMoreSupplierChoices(title:string){
 const [open,setOpen]=useState(false);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [choices,setChoices]=useState<SupplierBrowseChoice[]>([]);
 useEffect(()=>{
   if(!open)return;
   let mounted=true;
   setLoading(true);setError("");
   void query(title).then(data=>{
     if(mounted)setChoices(data.filter(x=>!x.approved));
   }).catch(e=>{
     if(mounted)setError(e instanceof Error?e.message:
       "Additional sizes are temporarily unavailable.");
   }).finally(()=>{if(mounted)setLoading(false)});
   return ()=>{mounted=false;};
 },[open,title]);
 return {open,setOpen,loading,error,choices};
}
