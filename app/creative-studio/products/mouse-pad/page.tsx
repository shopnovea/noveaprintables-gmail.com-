
  function uploadArtwork(file?: File) {
    if (!file) return;

    if (
      !["image/png", "image/jpeg", "image/webp"].includes(
        file.type
      )
    ) {
      setError("Please select a PNG, JPG or WebP image.");

      if (fileRef.current) {
        fileRef.current.value = "";
      }

      return;
    }

    setError("");

    const src = URL.createObjectURL(file);
    imageUrls.current.push(src);

    const id = nextId.current++;

    setObjects((previous) => [
      {
        id,
        type: "photo",
        src,
        x: 50,
        y: 50,
        scale: 80,
        rotation: 0,
        font: "Arial",
        color: "#222222",
        bold: false,
        italic: false,
        fit: "contain",
      },
      ...previous,
    ]);

    selectObject(id);

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  }
