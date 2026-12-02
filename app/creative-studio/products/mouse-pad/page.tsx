
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function MousePadPage() {
  const [artwork, setArtwork] = useState("");
  const [fit, setFit] = useState<"cover" | "contain">("cover");
  const [background, setBackground] = useState("#ffffff");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (artwork) URL.revokeObjectURL(artwork);
    };
  }, [artwork]);

  function uploadArtwork(file?: File) {
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please select a PNG, JPG or WebP image.");
      return;
    }

    setError("");
    setArtwork(URL.createObjectURL(file));
  }

  return (
    <main className="keepsake-page">
      <Link href="/creative-studio/products" className="back">
        ← Back to Keepsake Products
      </Link>

      <h1>Personalized Mouse Pad</h1>

      <p className="intro">
        Turn your favorite artwork into something you can enjoy every day.
      </p>

      <div className="workspace">
        <section className="preview-section">
          <h2>Your Product Preview</h2>

          <div className="mouse-pad" style={{ background }}>
            {artwork ? (
              <img
                src={artwork}
                alt="Your personalized mouse pad"
                style={{ objectFit: fit }}
              />
            ) : (
              <span>Your artwork goes here</span>
            )}
          </div>

          <p className="note">
            9 × 8 inches · Rectangular mouse pad
          </p>

          <p className="note">
            Digital preview only. Final printed appearance may vary.
          </p>
        </section>

        <section className="controls">
          <h2>Customize Your Mouse Pad</h2>

          <label className="field-label">Upload your artwork</label>

          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => uploadArtwork(e.target.files?.[0])}
          />

          {error && <p className="error">{error}</p>}

          <label className="field-label">Artwork placement</label>

          <div className="button-row">
            <button
              className={fit === "cover" ? "selected" : ""}
              onClick={() => setFit("cover")}
            >
              Fill Product
            </button>

            <button
              className={fit === "contain" ? "selected" : ""}
              onClick={() => setFit("contain")}
            >
              Fit Artwork
            </button>
          </div>

          <label className="field-label">Background color</label>

          <div className="colors">
            {[
              "#ffffff",
              "#FCF5EB",
              "#BFD3E3",
              "#EADCE5",
              "#DCE5D5",
              "#000000",
            ].map((color) => (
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
              onChange={(e) => setBackground(e.target.value)}
            />
          </div>

          <button
            className="remove"
            onClick={() => setArtwork("")}
            disabled={!artwork}
          >
            Remove Artwork
          </button>

          <hr />

          <h3>Product Details</h3>

          <p>Size: 9 × 8 inches</p>
          <p>Shape: Rectangle</p>
          <p>Full-color printed surface</p>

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
          max-width: 1100px;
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
          border-radius: 18px;
          overflow: hidden;
          border: 2px solid #555;
          box-shadow: 0 6px 12px #00000020;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .mouse-pad img {
          width: 100%;
          height: 100%;
          display: block;
        }

        .mouse-pad span {
          color: #888;
          text-align: center;
        }

        .note {
          text-align: center;
          font-size: 13px;
          color: #777;
          margin-top: 16px;
        }

        .field-label {
          display: block;
          font-weight: 600;
          margin: 24px 0 12px;
        }

        input[type="file"] {
          width: 100%;
          font-size: 14px;
        }

        .button-row,
        .colors {
          display: flex;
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

        .selected {
          background: #bfd3e3;
          border-color: #8ca8bb;
        }

        .swatch {
          width: 32px;
          height: 32px;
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

        .remove {
          margin-top: 24px;
          width: 100%;
        }

        hr {
          border: 0;
          border-top: 1px solid #e5ded5;
          margin: 24px 0;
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

        .error {
          color: #b42318;
          font-size: 14px;
        }

        @media (max-width: 760px) {
          .workspace {
            grid-template-columns: 1fr;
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
