"use client";
import {supabase} from "../../lib/supabase";

/** One-click owner run: re-uses the SAME owner-only endpoints and request
 * bodies as the individual Management buttons. Every endpoint keeps its own
 * server-side checks (exact U.S. supplier, current cost, print area, U.S.
 * shipping, $5 floor). Nothing here creates a payment, a Printify order or
 * production, and no approved price is changed: a conflicting existing price
 * is reported by the server and left untouched.
 *
 * Deliberately NOT included: the older "separate shipping" merchandise
 * publish actions, because NOVÉA now sells with free U.S. shipping.
 */
export type Log=(line:string)=>void;

async function ownerToken(){
  const {data,error}=await supabase.auth.getSession();
  const token=data.session?.access_token;
  if(error||!token)throw Error("Sign in to NOVÉA Management as the owner first.");
  return token;
}

async function post(path:string,body?:object){
  // Read the current session for every request: long runs outlive tokens.
  const response=await fetch(path,{
    method:"POST",cache:"no-store",
    headers:{Authorization:"Bearer "+await ownerToken(),
      ...(body?{"Content-Type":"application/json"}:{})},
    ...(body?{body:JSON.stringify(body)}:{})
  });
  let result:Record<string,unknown>={};
  try{result=await response.json();}catch{/* Reported below. */}
  if(!response.ok)throw Error(String(result.detail??result.error??("HTTP "+response.status)));
  return result;
}

type Batch={label:string;path:string;offsets:number[];body:(offset:number)=>object};
const step=(count:number,size=2)=>Array.from({length:Math.ceil(count/size)},(_,i)=>i*size);

const REVIEWED_GROUPS:Batch[]=[
  {label:"Baby & Kids (11 verified sizes/colors)",path:"/api/admin/activate-baby-kids",
    offsets:step(11),body:offset=>({confirmed:"activate_11_reviewed_baby_kids_us_supplier_skus",
      expectedStyles:11,offset})},
  {label:"Two-sided ceramic ornaments (4 shapes)",path:"/api/admin/activate-two-sided-ceramic",
    offsets:[0],body:()=>({confirmed:true,priceCents:2199,
      variants:[111546,111547,111548,111549],sameArtworkBothSides:true,noSupplierOrder:true})},
  {label:"Ornaments & mouse pads (14 styles, 67 options)",path:"/api/admin/activate-specialty-merch",
    offsets:[0],body:()=>({confirmed:true,expectedStyles:14,expectedVariants:67,
      sameArtworkBothSides:true,engravingMonochromeAcknowledged:true})},
  {label:"Final 6 (gift bag, ribbon, phone accessories)",path:"/api/admin/activate-final-six",
    offsets:step(6),body:offset=>({confirmed:"activate_final_six_fixed_provider_styles",
      expectedStyles:6,offset})},
  {label:"11 screenshot products (totes, stickers, magnets, wrap)",path:"/api/admin/activate-next-screen-11",
    offsets:step(11),body:offset=>({confirmed:"activate_next_verified_us_provider_styles",
      expectedStyles:11,offset})},
  {label:"Phone cases (12 styles)",path:"/api/admin/activate-phone-cases",
    offsets:step(12),body:offset=>({offset,expectedStyles:12,
      confirmed:"activate_verified_phone_case_styles"})},
  {label:"Puzzles, stickers & totes (11 styles)",path:"/api/admin/activate-expansion-products",
    offsets:step(11),body:offset=>({confirmed:"activate_exact_verified_us_styles",
      expectedStyles:11,offset})},
];

type Row={title?:unknown;status?:unknown;reason?:unknown};
function rowsOf(result:Record<string,unknown>):Row[]{
  return Array.isArray(result.results)?result.results as Row[]:[];
}
const isActive=(status:unknown)=>typeof status==="string"&&
  /^(activated|already_active|active|registered)$/i.test(status);

