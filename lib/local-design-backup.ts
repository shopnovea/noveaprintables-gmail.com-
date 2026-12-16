/** Browser-only artwork backup for return-after-login and tab changes. */
const DB_NAME="novea-local-artwork-v1",STORE="drafts";
function openDb():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==="undefined"){reject(new Error("Browser storage unavailable"));return;}
  const r=indexedDB.open(DB_NAME,1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE);};
  r.onsuccess=()=>resolve(r.result);
  r.onerror=()=>reject(r.error||new Error("Unable to open draft storage"));
  r.onblocked=()=>reject(new Error("Draft storage is blocked"));
 });
}
export async function readLocalDesign<T>(key:string):Promise<T|null>{
 const db=await openDb();
 try{return await new Promise<T|null>((resolve,reject)=>{
  const r=db.transaction(STORE,"readonly").objectStore(STORE).get(key);
  r.onsuccess=()=>resolve((r.result as {data:T}|undefined)?.data??null);
  r.onerror=()=>reject(r.error??new Error("Unable to read draft"));
 });}finally{db.close();}
}
export async function writeLocalDesign<T>(key:string,data:T):Promise<void>{
 const db=await openDb();
 try{await new Promise<void>((resolve,reject)=>{
  const t=db.transaction(STORE,"readwrite");
  t.objectStore(STORE).put({data,savedAt:Date.now()},key);
  t.oncomplete=()=>resolve();
  t.onerror=()=>reject(t.error??new Error("Unable to save draft"));
  t.onabort=()=>reject(t.error??new Error("Draft save interrupted"));
 });}finally{db.close();}
}
export async function clearLocalDesign(key:string):Promise<void>{
 const db=await openDb();
 try{await new Promise<void>((resolve,reject)=>{
  const t=db.transaction(STORE,"readwrite");
  t.objectStore(STORE).delete(key);
  t.oncomplete=()=>resolve();
  t.onerror=()=>reject(t.error??new Error("Unable to clear draft"));
 });}finally{db.close();}
}
