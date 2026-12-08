import type { SupplierPhotoResult } from "./supplierPhoto";

/**
 * Always display the complete supplier photograph with breathing room.
 * The four wooden-ornament shapes that come from Printify's six-shape
 * composite use a zoomed-out 3×2 crop so the ribbon and the ornament
 * are not cut off at the edge of their individual cell.
 * No invented product illustrations or cropped-out purchase quantities.
 */
export default function SupplierPhotoDisplay({
  photo, alt, imageZoom = 1
}: {photo: SupplierPhotoResult; alt: string; imageZoom?: number}) {
  if (!photo.url) {
    return <p style={{color:"#66515a",textAlign:"center",padding:18,fontSize:14}}>
      Supplier photo unavailable for this option
    </p>;
  }

  if (photo.crop) {
    const {column,row}=photo.crop;
    // Crop the exact selected cell of the 3x2 genuine product photograph.
    // Showing more than one cell leaks the NEXT shape into the picture,
    // making one ornament look like a bundle of products.
    const zoom=1;
    const imgWidth=300*zoom;
    const imgHeight=200*zoom;
    const left=50-(column+0.5)*100*zoom;
    const top=50-(row+0.5)*100*zoom;

    return <div style={{
      position:"absolute",inset:0,
      display:"flex",alignItems:"center",justifyContent:"center",
      padding:16,boxSizing:"border-box",minWidth:0,minHeight:0,
      overflow:"hidden",
    }}>
      <div style={{
        position:"relative",height:"100%",maxWidth:"100%",
        // Each cell of the 3-by-2 genuine supplier collage is square.
        // A portrait cell stretched/cropped the actual selected item.
        aspectRatio:"1 / 1",overflow:"hidden",borderRadius:7,
      }}>
        <img src={photo.url} alt={alt} loading="lazy"
          style={{
            position:"absolute",width:imgWidth+"%",height:imgHeight+"%",
            maxWidth:"none",objectFit:"fill",
            left:left+"%",top:top+"%",
          }}/>
      </div>
    </div>;
  }

  // Percentage heights in a centered CSS grid can resolve against an
  // intrinsic image size rather than the card's fixed height. Positioning
  // the fit box absolutely prevents the bottom of square supplier photos
  // from being clipped in wide cards (star, circle, tree, etc).
  return <div style={{
    position:"absolute",inset:0,boxSizing:"border-box",padding:14,
    display:"flex",alignItems:"center",justifyContent:"center",
    minWidth:0,minHeight:0,overflow:"hidden",
  }}>
    <img src={photo.url} alt={alt} loading="lazy"
      style={{
        display:"block",width:"100%",height:"100%",maxWidth:"100%",
        maxHeight:"100%",minHeight:0,minWidth:0,flex:"0 1 auto",
        objectFit:"contain",objectPosition:"center",boxSizing:"border-box",
        // Never enlarge a supplier photo beyond its fitted bounds: even a
        // small zoom cuts off the actual product on narrow mobile cards.
        transform:undefined,
      }}/>
  </div>;
}
