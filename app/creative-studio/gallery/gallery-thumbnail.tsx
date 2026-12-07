"use client";

import { useState } from "react";
import { frameGalleryDesign, newerGalleryDesignIds } from "../../../lib/gallery-image-framing";

type Props = {
  id: string;
  image: string;
  name: string;
};

export default function GalleryThumbnail({ id, image, name }: Props) {
  const [framedImage, setFramedImage] = useState<string | null>(null);

  return (
    <img
      src={framedImage ?? image}
      alt={name}
      loading="lazy"
      decoding="async"
      onLoad={(event) => {
        if (framedImage || !newerGalleryDesignIds.has(id)) return;
        const result = frameGalleryDesign(event.currentTarget, id);
        if (result) setFramedImage(result);
      }}
      onError={() => setFramedImage(null)}
    />
  );
}
