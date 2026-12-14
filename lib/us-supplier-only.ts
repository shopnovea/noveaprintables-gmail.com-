import "server-only";
import {getPrintifyConfig} from "./printify";

/** NOVÉA policy (updated Dec 2026): any-country Printify suppliers are
 * allowed; the supplier must exist and be verifiable at listing, checkout
 * and fulfillment. U.S. delivery rates are checked per product elsewhere.
 * A provider's U.S. address does not independently certify U.S. manufacturing.
 * Fail closed if the supplier cannot be verified or Printify is unavailable.
 */
export async function requireUSPrintifyProvider(providerId:number):Promise<void>{
  if(!Number.isSafeInteger(providerId)||providerId<=0)
    throw new Error("Unverified Printify supplier.");
  const {token}=getPrintifyConfig();
  const response=await fetch(
    "https://api.printify.com/v1/catalog/print_providers/"+providerId+".json",{
      headers:{Authorization:"Bearer "+token,Accept:"application/json"},
      cache:"no-store",signal:AbortSignal.timeout(12000)
    }
  );
  if(!response.ok)throw new Error("Printify supplier location is unavailable.");
  const provider=await response.json() as {id?:number;location?:{country?:string}};
  // Owner policy changed (Dec 2026): suppliers from any country are allowed.
  // Each product must still pass its own U.S. delivery-rate and $5 checks.
  if(provider.id!==providerId)
    throw new Error("Printify supplier could not be verified.");
}
