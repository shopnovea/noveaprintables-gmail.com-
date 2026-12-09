/** Shared reader for real Printify size/color labels. Supplier ordering
 * may be "Black / S" or "S / Black" and differs by garment model.
 */
const sizePattern=/^(?:xxs|xs|s|m|l|xl|[2-9]xl|xxl|xxxl|xxxxl|\d{1,2}t|\d{1,2}\s*[-–]\s*\d{1,2}\s*(?:m|mo|months?)|nb(?:\s*\([^)]*\))?|newborn|one size|os)$/i;
export function parseBabyKidsSizeColor(label:string){
 const parts=label.split(" / ").map(x=>x.trim()).filter(Boolean);
 if(parts.length!==2)return {size:"",color:"",valid:false};
 const [a,b]=parts;
 const aSize=sizePattern.test(a),bSize=sizePattern.test(b);
 if(aSize===bSize)return {size:"",color:"",valid:false};
 return aSize?{size:a,color:b,valid:true}:
   {size:b,color:a,valid:true};
}
const order=["NB (0-3M)","NB","0-3M","3-6M","6-9M","6-12M",
 "9-12M","12-18M","18-24M","2T","3T","4T","5T","6T",
 "XXS","XS","S","M","L","XL","2XL","XXL","3XL","XXXL","4XL","XXXXL"];
export function compareBabyKidsSizes(a:string,b:string){
 const ai=order.findIndex(x=>x.toLowerCase()===a.toLowerCase());
 const bi=order.findIndex(x=>x.toLowerCase()===b.toLowerCase());
 if(ai>=0&&bi>=0)return ai-bi;
 if(ai>=0)return -1;
 if(bi>=0)return 1;
 return a.localeCompare(b,undefined,{numeric:true,sensitivity:"base"});
}
