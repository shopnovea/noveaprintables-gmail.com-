import { supabase } from "./supabase";
import { INLINE_ARTWORK_LIMIT, LARGE_ARTWORK_LIMIT } from "./artwork-limits";

type SavedArtwork = {
  success:true;
  testMode:boolean;
  productType:string;
  artworkId:string;
  artworkHash:string;
};
export async function uploadApprovedPrintArtwork(
  blob:Blob,
  productType:string,
  variantId:string,
  accessToken:string,
  testCheckout=false
):Promise<SavedArtwork> {
  if(blob.type!=="image/png"||blob.size<33)
    throw new Error("Please prepare your PNG artwork again.");
  if(blob.size>LARGE_ARTWORK_LIMIT)
    throw new Error("This print image is above 35 MB. Please use a smaller photo before ordering.");
  const headers={
    Authorization:"Bearer "+accessToken,
    ...(testCheckout?{"x-novea-test-checkout":"true"}:{})
  };
  let saved:unknown;
  if(blob.size<=INLINE_ARTWORK_LIMIT) {
    // Keep the original, previously verified small-file upload path.
    const form=new FormData();
    form.append("artwork",blob,productType+".png");
    form.append("productType",productType);
    form.append("variantId",variantId);
    const response=await fetch("/api/artwork-upload",{method:"POST",headers,body:form,cache:"no-store"});
    const data=await response.json();
    if(!response.ok)throw new Error(data?.error||"Unable to save your artwork.");
    saved=data;
  } else {
    const requestHeaders={...headers,"Content-Type":"application/json"};
    async function step(stage:"init"|"finalize",fields:Record<string,unknown>) {
      const response=await fetch("/api/artwork-upload-large",{
        method:"POST",headers:requestHeaders,
        body:JSON.stringify({stage,productType,variantId,size:blob.size,...fields}),
        cache:"no-store"
      });
      const data=await response.json();
      if(!response.ok||data.success!==true)throw new Error(data.error||"Unable to save your print artwork.");
      return data;
    }
    const initial=await step("init",{});
    if(typeof initial.path!=="string"||typeof initial.token!=="string"||
      typeof initial.artworkId!=="string")
      throw new Error("Could not secure the artwork upload.");
    // This upload goes directly to private Supabase Storage, not through Vercel.
    const {error}=await supabase.storage.from("customer-artwork")
      .uploadToSignedUrl(initial.path,initial.token,blob,{contentType:"image/png"});
    if(error)throw new Error("Could not store the full-resolution artwork: "+error.message);
    saved=await step("finalize",{artworkId:initial.artworkId});
  }
  const data=saved as Partial<SavedArtwork>|null;
  if(!data||data.success!==true||typeof data.testMode!=="boolean"||
    data.productType!==productType||typeof data.artworkId!=="string"||
    typeof data.artworkHash!=="string"||!/^[0-9a-f]{64}$/.test(data.artworkHash))
    throw new Error("The approved print artwork could not be verified.");
  return data as SavedArtwork;
}
