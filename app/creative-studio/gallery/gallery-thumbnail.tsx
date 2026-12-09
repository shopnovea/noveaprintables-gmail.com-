"use client";

import { useState } from "react";
import { frameGalleryDesign, newerGalleryDesignIds } from "../../../lib/gallery-image-framing";
import { sealColoringLineGaps } from "../../../lib/coloring-line-repair";

type Props = { id: string; image: string; name: string };

/** Gallery and editor use the same gentle repair on supplied artwork.
 * It closes tiny ink gaps without replacing natural illustrations.
 */
export default function GalleryThumbnail({ id, image, name }: Props) {
  const [repairedImage, setRepairedImage] = useState<string | null>(null);
  const [processed, setProcessed] = useState(false);
  return (
    <img
      src={repairedImage ?? image}
      alt={name}
      loading="lazy"
      decoding="async"
      onLoad={(event) => {
        if (processed) return;
        if (newerGalleryDesignIds.has(id)) {
          const framed = frameGalleryDesign(event.currentTarget, id);
          if (framed) {
            const normalized = new Image();
            normalized.onload = () => {
              setRepairedImage(sealColoringLineGaps(normalized, id) ?? framed);
              setProcessed(true);
            };
            normalized.onerror = () => {
              setRepairedImage(framed);
              setProcessed(true);
            };
            normalized.src = framed;
            return;
          }
        }
        setRepairedImage(sealColoringLineGaps(event.currentTarget, id) ?? image);
        setProcessed(true);
      }}
      onError={() => setProcessed(true)}
    />
  );
}
