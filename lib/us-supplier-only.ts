import "server-only";
import {getPrintifyConfig} from "./printify";

/** NOVÉA policy: merchandise suppliers must have a verified U.S. provider
 * location at the moment of listing availability, checkout and fulfillment.
 * A provider's U.S. address does not independently certify U.S. manufacturing.
 * Fail closed if a location is missing, foreign, or Printify is unavailable.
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
  if(provider.id!==providerId||provider.location?.country!=="US")
    throw new Error("NOVÉA accepts U.S.-address suppliers only.");
}
