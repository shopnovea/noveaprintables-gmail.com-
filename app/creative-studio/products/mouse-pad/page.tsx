
"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import Link from "next/link";

type TextLayer = {
  id: number;
  text: string;
  font: string;
  size: number;
  color: string;
  bold: boolean;
  italic: boolean;
  rotation: number;
  x: number;
  y: number;
};

export default function MousePadPage() {
  const [artwork, setArtwork] = useState("");
  const [fit, setFit] = useState<"cover" | "contain">("cover");
  const [background, setBackground] = useState("#ffffff");
  const [error, setError] = useState("");
  const [photoScale, setPhotoScale] = useState(100);
  const [photoX, setPhotoX] = useState(50);
  const [photoY, setPhotoY] = useState(50);
  const [layers, setLayers] = useState<TextLayer[]>([]);
  const [selected, setSelected] = useState<number | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);

  const drag = useRef<{
    type: "photo" | "text";
    id?: number;
    startX: number;
    startY: number;
    originalX: number;
    originalY: number;
  } | null>(null);

  const activeText = layers.find((layer) => layer.id === selected);

  useEffect(() => {
    return () => {
      if (artwork) URL.revokeObjectURL(artwork);
    };
  }, [artwork]);

  function uploadArtwork(file?: File) {
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please select a PNG, JPG or WebP image.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    setError("");
    setArtwork(URL.createObjectURL(file));
    setPhotoScale(100);
    setPhotoX(50);
    setPhotoY(50);
  }

  function removeArtwork() {
    setArtwork("");
    setPhotoScale(100);
    setPhotoX(50);
    setPhotoY(50);
    setError("");

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  }

  function addText() {
    const id = nextId.current++;

    setLayers((previous) => [
      ...previous,
      {
        id,
        text: "Your Text Here",
        font: "Arial",
        size: 7,
        color: "#222222",
        bold: false,
        italic: false,
        rotation: 0,
        x: 50,
        y: 50,
      },
    ]);

    setSelected(id);
  }

  function updateText(changes: Partial<TextLayer>) {
    setLayers((previous) =>
      previous.map((layer) =>
        layer.id === selected
          ? { ...layer, ...changes }
          : layer
      )
    );
  }

  function removeText() {
    setLayers((previous) =>
      previous.filter((layer) => layer.id !== selected)
    );
    setSelected(null);
  }

  function startDrag(
    e: PointerEvent<HTMLElement>,
    type: "photo" | "text",
    x: number,
    y: number,
    id?: number
  ) {
    e.preventDefault();
    e.stopPropagation();

    setSelected(type === "text" ? id ?? null : null);

    drag.current = {
      type,
      id,
      startX: e.clientX,
      startY: e.clientY,
      originalX: x,
      originalY: y,
    };

    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function moveDrag(e: PointerEvent<HTMLElement>) {
    if (!drag.current || !previewRef.current) return;

    const bounds = previewRef.current.getBoundingClientRect();
    const current = drag.current;

    const x = Math.max(
      0,
      Math.min(
        100,
        current.originalX +
          ((e.clientX - current.startX) / bounds.width) * 100
      )
    );

    const y = Math.max(
      0,
      Math.min(
        100,
        current.originalY +
          ((e.clientY - current.startY) / bounds.height) * 100
      )
    );

    if (current.type === "photo") {
      setPhotoX(x);
      setPhotoY(y);
    } else {
      setLayers((previous) =>
        previous.map((layer) =>
          layer.id === current.id
            ? { ...layer, x, y }
            : layer
        )
      );
    }
  }

  function stopDrag() {
    drag.current = null;
  }

  const fonts = [
    "Arial",
    "Georgia",
    "Times New Roman",
    "Verdana",
    "Trebuchet MS",
    "Courier New",
    "Impact",
    "Comic Sans MS",
    "Palatino Linotype",
    "Brush Script MT",
  ];

  const colors = [
    "#ffffff",
    "#FCF5EB",
    "#BFD3E3",
    "#EADCE5",
    "#DCE5D5",
    "#E8C9B5",
    "#DCD4E8",
    "#000000",
  ];

  return (
    <main className="keepsake-page">
      <Link href="/creative-studio/products" className="back">
        ← Back to Keepsake Products
      </Link>

      <h1>Personalized Mouse Pad</h1>

      <p className="intro">
        Make it yours with photos, artwork, names and special messages.
      </p>

      <div className="workspace">
        <section className="preview-section">
          <h2>Your Product Preview</h2>

          <div
            ref={previewRef}
            className="mouse-pad"
            style={{ background }}
            onClick={() => setSelected(null)}
          >
            {!artwork && layers.length === 0 && (
              <span className="placeholder">
                Your creation goes here
              </span>
            )}

            {artwork && (
              <img
                src={artwork}
                alt="Your uploaded artwork"
                draggable={false}
                className="artwork"
                style={{
                  objectFit: fit,
                  width: `${photoScale}%`,
                  height: `${photoScale}%`,
                  left: `${photoX}%`,
                  top: `${photoY}%`,
                }}
                onPointerDown={(e) =>
                  startDrag(e, "photo", photoX, photoY)
                }
                onPointerMove={moveDrag}
                onPointerUp={stopDrag}
                onPointerCancel={stopDrag}
              />
            )}

            {layers.map((layer) => (
              <div
                key={layer.id}
                className={
                  selected === layer.id
                    ? "text-layer active"
                    : "text-layer"
                }
                style={{
                  left: `${layer.x}%`,
                  top: `${layer.y}%`,
                  fontFamily: layer.font,
                  fontSize: `${layer.size}cqw`,
                  color: layer.color,
                  fontWeight: layer.bold ? 700 : 400,
                  fontStyle: layer.italic ? "italic" : "normal",
                  transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
                }}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) =>
                  startDrag(
                    e,
                    "text",
                    layer.x,
                    layer.y,
                    layer.id
                  )
                }
                onPointerMove={moveDrag}
                onPointerUp={stopDrag}
                onPointerCancel={stopDrag}
              >
                {layer.text || " "}
              </div>
            ))}
          </div>

          <p className="note">
            Drag your photo or text to reposition it.
          </p>

          <p className="note">
            9 × 8 inches · Rectangular mouse pad
          </p>

          <p className="note">
            Digital preview only. Final printed appearance may vary.
          </p>
        </section>

        <section className="controls">
          <h2>Customize Your Mouse Pad</h2>

          <details open>
            <summary>Upload Artwork or Photo</summary>

            <div className="tool-content">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) =>
                  uploadArtwork(e.target.files?.[0])
                }
              />

              {error && <p className="error">{error}</p>}

              <label>Artwork placement</label>

              <div className="button-row">
                <button
                  className={fit === "cover" ? "selected" : ""}
                  onClick={() => {
                    setFit("cover");
                    setPhotoScale(100);
                    setPhotoX(50);
                    setPhotoY(50);
                  }}
                >
                  Fill Product
                </button>

                <button
                  className={fit === "contain" ? "selected" : ""}
                  onClick={() => {
                    setFit("contain");
                    setPhotoScale(100);
                    setPhotoX(50);
                    setPhotoY(50);
                  }}
                >
                  Fit Artwork
                </button>
              </div>

              <label>Photo size: {photoScale}%</label>

              <input
                type="range"
                min="25"
                max="250"
                value={photoScale}
                disabled={!artwork}
                onChange={(e) =>
                  setPhotoScale(Number(e.target.value))
                }
              />

              <div className="button-row">
                <button
                  disabled={!artwork}
                  onClick={() => {
                    setPhotoX(50);
                    setPhotoY(50);
                  }}
                >
                  Center Photo
                </button>

                <button
                  disabled={!artwork}
                  onClick={removeArtwork}
                >
                  Remove Artwork
                </button>
              </div>
            </div>
          </details>

          <details open>
            <summary>Personalize Your Product</summary>

            <div className="tool-content">
              <button
                className="primary"
                onClick={addText}
              >
                + Add Text
              </button>

              {layers.length > 0 && (
                <>
                  <label>Select text to edit</label>

                  <select
                    value={selected ?? ""}
                    onChange={(e) =>
                      setSelected(
                        e.target.value
                          ? Number(e.target.value)
                          : null
                      )
                    }
                  >
                    <option value="">Select text</option>

                    {layers.map((layer) => (
                      <option key={layer.id} value={layer.id}>
                        {layer.text || "Empty text"}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {activeText && (
                <>
                  <label>Your personal message</label>

                  <textarea
                    rows={3}
                    maxLength={200}
                    value={activeText.text}
                    onChange={(e) =>
                      updateText({ text: e.target.value })
                    }
                    placeholder="Enter a name, date or message"
                  />

                  <label>Font</label>

                  <select
                    value={activeText.font}
                    onChange={(e) =>
                      updateText({ font: e.target.value })
                    }
                  >
                    {fonts.map((font) => (
                      <option
                        key={font}
                        value={font}
                        style={{ fontFamily: font }}
                      >
                        {font}
                      </option>
                    ))}
                  </select>

                  <label>Text formatting</label>

                  <div className="button-row">
                    <button
                      className={activeText.bold ? "selected" : ""}
                      onClick={() =>
                        updateText({ bold: !activeText.bold })
                      }
                    >
                      <strong>B</strong>
                    </button>

                    <button
                      className={activeText.italic ? "selected" : ""}
                      onClick={() =>
                        updateText({ italic: !activeText.italic })
                      }
                    >
                      <em>I</em>
                    </button>

                    <input
                      type="color"
                      aria-label="Text color"
                      value={activeText.color}
                      onChange={(e) =>
                        updateText({ color: e.target.value })
                      }
                    />
                  </div>

                  <label>Text size</label>

                  <input
                    type="range"
                    min="2"
                    max="20"
                    step="0.5"
                    value={activeText.size}
                    onChange={(e) =>
                      updateText({
                        size: Number(e.target.value),
                      })
                    }
                  />

                  <label>
                    Rotation: {activeText.rotation}°
                  </label>

                  <input
                    type="range"
                    min="-180"
                    max="180"
                    value={activeText.rotation}
                    onChange={(e) =>
                      updateText({
                        rotation: Number(e.target.value),
                      })
                    }
                  />

                  <div className="button-row">
                    <button
                      onClick={() =>
                        updateText({ x: 50, y: 50 })
                      }
                    >
                      Center Text
                    </button>

                    <button onClick={removeText}>
                      Remove Text
                    </button>
                  </div>
                </>
              )}
            </div>
          </details>

          <details open>
            <summary>Background Color</summary>

            <div className="tool-content">
              <div className="colors">
                {colors.map((color) => (
                  <button
                    key={color}
                    aria-label={`Background ${color}`}
                    aria-pressed={background === color}
                    className="swatch"
                    style={{
                      background: color,
                      outline:
                        background === color
                          ? "2px solid #555"
                          : "none",
                    }}
                    onClick={() => setBackground(color)}
                  />
                ))}

                <input
                  type="color"
                  aria-label="Custom background color"
                  value={background}
                  onChange={(e) =>
                    setBackground(e.target.value)
                  }
                />
              </div>
            </div>
          </details>

          <details>
            <summary>Product Details</summary>

            <div className="tool-content">
              <p>Size: 9 × 8 inches</p>
              <p>Shape: Rectangle</p>
              <p>Full-color printed surface</p>
            </div>
          </details>

          <button className="checkout" disabled>
            Ordering Coming Soon
          </button>

          <p className="note">
            No payment or order will be placed.
          </p>
        </section>
      </div>

      <style jsx>{`
        .keepsake-page {
          background: #fcf5eb;
          min-height: 100vh;
          padding: 32px 24px 60px;
          color: #393531;
        }

        .back {
          color: #393531;
          text-decoration: none;
          font-size: 14px;
        }

        h1 {
          text-align: center;
          font-size: 32px;
          margin: 28px 0 10px;
        }

        .intro {
          text-align: center;
          margin-bottom: 32px;
        }

        .workspace {
          max-width: 1150px;
          margin: auto;
          display: grid;
          grid-template-columns: 1.3fr 1fr;
          gap: 24px;
          align-items: start;
        }

        .preview-section,
        .controls {
          background: white;
          border: 1px solid #e5ded5;
          border-radius: 16px;
          padding: 24px;
          min-width: 0;
        }

        .preview-section {
          position: sticky;
          top: 100px;
        }

        h2 {
          font-size: 20px;
          margin: 0 0 24px;
        }

        .preview-section h2 {
          text-align: center;
        }

        .mouse-pad {
          width: 100%;
          aspect-ratio: 9 / 8;
          container-type: inline-size;
          border-radius: 18px;
          overflow: hidden;
          border: 2px solid #555;
          box-shadow: 0 6px 12px #00000020;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          touch-action: none;
          box-sizing: border-box;
        }

        .placeholder {
          color: #888;
          text-align: center;
          pointer-events: none;
        }

        .artwork {
          position: absolute;
          transform: translate(-50%, -50%);
          max-width: none;
          max-height: none;
          cursor: grab;
          user-select: none;
          touch-action: none;
        }

        .text-layer {
          position: absolute;
          cursor: move;
          user-select: none;
          touch-action: none;
          text-align: center;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          width: max-content;
          max-width: 95%;
          line-height: 1.2;
          padding: 3px;
        }

        .text-layer.active {
          outline: 2px dashed #ffffff;
          box-shadow: 0 0 0 3px #333333;
        }

        details {
          border: 1px solid #e5ded5;
          border-radius: 10px;
          margin-bottom: 14px;
          overflow: hidden;
        }

        summary {
          background: #f7f3ee;
          padding: 14px;
          font-weight: 600;
          cursor: pointer;
        }

        .tool-content {
          padding: 16px;
        }

        label {
          display: block;
          font-weight: 600;
          font-size: 14px;
          margin: 18px 0 10px;
        }

        input[type="file"],
        input[type="range"],
        select,
        textarea {
          width: 100%;
          box-sizing: border-box;
        }

        select,
        textarea {
          border: 1px solid #d7d0c8;
          border-radius: 8px;
          padding: 10px;
          background: white;
          color: #393531;
          font-size: 14px;
        }

        textarea {
          resize: vertical;
        }

        input[type="range"] {
          accent-color: #829caf;
          margin-bottom: 12px;
        }

        .button-row,
        .colors {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }

        button {
          border: 1px solid #d7d0c8;
          border-radius: 8px;
          padding: 10px 14px;
          background: white;
          color: #393531;
          cursor: pointer;
        }

        .selected,
        .primary {
          background: #bfd3e3;
          border-color: #8ca8bb;
        }

        .primary {
          width: 100%;
          font-weight: 600;
        }

        .swatch {
          width: 30px;
          height: 30px;
          padding: 0;
          border-radius: 50%;
          outline-offset: 2px;
        }

        input[type="color"] {
          width: 34px;
          height: 34px;
          padding: 0;
          cursor: pointer;
        }

        .checkout {
          background: #dce5d5;
          width: 100%;
          margin-top: 16px;
          font-weight: 600;
        }

        button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .note {
          text-align: center;
          font-size: 13px;
          color: #777;
          margin-top: 16px;
        }

        .error {
          color: #b42318;
          font-size: 14px;
        }

        @media (max-width: 760px) {
          .workspace {
            grid-template-columns: 1fr;
          }

          .preview-section {
            position: static;
          }

          .keepsake-page {
            padding: 20px 14px 40px;
          }

          h1 {
            font-size: 26px;
          }

          .preview-section,
          .controls {
            padding: 18px;
          }
        }
      `}</style>
    </main>
  );
}