/** Phase 1: activate every group whose costs were already reviewed. */
export async function activateReviewedGroups(log:Log){
  let active=0,held=0,failedGroups=0;
  for(const group of REVIEWED_GROUPS){
    log("• "+group.label+"…");
    let groupActive=0,groupHeld=0;
    try{
      for(const offset of group.offsets){
        const result=await post(group.path,group.body(offset));
        const rows=rowsOf(result);
        if(!rows.length&&result.success===true){
          const count=Number(result.activatedVariants??result.eligibleVariants??1);
          groupActive+=Number.isSafeInteger(count)&&count>0?count:1;
          continue;
        }
        for(const row of rows){
          if(isActive(row.status))groupActive++;
          else{
            groupHeld++;
            log("   held: "+String(row.title??"item")+" — "+
              String(row.reason??row.status??"needs review"));
          }
        }
      }
      log("   ✓ "+groupActive+" on sale"+(groupHeld?", "+groupHeld+" held":""));
    }catch(e){
      failedGroups++;
      log("   ✗ stopped: "+(e instanceof Error?e.message:"unavailable")+
        " (nothing was changed for the failing item)");
    }
    active+=groupActive;held+=groupHeld;
  }
  return {active,held,failedGroups};
}

/** Re-read every private Printify cost template now (instead of waiting for
 * the twice-hourly schedule) so every available size/color gets its exact
 * cost and a $5+ price. Bounded: stops when complete or after 45 batches. */
export async function recoverAllVariants(log:Log,shouldStop:()=>boolean=()=>false){
  let batches=0,registered=0,held=0,ready=0;
  for(;batches<45&&!shouldStop();batches++){
    let result:Record<string,unknown>;
    try{result=await post("/api/cron/recover-owner-prices?limit=12");}
    catch(e){
      log("   Variant recovery paused: "+(e instanceof Error?e.message:"unavailable")+
        ". The automatic schedule continues it twice an hour.");
      break;
    }
    registered+=Number(result.registered??0);held+=Number(result.held??0);
    ready+=Number(result.ready??0);
    log("   Batch "+(batches+1)+": "+String(result.position??"?")+"/"+String(result.total??"?")+
      " cost records read, "+String(result.ready??0)+" products priced"+
      (Number(result.readErrors??0)>0?", "+String(result.readErrors)+" supplier read errors (retried later)":""));
    const reasons=[...new Set((Array.isArray(result.errorSamples)?result.errorSamples:[])
      .map(e=>String((e as {reason?:unknown}).reason??"")).filter(Boolean))].slice(0,3);
    if(reasons.length)log("     why: "+reasons.join(" | "));
    if(result.complete===true||!Number(result.processed??0))break;
    // Give Printify a breather after a throttled batch.
    if(Number(result.readErrors??0)>=4)await new Promise(r=>setTimeout(r,45000));
  }
  log("• Every-size/color recovery: "+ready+" product price sets refreshed.");
  return {batches,registered,held,ready};
}

/** Photograph every priced option (Printify mockups with NOVÉA's sample
 * design) so product photos change with the chosen size/color/style. */
export async function photographOptions(log:Log,shouldStop:()=>boolean=()=>false){
  let photos=0;
  for(let call=0;call<60&&!shouldStop();call++){
    let result:Record<string,unknown>;
    try{result=await post("/api/cron/option-photos?limit=2");}
    catch(e){
      log("   Option photos paused: "+(e instanceof Error?e.message:"unavailable")+
        ". The automatic schedule continues every 10 minutes.");
      break;
    }
    if(result.busy===true){await new Promise(r=>setTimeout(r,20000));continue;}
    for(const r of Array.isArray(result.results)?result.results as Array<Record<string,unknown>>:[]){
      if(typeof r.photos==="number"){photos+=r.photos;log("   📷 "+String(r.title)+": "+r.photos+" option photos");}
      else if(r.error)log("   "+String(r.title)+": "+String(r.error));
    }
    if(result.complete===true||!Number(result.processed??0))break;
  }
  log("• Option photos added this run: "+photos+".");
}

/** Register every saved exact-cost price proposal as an active listing.
 * Existing listings with a different approved price are held, not changed. */
export async function registerSavedProducts(log:Log){
  try{
    const result=await post("/api/cron/recover-owner-prices?registerSaved=yes");
    log("• Saved exact-cost products: "+String(result.registered??0)+" on sale, "+
      String(result.held??0)+" held (price conflict or duplicate title).");
    return result;
  }catch(e){
    log("• Saved-product registration stopped: "+(e instanceof Error?e.message:"unavailable"));
    return null;
  }
}
