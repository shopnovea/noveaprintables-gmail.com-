"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent, ChangeEvent } from "react";
import Link from "next/link";

const colors = [
  "#000000", "#FFFFFF", "#602840", "#E8A4B8",
  "#E53935", "#FF9800", "#FFEB3B", "#8BC34A",
  "#4CAF50", "#009688", "#BFD3E3", "#2196F3",
  "#673AB7", "#C5ACD3", "#795548", "#E8DAC6",
];

const buttonStyle = {
  background: "#602840",
  color: "#FFFFFF",
  border: "none",
  borderRadius: "20px",
  padding: "11px 18px",
  cursor: "pointer",
  fontSize: "14px",
};

export default function StudioEditor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const drawing = useRef(false);
  const lastPoint = useRef({ x: 0, y: 0 });
  const history = useRef<ImageData[]>([]);
  const historyIndex = useRef(-1);

  const [color, setColor] = useState("#602840");
  const [brushSize, setBrushSize] = useState(12);
  const [tool, setTool] = useState("brush");
  const [text, setText] = useState("");
  const [fontSize, setFontSize] = useState(48);
  const [font, setFont] = useState("Georgia");
  const [background, setBackground] = useState("#FFFFFF");
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState("");
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [photoSize, setPhotoSize] = useState(70);
  const [photoX, setPhotoX] = useState(50);
  const [photoY, setPhotoY] = useState(50);
  const [photoRotation, setPhotoRotation] = useState(0);

  const previewRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = previewRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !photo) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(canvas.width / photo.width, canvas.height / photo.height) * photoSize / 100;
    ctx.save();
    ctx.translate(canvas.width * photoX / 100, canvas.height * photoY / 100);
    ctx.rotate(photoRotation * Math.PI / 180);
    ctx.drawImage(photo, -photo.width * scale / 2, -photo.height * scale / 2, photo.width * scale, photo.height * scale);
    ctx.restore();
  }, [photo, photoSize, photoX, photoY, photoRotation]);

  function placePhoto() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx || !photo) return;

    const scale = Math.min(
      canvas.width / photo.width,
      canvas.height / photo.height
    ) * (photoSize / 100);

    const width = photo.width * scale;
    const height = photo.height * scale;

    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.translate(
      canvas.width * photoX / 100,
      canvas.height * photoY / 100
    );
    ctx.rotate(photoRotation * Math.PI / 180);
    ctx.drawImage(
      photo,
      -width / 2,
      -height / 2,
      width,
      height
    );
    ctx.restore();

    saveHistory();
    setPhoto(null);
    setMessage("Photo added to your artwork!");
  }
  function saveHistory() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    history.current = history.current.slice(
      0, historyIndex.current + 1
    );

    history.current.push(
      ctx.getImageData(0, 0, canvas.width, canvas.height)
    );

    if (history.current.length > 20) {
      history.current.shift();
    }

    historyIndex.current = history.current.length - 1;
    setVersion((v) => v + 1);
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    history.current = [
      ctx.getImageData(0, 0, canvas.width, canvas.height)
    ];
    historyIndex.current = 0;
    setVersion((v) => v + 1);
  }, []);

  function getPoint(e: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();

    return {
      x: (e.clientX - rect.left) * canvas.width / rect.width,
      y: (e.clientY - rect.top) * canvas.height / rect.height,
    };
  }

  function startDrawing(e: PointerEvent<HTMLCanvasElement>) {
    if (e.button !== 0 || photo) return;

    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    const point = getPoint(e);

    if (tool === "text") {
      if (!text.trim()) {
        setMessage("Enter your text first.");
        return;
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = color;
      ctx.font = `${fontSize}px ${font}`;
      ctx.textBaseline = "top";
      ctx.fillText(text, point.x, point.y);
      saveHistory();
      setMessage("Text added!");
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    lastPoint.current = point;

    ctx.globalCompositeOperation =
      tool === "eraser" ? "destination-out" : "source-over";

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(point.x, point.y, brushSize / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(e: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;

    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;

    const point = getPoint(e);

    ctx.globalCompositeOperation =
      tool === "eraser" ? "destination-out" : "source-over";

    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();

    lastPoint.current = point;
  }

  function stopDrawing() {
    if (!drawing.current) return;

    drawing.current = false;
    saveHistory();
  }

  function undo() {
    if (historyIndex.current <= 0) return;

    historyIndex.current--;
    canvasRef.current?.getContext("2d")?.putImageData(
      history.current[historyIndex.current], 0, 0
    );
    setVersion((v) => v + 1);
  }

  function redo() {
    if (historyIndex.current >= history.current.length - 1) return;

    historyIndex.current++;
    canvasRef.current?.getContext("2d")?.putImageData(
      history.current[historyIndex.current], 0, 0
    );
    setVersion((v) => v + 1);
  }

  function clearCanvas() {
    if (!window.confirm("Clear your entire artwork?")) return;
    setPhoto(null);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    saveHistory();
    setMessage("Canvas cleared.");
  }

  function uploadImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    e.target.value = "";

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setMessage("Please choose a PNG, JPG or WebP image.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setMessage("Please choose an image smaller than 20 MB.");
      return;
    }

    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      setPhoto(image);
      setPhotoSize(70);
      setPhotoX(50);
      setPhotoY(50);
      setPhotoRotation(0);
      setMessage("Adjust your photo before placing it.");
      URL.revokeObjectURL(url);
    };



    image.onerror = () => {
      URL.revokeObjectURL(url);
      setMessage("Unable to open this image.");
    };

    image.src = url;
  }

  function downloadArtwork() {
    if (photo) { setMessage("Place or cancel your photo before downloading."); return; }
    const canvas = canvasRef.current;
    if (!canvas) return;

    const output = document.createElement("canvas");
    output.width = canvas.width;
    output.height = canvas.height;

    const ctx = output.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = background;
    ctx.fillRect(0, 0, output.width, output.height);
    ctx.drawImage(canvas, 0, 0);

    output.toBlob((blob) => {
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "NOVEA-My-Creation.png";
      link.click();

      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Your creation is ready to save!");
    }, "image/png");
  }

  return (
    <main style={{
      background: "#FCF5EB",
      minHeight: "100vh",
      padding: "25px 16px 60px",
      color: "#602840",
    }}>
      <div style={{ maxWidth: "1250px", margin: "auto" }}>

        <Link href="/creative-studio" style={{
          ...buttonStyle,
          background: "#E8DAC6",
          color: "#602840",
          textDecoration: "none",
          display: "inline-block",
        }}>
          ← Back to Creative Studio
        </Link>

        <header style={{
          textAlign: "center",
          padding: "20px 0 30px",
        }}>
          <p style={{ letterSpacing: "4px" }}>
            NOVÉA ODELIS
          </p>
          <h1 style={{ fontSize: "clamp(28px, 5vw, 42px)" }}>
            Your Creative Studio
          </h1>
          <p>Imagine it. Create it. Make it yours.</p>
        </header>

        <div style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "20px",
          alignItems: "flex-start",
        }}>

          <aside style={{
            flex: "1 1 250px",
            background: "#FFFFFF",
            padding: "20px",
            borderRadius: "16px",
            boxSizing: "border-box",
          }}>

            <h3>Creative Tools</h3>

            <div style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
            }}>
              {[
                ["brush", "🖌️ Brush"],
                ["eraser", "Eraser"],
                ["text", "Aa Text"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  aria-pressed={tool === id}
                  onClick={() => setTool(id)}
                  style={{
                    ...buttonStyle,
                    background: tool === id
                      ? "#602840" : "#E8DAC6",
                    color: tool === id
                      ? "#FFFFFF" : "#602840",
                  }}
                >
                  {label}
                </button>
              ))}

              <button
                style={buttonStyle}
                onClick={() => uploadRef.current?.click()}
              >
                Upload
              </button>
            </div>

            <input
              ref={uploadRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={uploadImage}
              hidden
            />

            {photo && (
              <div style={{ background: "#F4EFE8", padding: "14px", borderRadius: "12px", marginTop: "16px" }}>
                <h3>Adjust Your Photo</h3>
                {[
                  { label: "Photo size", value: photoSize, min: 10, max: 150, set: setPhotoSize, unit: "%" },
                  { label: "Horizontal position", value: photoX, min: 0, max: 100, set: setPhotoX, unit: "%" },
                  { label: "Vertical position", value: photoY, min: 0, max: 100, set: setPhotoY, unit: "%" },
                  { label: "Rotation", value: photoRotation, min: -180, max: 180, set: setPhotoRotation, unit: "°" },
                ].map((control) => (
                  <label key={control.label} style={{ display: "block", marginBottom: "12px" }}>
                    {control.label}: {control.value}{control.unit}
                    <input type="range" min={control.min} max={control.max} value={control.value}
                      onChange={(e) => control.set(Number(e.target.value))}
                      style={{ width: "100%", accentColor: "#602840" }} />
                  </label>
                ))}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  <button style={buttonStyle} onClick={() => { setPhotoSize(70); setPhotoX(50); setPhotoY(50); setPhotoRotation(0); }}>Reset Photo</button>
                  <button style={buttonStyle} onClick={() => { setPhoto(null); setMessage("Photo canceled."); }}>Cancel</button>
                  <button style={{ ...buttonStyle, background: "#477D6A" }} onClick={placePhoto}>Place Photo</button>
                </div>
              </div>
            )}

            <h3>Color Palette</h3>

            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "8px",
            }}>
              {colors.map((item) => (
                <button
                  key={item}
                  aria-label={`Choose color ${item}`}
                  aria-pressed={color === item}
                  onClick={() => {
                    setColor(item);
                    if (tool === "eraser") setTool("brush");
                  }}
                  style={{
                    background: item,
                    height: "38px",
                    borderRadius: "8px",
                    border: color === item
                      ? "3px solid #602840"
                      : "1px solid #CCCCCC",
                    cursor: "pointer",
                  }}
                />
              ))}
            </div>

            <p>
              <label>
                Custom color:{" "}
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                />
              </label>
            </p>

            <label>
              Brush / Eraser Size: {brushSize}
              <input
                type="range"
                min="2"
                max="100"
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                style={{
                  width: "100%",
                  accentColor: "#602840",
                }}
              />
            </label>

            <h3>Background</h3>

            <label>
              Canvas color:{" "}
              <input
                type="color"
                value={background}
                onChange={(e) => setBackground(e.target.value)}
              />
            </label>

            <h3>Add Your Own Text</h3>

            <input
              aria-label="Custom text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Your name or message"
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "12px",
                border: "1px solid #D6C7BC",
                borderRadius: "8px",
              }}
            />

            <select
              aria-label="Font"
              value={font}
              onChange={(e) => setFont(e.target.value)}
              style={{
                width: "100%",
                padding: "10px",
                marginTop: "10px",
              }}
            >
              <option value="Georgia">Classic</option>
              <option value="Arial">Modern</option>
              <option value="Times New Roman">Elegant</option>
              <option value="cursive">Script</option>
              <option value="monospace">Typewriter</option>
            </select>

            <p>
              <label>
                Text Size: {fontSize}
                <input
                  type="range"
                  min="16"
                  max="160"
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  style={{ width: "100%" }}
                />
              </label>
            </p>

            <button
              style={{ ...buttonStyle, width: "100%" }}
              onClick={() => {
                setTool("text");
                setMessage("Tap your canvas to place your text.");
              }}
            >
              Place Text
            </button>

          </aside>

          <section style={{
            flex: "3 1 500px",
            minWidth: 0,
          }}>

            <div style={{
              background: "#E8DAC6",
              borderRadius: "16px",
              padding: "12px",
            }}>
              <div style={{ position: "relative", overflow: "hidden", borderRadius: "6px" }}>
              <canvas
                ref={canvasRef}
                width={1200}
                height={1200}
                onPointerDown={startDrawing}
                onPointerMove={draw}
                onPointerUp={stopDrawing}
                onPointerCancel={stopDrawing}
                onLostPointerCapture={stopDrawing}
                aria-label="Artwork drawing canvas"
                style={{
                  width: "100%",
                  height: "auto",
                  display: "block",
                  background,
                  borderRadius: "6px",
                  touchAction: "none",
                  cursor: "crosshair",
                }}
              />
              {photo && <canvas ref={previewRef} width={1200} height={1200} aria-label="Photo preview" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />}
              </div>
            </div>

            <div style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "10px",
              marginTop: "20px",
            }}>
              <button
                style={buttonStyle}
                disabled={version === 0 || historyIndex.current <= 0}
                onClick={undo}
              >
                ↶ Undo
              </button>

              <button
                style={buttonStyle}
                disabled={historyIndex.current >= history.current.length - 1}
                onClick={redo}
              >
                ↷ Redo
              </button>

              <button style={buttonStyle} onClick={clearCanvas}>
                Clear Canvas
              </button>

              <button
                style={{
                  ...buttonStyle,
                  background: "#477D6A",
                }}
                onClick={downloadArtwork}
              >
                Download My Artwork
              </button>
            </div>

            <p role="status" style={{ textAlign: "center" }}>
              {message}
            </p>

            <p style={{
              textAlign: "center",
              fontSize: "13px",
            }}>
              Your artwork stays on your device.
              Download your creation before leaving this page.
            </p>

          </section>
        </div>

        <section style={{
          background: "#BFD3E3",
          borderRadius: "18px",
          padding: "25px",
          marginTop: "30px",
          textAlign: "center",
        }}>
          <h2>Make Your Creation a Keepsake</h2>
          <p>
            Imagine your artwork on a mug, tote bag,
            T-shirt, pillow or special gift.
          </p>
          <p><strong>Personalized products coming soon.</strong></p>
        </section>

        <footer style={{
          textAlign: "center",
          marginTop: "30px",
          fontStyle: "italic",
        }}>
          Your creativity. Your colors. Your keepsake.
        </footer>

      </div>
    </main>
  );
}
