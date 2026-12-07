import type { SupplierPhotoResult } from "./supplierPhoto";

/**
 * Always display the complete supplier photograph with breathing room.
 * The four wooden-ornament shapes that come from Printify's six-shape
 * composite use a zoomed-out 3×2 crop so the ribbon and the ornament
 * are not cut off at the edge of their individual cell.
 * No invented product illustrations or cropped-out purchase quantities.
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
    // Each cell occupies one third of the composite width and half its
    // height. Use 82% zoom so ~9% extra image around each edge remains
    // visible instead of slicing off the loop, ribbon or lower tip.
    const zoom=0.82;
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
        aspectRatio:"2 / 3",overflow:"hidden",borderRadius:7,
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
        objectFit:"contain",objectPosition:"center",boxSizing:"border-box"
      }}/>
  </div>;
}
