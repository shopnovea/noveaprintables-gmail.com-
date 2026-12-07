import type { SupplierPhotoResult } from "./supplierPhoto";

/**
 * Real Printify imagery only; no SVG illustrations.
 * For wooden ornaments, isolate one cell of Printify's 3×2 photograph
 * so a single-ornament purchase is never presented as a six-piece set.
 */
export default function SupplierPhotoDisplay({
  photo, alt
}: {photo: SupplierPhotoResult; alt: string}) {
  if (!photo.url) {
    return <p style={{color:"#66515a",textAlign:"center",padding:18,fontSize:14}}>
      Supplier photo unavailable for this option
    </p>;
  }
  if (photo.crop) {
    const {column,row}=photo.crop;
    return <div style={{position:"relative",height:"100%",width:"100%",
        display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden"}}>
      <div style={{height:"100%",aspectRatio:"2 / 3",maxWidth:"100%",
        overflow:"hidden",position:"relative"}}>
        <img src={photo.url} alt={alt}
          style={{position:"absolute",width:"300%",height:"200%",maxWidth:"none",
            objectFit:"fill",left:"-"+column*100+"%",top:"-"+row*100+"%"}} />
      </div>
    </div>;
  }
  return <img src={photo.url} alt={alt} loading="lazy"
    style={{display:"block",width:"100%",height:"100%",objectFit:"contain"}}/>;
}
