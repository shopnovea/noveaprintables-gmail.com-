
"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import Link from "next/link";
import ChristmasDeliveryNotice from "../ChristmasDeliveryNotice";
import AutoCloseProductDetails from "../AutoCloseProductDetails";
import { supabase } from "../../../../lib/supabase";
import { uploadApprovedPrintArtwork } from "../../../../lib/upload-approved-print-artwork";
import { LARGE_ARTWORK_LIMIT } from "../../../../lib/artwork-limits";

const PRINT_WIDTH = 2925;
const PRINT_HEIGHT = 2502;
const RATIO = PRINT_WIDTH / PRINT_HEIGHT;

type DesignObject = {
  id: number;
  type: "photo" | "text";
  src?: string;
  text?: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  font: string;
  color: string;
  bold: boolean;
  italic: boolean;
  fit: "cover" | "contain";
  aspect?: number;
  flipX?: boolean;
  flipY?: boolean;
  textWidthRatio?: number;
  align?: "left" | "center" | "right";
  outline?: boolean;
  shadow?: boolean;
};

type DragState = {
  id: number;
  mode: "move" | "resize" | "rotate";
  startX: number;
  startY: number;
  centerX: number;
  centerY: number;
  distance: number;
  angle: number;
  original: DesignObject;
};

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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("Unable to load artwork."));
    image.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
) {
  const lines: string[] = [];

  for (const paragraph of text.split("\n")) {
    let line = "";

    for (const word of paragraph.split(" ")) {
      const candidate = line ? `${line} ${word}` : word;

      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
        continue;
      }

      if (line) {
        lines.push(line);
        line = "";
      }

      for (const character of word) {
        const next = line + character;

        if (
          line &&
          ctx.measureText(next).width > maxWidth
        ) {
          lines.push(line);
          line = character;
        } else {
          line = next;
        }
      }
    }

    lines.push(line);
  }

  return lines;
}

export default function MousePadPage() {
  const [objects, setObjects] = useState<DesignObject[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [background, setBackground] = useState("#ffffff");
  const [approval, setApproval] = useState<{ objects: DesignObject[]; background: string; owner: string | null; blob: Blob } | null>(null);
  const [proof, setProof] = useState<{objects: DesignObject[]; background: string; owner: string | null; blob: Blob; url: string} | null>(null);
  const [proofLoading, setProofLoading] = useState(false);
  useEffect(() => () => { if (proof) URL.revokeObjectURL(proof.url); }, [proof]);
  const hasArtwork = objects.some(obj => obj.type === "photo" ? !!obj.src : !!obj.text?.trim());
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [livePreview, setLivePreview] = useState<string | null>(null);
  const [livePreviewError, setLivePreviewError] = useState(false);
  useEffect(() => () => {
    if (livePreview) URL.revokeObjectURL(livePreview);
  }, [livePreview]);
  const [message, setMessage] = useState("");
  const [testingCheckout, setTestingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const checkoutLock = useRef(false);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [shippingMethod, setShippingMethod] = useState<"economy" | "standard">("economy");
  useEffect(() => { setShippingMethod("economy"); }, [accountEmail]);
  const proofCurrent = proof !== null && proof.objects === objects && proof.background === background && proof.owner === accountEmail;
  const approved = approval !== null && approval.objects === objects && approval.background === background && approval.owner === accountEmail && proofCurrent && approval.blob === proof?.blob;
  useEffect(() => { setApproval(null); }, [objects, background, accountEmail]);
  const [accountReady, setAccountReady] = useState(false);
  const [verification, setVerification] = useState<{
    kind: "pending" | "success" | "error" | "cancelled";
    text: string;
    orderId?: string;
    testMode?: boolean;
    amountPaidCents?: number;
    currency?: string;
  } | null>(null);
  const [verificationAttempt, setVerificationAttempt] = useState(0);
  const [orderArtworkUrl, setOrderArtworkUrl] = useState<string | null>(null);
  const [orderArtworkError, setOrderArtworkError] = useState("");
  useEffect(() => {
    if (!accountReady) return;
    const params = new URLSearchParams(window.location.search);
    const checkoutStatus = params.get("checkout") ?? params.get("test_checkout");
    if (checkoutStatus === "cancelled") {
      setVerification({kind: "cancelled", text: "Checkout canceled. If you completed payment, check My Orders before trying again."});
      return;
    }
    if (checkoutStatus !== "success") return;
    const sessionId = params.get("session_id");
    if (!sessionId) {
      setVerification({kind: "error", text: "Missing checkout session."});
      return;
    }
    let cancelled = false;
    setVerification({kind: "pending", text: "Verifying your payment..."});
    void (async () => {
      try {
        const {data: {session}, error} = await supabase.auth.getSession();
        if (error || !session?.access_token) throw new Error("Sign in to the same account through My Designs, then retry verification.");
        const response = await fetch("/api/mouse-pad-test-verify", {
          method: "POST",
          headers: {"Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`},
          body: JSON.stringify({sessionId}),
          cache: "no-store",
        });
        const result = await response.json();
        if (!response.ok || result.success !== true || typeof result.testMode !== "boolean" || result.testMode !== sessionId.startsWith("cs_test_") || result.paymentVerified !== true || result.designApprovalVerified !== true || result.orderRecorded !== true || result.fulfillmentEnabled !== false || typeof result.orderId !== "string") {
          throw new Error(result.error || "Order verification failed.");
        }
        if (!cancelled) setVerification({
          kind: "success",
          text: result.testMode ? "Test payment verified. No real charge or production order." : "Payment and order verified.",
          orderId: result.orderId,
          testMode: result.testMode,
          amountPaidCents: Number.isSafeInteger(result.amountPaid) && result.amountPaid >= 0 ? result.amountPaid : undefined,
          currency: typeof result.currency === "string" ? result.currency : undefined,
        });
      } catch (err) {
        if (!cancelled) setVerification({kind: "error", text: err instanceof Error ? err.message : "Unable to verify order."});
      }
    })();
    return () => { cancelled = true; };
  }, [accountReady, accountEmail, verificationAttempt]);

  // Fetch only the approved artwork stored against the verified order.
  // Do not show a new blank editor as if it were the purchased print file.
  useEffect(() => {
    const orderId = verification?.kind === "success" ? verification.orderId : undefined;
    if (!orderId) return;
    let active = true;
    let objectUrl: string | null = null;
    setOrderArtworkUrl(null);
    setOrderArtworkError("");
    void (async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error || !session?.access_token) throw new Error("Sign in again to see the saved order artwork.");
        const response = await fetch("/api/order-artwork?orderId=" + encodeURIComponent(orderId), {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: "no-store",
        });
        if (!response.ok) {
          const result = await response.json().catch(() => null);
          throw new Error(result?.error || "Unable to retrieve the order's approved artwork.");
        }
        const blob = await response.blob();
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setOrderArtworkUrl(objectUrl);
      } catch (err) {
        if (active) setOrderArtworkError(err instanceof Error ? err.message : "Unable to load your saved order artwork.");
      }
    })();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [verification?.kind, verification?.orderId]);

  const [accountId, setAccountId] = useState<string | null>(null);
  const [savedDesigns, setSavedDesigns] = useState<{id: string; title: string; thumbnail: string | null; product_type: string}[]>([]);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [designTitle, setDesignTitle] = useState("My Mouse Pad");
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  const [designRefresh, setDesignRefresh] = useState(0);
  const openedLink = useRef<string | null>(null);
  const [designsLoading, setDesignsLoading] = useState(false);
  const [designsError, setDesignsError] = useState("");
  const [importing, setImporting] = useState(false);
  const accountRef = useRef<string | null>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      accountRef.current = session?.user.id ?? null;
      setAccountId(accountRef.current);
      setAccountEmail(session?.user.email ?? null);
      setAccountReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem("novea-return-to-design-v1","/creative-studio/products/mouse-pad"); } catch {}
  }, []);
  // Let the whole artwork scroll into view before pinning its bottom edge.
  // A negative sticky offset handles workspaces taller than the viewport;
  // shorter workspaces stay fully visible with a normal top margin.
  const stickyWorkspaceRef = useRef<HTMLElement>(null);
  const [stickyWorkspaceTop, setStickyWorkspaceTop] = useState(20);
  useEffect(() => {
    const card = stickyWorkspaceRef.current;
    if (!card) return;
    const updateStickyPosition = () => {
      const cardHeight = card.getBoundingClientRect().height;
      const viewportHeight = window.innerHeight;
      const nextTop = Math.min(20, viewportHeight - cardHeight - 20);
      setStickyWorkspaceTop(current =>
        Math.abs(current - nextTop) < 1 ? current : nextTop);
    };
    updateStickyPosition();
    const observer = new ResizeObserver(updateStickyPosition);
    observer.observe(card);
    window.addEventListener("resize", updateStickyPosition);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateStickyPosition);
    };
  }, []);

  const previewRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const drag = useRef<DragState | null>(null);
  const imageUrls = useRef<string[]>([]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("novea-studio-product-handoff-v1");
      if (!raw) return;
      const transfer = JSON.parse(raw) as {src?:string;width?:number;height?:number};
      if (typeof transfer.src !== "string" || !/^data:image\/png;base64,/.test(transfer.src) ||
          transfer.src.length > 4_500_000 || typeof transfer.width !== "number" || typeof transfer.height !== "number" ||
          !Number.isFinite(transfer.width) || !Number.isFinite(transfer.height) ||
          transfer.width < 1 || transfer.height < 1 || transfer.width > 5000 || transfer.height > 5000)
        throw new Error("Could not import the colored artwork.");
      const aspect = transfer.width / transfer.height;
      const scale = Math.max(10,Math.min(92,92 * aspect * PRINT_HEIGHT / PRINT_WIDTH));
      const photo:DesignObject = {id:1,type:"photo",src:transfer.src,x:50,y:50,scale,rotation:0,
        font:"Arial",color:"#222222",bold:false,italic:false,fit:"contain",aspect};
      setObjects([photo]);
      setSelected(null);
      nextId.current = 2;
      sessionStorage.removeItem("novea-studio-product-handoff-v1");
      setMessage("Your colored artwork was added. Adjust its placement before checkout.");
    } catch {
      setError("Could not import the colored artwork. Download it from Creative Studio and upload it here.");
    }
  }, []);

  const active = objects.find(
    (obj) => obj.id === selected
  );

  const activeIndex = objects.findIndex(
    (obj) => obj.id === selected
  );

  useEffect(() => {
    return () => {
      imageUrls.current.forEach((url) =>
        URL.revokeObjectURL(url)
      );
    };
  }, []);

  function selectObject(id: number) {
    setSelected(id);
    previewRef.current?.focus({
      preventScroll: true,
    });
  }

  function updateObject(
    id: number,
    changes: Partial<DesignObject>
  ) {
    setObjects((previous) =>
      previous.map((obj) =>
        obj.id === id
          ? { ...obj, ...changes }
          : obj
      )
    );
    setMessage("");
  }

  // One photo placement action for the workspace and finished-product preview.
  // Prefer the selected photo, otherwise use the topmost photo in the design.
  const placementPhoto = active?.type === "photo" ? active :
    [...objects].reverse().find(obj => obj.type === "photo");
  async function applyPhotoPlacement(mode: "cover" | "contain") {
    const target = placementPhoto;
    if (!target?.src || checkoutLock.current || importing || testingCheckout) return;
    if (mode === "cover") {
      updateObject(target.id, {
        fit: "cover", aspect: RATIO, scale: 100, x: 50, y: 50, rotation: 0
      });
      setSelected(target.id);
      return;
    }
    try {
      const image = await loadImage(target.src);
      const imageAspect = image.naturalWidth / image.naturalHeight;
      updateObject(target.id, {
        fit: "contain", aspect: imageAspect,
        scale: 92 * Math.min(1, imageAspect / RATIO),
        x: 50, y: 50, rotation: 0
      });
      setSelected(target.id);
    } catch {
      setError("Unable to fit this photo. Please upload it again.");
    }
  }

  function deleteObject(id: number) {
    setObjects((previous) =>
      previous.filter((obj) => obj.id !== id)
    );

    setSelected((previous) =>
      previous === id ? null : previous
    );

    setMessage("");

    if (fileRef.current) {
      fileRef.current.value = "";
    }

    previewRef.current?.focus({
      preventScroll: true,
    });
  }

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (checkoutLock.current || saveLock.current) return;
      const target = e.target as HTMLElement | null;

      if (
        target?.closest(
          "input, textarea, select, [contenteditable='true']"
        )
      ) {
        return;
      }

      if (
        selected !== null &&
        (e.key === "Delete" || e.key === "Backspace")
      ) {
        e.preventDefault();

        setObjects((previous) =>
          previous.filter(
            (obj) => obj.id !== selected
          )
        );

        setSelected(null);
        setMessage("");

        if (fileRef.current) {
          fileRef.current.value = "";
        }
      }

      if (e.key === "Escape") {
        setSelected(null);
      }
    }

    window.addEventListener("keydown", handleKey);

    return () =>
      window.removeEventListener("keydown", handleKey);
  }, [selected]);

  useEffect(() => {
    let cancelled = false;
    setSavedDesigns([]);
    setDesignsError("");
    setDesignsLoading(!!accountId);
    if (accountId) {
      void (async () => {
        try {
          const { data, error } = await supabase.from("saved_designs")
            .select("id,title,product_type,thumbnail:design_data->>thumbnail")
            .eq("user_id", accountId).in("product_type", ["creative-studio", "mouse-pad"])
            .order("updated_at", { ascending: false });
          if (error) throw error;
          if (!cancelled) setSavedDesigns(data ?? []);
        } catch {
          if (!cancelled) setDesignsError("Unable to load saved designs. Refresh to try again.");
        } finally {
          if (!cancelled) setDesignsLoading(false);
        }
      })();
    }
    return () => { cancelled = true; };
  }, [accountId, designRefresh]);

  useEffect(() => {
    setSavedId(null);
    setDesignTitle("My Mouse Pad");
    openedLink.current = null;
  }, [accountId]);

  useEffect(() => {
    if (!accountId || designsLoading) return;
    const id = new URLSearchParams(window.location.search).get("saved");
    if (id && openedLink.current !== id && savedDesigns.some(d => d.id === id && d.product_type === "mouse-pad")) {
      openedLink.current = id;
      void importSavedDesign(id);
    }
  }, [accountId, designsLoading, savedDesigns]);

  async function saveProductDesign(asNew: boolean) {
    if (saveLock.current || checkoutLock.current || importing || !accountId || !hasArtwork) return;
    const owner = accountId;
    const title = designTitle.trim() || "My Mouse Pad";
    saveLock.current = true;
    setSaving(true); setError(""); setMessage("");
    try {
      const layers = await Promise.all(objects.map(async obj => {
        if (obj.type !== "photo" || !obj.src || !obj.src.startsWith("blob:")) return {...obj};
        const blob = await (await fetch(obj.src)).blob();
        const src = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Unable to save photo."));
          reader.readAsDataURL(blob);
        });
        return {...obj, src};
      }));
      const blob = await generatePrintArtwork();
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = 360; canvas.height = Math.round(360 / RATIO);
      const ctx = canvas.getContext("2d");
      if (!ctx) { bitmap.close(); throw new Error("Unable to create thumbnail."); }
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      const design_data = {version: 1, format: "keepsake-layers", background, objects: layers, thumbnail: canvas.toDataURL("image/jpeg", .8)};
      if (new Blob([JSON.stringify(design_data)]).size > 8 * 1024 * 1024) throw new Error("Design is too large to save. Try smaller photos.");
      if (accountRef.current !== owner) throw new Error("Account changed. Please try again.");
      const values = {title, design_data, updated_at: new Date().toISOString()};
      const query = !asNew && savedId
        ? supabase.from("saved_designs").update(values).eq("id", savedId).eq("user_id", owner).eq("product_type", "mouse-pad")
        : supabase.from("saved_designs").insert({...values, user_id: owner, product_type: "mouse-pad"});
      const {data, error} = await query.select("id").single();
      if (error || !data) throw new Error("Unable to save design. Please try again.");
      if (accountRef.current !== owner) return;
      setSavedId(data.id); setDesignTitle(title); setDesignRefresh(n => n + 1);
      setMessage("Mouse pad design saved. Your original artwork is unchanged.");
    } catch (err) {
      if (accountRef.current === owner) setError(err instanceof Error ? err.message : "Unable to save design.");
    } finally { saveLock.current = false; setSaving(false); }
  }

  async function importSavedDesign(id: string) {
    if (importing || saveLock.current || checkoutLock.current || !accountId) return;
    const owner = accountId;
    setImporting(true);
    setDesignsError("");
    try {
      const { data, error } = await supabase.from("saved_designs")
        .select("design_data,title,product_type").eq("id", id).eq("user_id", owner)
        .in("product_type", ["creative-studio", "mouse-pad"]).single();
      if (error || !data) throw new Error("Unable to open this design.");
      const d = data.design_data;
      if (data.product_type === "mouse-pad") {
        if (!d || d.version !== 1 || d.format !== "keepsake-layers" || !Array.isArray(d.objects) || !/^#[0-9a-f]{6}$/i.test(d.background)) throw new Error("Unsupported mouse pad design.");
        const layers: DesignObject[] = d.objects.map((obj: DesignObject) => {
          if (!obj || !["photo", "text"].includes(obj.type) || ![obj.x,obj.y,obj.scale,obj.rotation].every(Number.isFinite) || obj.scale <= 0 || (obj.type === "photo" && !/^data:image\/(png|jpeg|webp);base64,/i.test(obj.src || ""))) throw new Error("Invalid saved layer.");
          return {...obj, id: nextId.current++};
        });
        if (accountRef.current !== owner) return;
        if (objects.length && !window.confirm("Replace the current mouse pad design?")) return;
        setObjects(layers); setBackground(d.background); setSelected(null);
        setSavedId(id); setDesignTitle(data.title || "My Mouse Pad");
        setError(""); setMessage("Mouse pad design reopened for editing.");
        return;
      }
      if (!d || d.version !== 1 || !Array.isArray(d.items) || !Number.isInteger(d.w) || !Number.isInteger(d.h) || d.w < 1 || d.h < 1 || d.w > 1200 || d.h > 1200 || typeof d.ink !== "string") throw new Error("Unsupported saved design.");
      await document.fonts.ready;
      const factor = Math.max(PRINT_WIDTH / d.w, PRINT_HEIGHT / d.h);
      const layers: DesignObject[] = [];
      function photo(src: string, x: number, y: number, w: number, h: number, rotation = 0, flipX = false, flipY = false) {
        layers.push({ id: nextId.current++, type: "photo", src,
          x: 50 + (x-d.w/2)*factor/PRINT_WIDTH*100,
          y: 50 + (y-d.h/2)*factor/PRINT_HEIGHT*100,
          scale: w*factor/PRINT_WIDTH*100, aspect: w/h, rotation,
          font: "Arial", color: "#222222", bold: false, italic: false, fit: "cover", flipX, flipY });
      }
      if (d.backImage) {
        const im = await loadImage(d.backImage);
        const k = Math.max(d.w/im.width, d.h/im.height);
        photo(d.backImage, d.w/2, d.h/2, im.width*k, im.height*k);
      }
      const ink = await loadImage(d.ink);
      const inkCanvas = document.createElement("canvas");
      inkCanvas.width = d.w; inkCanvas.height = d.h;
      const inkCtx = inkCanvas.getContext("2d");
      if (!inkCtx) throw new Error("Unable to read drawing.");
      inkCtx.drawImage(ink, 0, 0);
      const pixels = inkCtx.getImageData(0, 0, d.w, d.h).data;
      let hasInk = false;
      let solidInk = pixels[3] === 255;
      for (let j=0; j<pixels.length; j+=4) {
        if (pixels[j+3]) hasInk = true;
        if (pixels[j] !== pixels[0] || pixels[j+1] !== pixels[1] || pixels[j+2] !== pixels[2] || pixels[j+3] !== 255) solidInk = false;
      }
      // A completely uniform opaque drawing on a blank studio canvas is a fill,
      // not a photograph. Import it as the editable product background.
      const useInkAsBackground = solidInk && !d.backImage && !d.items.some((i: {kind: string}) => i.kind === "photo");
      const inkBackground = "#" + Array.from(pixels.slice(0, 3)).map(v => v.toString(16).padStart(2, "0")).join("");
      let drawn = false;
      function addInk() { if (!drawn && hasInk && !useInkAsBackground) photo(d.ink, d.w/2, d.h/2, d.w, d.h); drawn = true; }
      for (const i of d.items) {
        if (!i.background) addInk();
        if (i.kind === "photo") {
          await loadImage(i.src);
          photo(i.src, i.x, i.y, i.w, i.h, i.angle, !!i.flipX, !!i.flipY);
        } else if (i.kind === "text") {
          layers.push({ id: nextId.current++, type: "text", text: i.text,
            x: 50+(i.x-d.w/2)*factor/PRINT_WIDTH*100,
            y: 50+(i.y-d.h/2)*factor/PRINT_HEIGHT*100,
            scale: i.h*.8*factor/PRINT_WIDTH*100, rotation: i.angle,
            font: i.font, color: i.color, bold: !!i.bold, italic: !!i.italic,
            fit: "contain", textWidthRatio: i.w/(i.h*.8), align: i.align || "center", outline: !!i.outline, shadow: !!i.shadow });
        }
      }
      addInk();
      if (accountRef.current !== owner) return;
      if (objects.length && !window.confirm("Replace the current mouse pad design with this saved design?")) return;
      setBackground(useInkAsBackground ? inkBackground : !d.transparent && /^#[0-9a-f]{6}$/i.test(d.bg) ? d.bg : "#ffffff");
      setObjects(layers);
      setSavedId(null); setDesignTitle(`${data.title || "My Design"} - Mouse Pad`.slice(0, 100));
      setSelected(null);
      setError(""); setMessage("Saved design imported as editable layers.");
    } catch (err) {
      if (accountRef.current === owner) setDesignsError(err instanceof Error ? err.message : "Unable to import artwork.");
    } finally { setImporting(false); }
  }

  async function uploadArtwork(file?: File) {
    if (!file) return;
    if (fileRef.current) fileRef.current.value = "";
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please select a PNG, JPG or WebP image.");
      return;
    }

    setError("");
    setMessage("");
    const src = URL.createObjectURL(file);
    try {
      const image = await loadImage(src);
      const imageAspect = image.naturalWidth / image.naturalHeight;
      const fitScale = 92 * Math.min(1, imageAspect / RATIO);
      imageUrls.current.push(src);
      const id = nextId.current++;
      const photo: DesignObject = {
        id, type: "photo", src, x: 50, y: 50, scale: fitScale, rotation: 0,
        font: "Arial", color: "#222222", bold: false, italic: false,
        fit: "contain", aspect: imageAspect,
      };
      setObjects(previous => [photo, ...previous]);
      selectObject(id);
      setMessage("Whole photo added without cropping. Choose Fill Product to cover the entire mouse pad (edges may crop).");
    } catch {
      URL.revokeObjectURL(src);
      setError("Unable to open this photo. Try another PNG, JPG or WebP image.");
    }
  }

  useEffect(() => {
    function pasteArtwork(e: ClipboardEvent) {
      if (checkoutLock.current || saveLock.current || importing) return;
      const target = e.target;
      if (target instanceof HTMLElement &&
          target.closest('input, textarea, select, [contenteditable], [role="textbox"]')) return;
      for (const item of Array.from(e.clipboardData?.items ?? [])) {
        if (!/^image\/(png|jpeg|webp)$/.test(item.type)) continue;
        const image = item.getAsFile();
        if (!image) continue;
        e.preventDefault();
        void uploadArtwork(image);
        return;
      }
    }
    window.addEventListener("paste", pasteArtwork);
    return () => window.removeEventListener("paste", pasteArtwork);
  });

  function addText() {
    const id = nextId.current++;

    const textObject: DesignObject = {
      id,
      type: "text",
      text: "",
      x: 50,
      y: 50,
      scale: 7,
      rotation: 0,
      font: "Arial",
      color: "#222222",
      bold: false,
      italic: false,
      fit: "contain",
    };

    setObjects((previous) => [
      ...previous,
      textObject,
    ]);

    setSelected(id);
    setMessage("");

    requestAnimationFrame(() => {
      const field = document.getElementById(
        `text-input-${id}`
      ) as HTMLTextAreaElement | null;

      field?.focus();
    });
  }

  function startDrag(
    e: PointerEvent<HTMLElement>,
    obj: DesignObject,
    mode: "move" | "resize" | "rotate"
  ) {
    e.preventDefault();
    e.stopPropagation();

    if (!previewRef.current) return;

    selectObject(obj.id);

    const bounds =
      previewRef.current.getBoundingClientRect();

    const centerX =
      bounds.left + (obj.x / 100) * bounds.width;

    const centerY =
      bounds.top + (obj.y / 100) * bounds.height;

    const dx = e.clientX - centerX;
    const dy = e.clientY - centerY;

    drag.current = {
      id: obj.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      centerX,
      centerY,
      distance: Math.max(1, Math.hypot(dx, dy)),
      angle: Math.atan2(dy, dx),
      original: { ...obj },
    };

    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function moveDrag(e: PointerEvent<HTMLElement>) {
    if (!drag.current || !previewRef.current) return;

    const d = drag.current;

    const bounds =
      previewRef.current.getBoundingClientRect();

    if (d.mode === "move") {
      updateObject(d.id, {
        x: Math.max(
          0,
          Math.min(
            100,
            d.original.x +
              ((e.clientX - d.startX) / bounds.width) *
                100
          )
        ),
        y: Math.max(
          0,
          Math.min(
            100,
            d.original.y +
              ((e.clientY - d.startY) / bounds.height) *
                100
          )
        ),
      });
    }

    if (d.mode === "resize") {
      const distance = Math.hypot(
        e.clientX - d.centerX,
        e.clientY - d.centerY
      );

      const scale =
        d.original.scale * (distance / d.distance);

      updateObject(d.id, {
        scale: Math.max(
          d.original.type === "text" ? 1 : 5,
          Math.min(
            d.original.type === "text" ? 40 : 300,
            scale
          )
        ),
      });
    }

    if (d.mode === "rotate") {
      const angle = Math.atan2(
        e.clientY - d.centerY,
        e.clientX - d.centerX
      );

      updateObject(d.id, {
        rotation:
          d.original.rotation +
          ((angle - d.angle) * 180) / Math.PI,
      });
    }
  }

  function stopDrag() {
    drag.current = null;
  }

  function editText(id: number) {
    setSelected(id);

    requestAnimationFrame(() => {
      const field = document.getElementById(
        `text-input-${id}`
      ) as HTMLTextAreaElement | null;

      field?.focus();
      field?.select();
    });
  }

  function moveLayer(id: number, direction: number) {
    setObjects((previous) => {
      const result = [...previous];

      const index = result.findIndex(
        (obj) => obj.id === id
      );

      const next = index + direction;

      if (
        index < 0 ||
        next < 0 ||
        next >= result.length
      ) {
        return previous;
      }

      const [item] = result.splice(index, 1);
      result.splice(next, 0, item);

      return result;
    });

    setMessage("");

    previewRef.current?.focus({
      preventScroll: true,
    });
  }

  async function generatePrintArtwork(previewScale = 1): Promise<Blob> {
    const canvas = document.createElement("canvas");

    canvas.width = Math.round(PRINT_WIDTH * previewScale);
    canvas.height = Math.round(PRINT_HEIGHT * previewScale);

    const ctx = canvas.getContext("2d");

    if (!ctx) {
      throw new Error("Unable to create print artwork.");
    }

    ctx.scale(previewScale, previewScale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    ctx.fillStyle = background;
    ctx.fillRect(
      0,
      0,
      PRINT_WIDTH,
      PRINT_HEIGHT
    );

    await document.fonts.ready;

    for (const obj of objects) {
      const x = (obj.x / 100) * PRINT_WIDTH;
      const y = (obj.y / 100) * PRINT_HEIGHT;

      ctx.save();

      ctx.translate(x, y);
      ctx.rotate((obj.rotation * Math.PI) / 180);

      if (obj.type === "photo" && obj.src) {
        const image = await loadImage(obj.src);

        const boxWidth =
          (obj.scale / 100) * PRINT_WIDTH;

        const boxHeight = boxWidth / (obj.aspect || RATIO);

        const imageRatio =
          obj.fit === "cover"
            ? Math.max(
                boxWidth / image.naturalWidth,
                boxHeight / image.naturalHeight
              )
            : Math.min(
                boxWidth / image.naturalWidth,
                boxHeight / image.naturalHeight
              );

        const imageWidth =
          image.naturalWidth * imageRatio;

        const imageHeight =
          image.naturalHeight * imageRatio;

        ctx.beginPath();

        ctx.rect(
          -boxWidth / 2,
          -boxHeight / 2,
          boxWidth,
          boxHeight
        );

        ctx.clip();

        ctx.scale(obj.flipX ? -1 : 1, obj.flipY ? -1 : 1);
        ctx.drawImage(
          image,
          -imageWidth / 2,
          -imageHeight / 2,
          imageWidth,
          imageHeight
        );
      }

      if (obj.type === "text" && obj.text) {
        const fontSize =
          (obj.scale / 100) * PRINT_WIDTH;

        ctx.font =
          `${obj.italic ? "italic " : ""}` +
          `${obj.bold ? "bold " : ""}` +
          `${fontSize}px "${obj.font}"`;

        ctx.fillStyle = obj.color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        if (obj.textWidthRatio) {
          const width = fontSize * obj.textWidthRatio;
          ctx.textAlign = obj.align || "center";
          const tx = obj.align === "left" ? -width/2 : obj.align === "right" ? width/2 : 0;
          if (obj.shadow) { ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = fontSize*.08; ctx.shadowOffsetX = fontSize*.06; ctx.shadowOffsetY = fontSize*.06; }
          if (obj.outline) { ctx.strokeStyle = obj.color.toLowerCase() === "#000000" ? "white" : "black"; ctx.lineWidth = fontSize*.05; ctx.strokeText(obj.text, tx, 0, width); }
          ctx.fillText(obj.text, tx, 0, width);
          ctx.restore();
          continue;
        }
        const lines = wrapText(
          ctx,
          obj.text,
          PRINT_WIDTH * 0.95
        );

        const lineHeight = fontSize * 1.2;

        const startY =
          -((lines.length - 1) * lineHeight) / 2;

        lines.forEach((line, index) => {
          ctx.fillText(
            line,
            0,
            startY + index * lineHeight
          );
        });
      }

      ctx.restore();
    }

    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(
            new Error("Unable to export your design.")
          );
        }
      }, "image/png");
    });
  }

  // An independent, lightweight product preview: never changes the full-resolution
  // print artwork or the customer's editable design.
  useEffect(() => {
    let cancelled = false;
    if (!hasArtwork) {
      setLivePreview(null);
      setLivePreviewError(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const previewBlob = await generatePrintArtwork(620 / PRINT_WIDTH);
        if (cancelled) return;
        setLivePreview(URL.createObjectURL(previewBlob));
        setLivePreviewError(false);
      } catch {
        if (!cancelled) setLivePreviewError(true);
      }
    }, 280);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [objects, background, hasArtwork]);

  // Customers must inspect the same full-resolution PNG that is uploaded to
  // their private order. Preparing it must never implicitly approve it.
  async function preparePrintProof() {
    if (proofLoading || checkoutLock.current || importing || testingCheckout || !hasArtwork) return;
    setCheckoutError("");
    setApproval(null);
    setProofLoading(true);
    const confirmedObjects = objects;
    const confirmedBackground = background;
    const confirmedOwner = accountEmail;
    try {
      const blob = await generatePrintArtwork();
      if (blob.size > LARGE_ARTWORK_LIMIT)
        throw new Error("This artwork is larger than 35 MB. Please choose a smaller photo.");
      setProof({objects: confirmedObjects, background: confirmedBackground, owner: confirmedOwner, blob, url: URL.createObjectURL(blob)});
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Unable to prepare your print proof.");
    } finally { setProofLoading(false); }
  }

  function confirmDesign(checked: boolean) {
    if (!checked) { setApproval(null); return; }
    if (proofLoading || checkoutLock.current || importing || testingCheckout || !hasArtwork || !proofCurrent || !proof) {
      setApproval(null);
      setCheckoutError("Prepare and inspect the exact print file before approving it.");
      return;
    }
    setCheckoutError("");
    setApproval({ objects, background, owner: accountEmail, blob: proof.blob });
  }

  async function startCheckout() {
    if (testingCheckout || checkoutLock.current) return;
    if (!approved || !approval || !proofCurrent) { setCheckoutError("Please confirm your finished design first."); return; }
    if (!objects.some(obj => obj.type === "photo" ? !!obj.src : !!obj.text?.trim())) {
      setCheckoutError("Please add artwork or text before checkout.");
      return;
    }
    if (!accountEmail) {
      setCheckoutError("Please sign in through My Designs before checkout.");
      return;
    }
    checkoutLock.current = true;
    setTestingCheckout(true);
    setCheckoutError("");
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token || session.user.id !== accountId || session.user.email !== accountEmail) {
        throw new Error("Please sign in through My Designs and try again.");
      }
      const authorization = `Bearer ${session.access_token}`;
      const blob = approval.blob;
      const saved = await uploadApprovedPrintArtwork(
        blob,"mouse-pad","71923",session.access_token
      );
      if (saved.success !== true || typeof saved.testMode !== "boolean" || typeof saved.artworkId !== "string" || typeof saved.artworkHash !== "string" || !/^[0-9a-f]{64}$/.test(saved.artworkHash)) {
        throw new Error("Unable to verify the approved print artwork.");
      }
      const checkoutBody={
        artworkId:saved.artworkId,artworkHash:saved.artworkHash,
        designApproved:true,approvalVersion:"1",shippingMethod
      };
      const headers={ "Content-Type":"application/json", Authorization:authorization };
      let response=await fetch("/api/mouse-pad-test-checkout",{
        method:"POST",headers,body:JSON.stringify(checkoutBody),cache:"no-store"
      });
      let data=await response.json();
      if(response.status===409&&data?.code==="REPEAT_PURCHASE_CONFIRMATION_REQUIRED"){
        const proceed=window.confirm(
          (data.sameDesign
            ?"You already purchased this exact mouse-pad design."
            :"You already purchased a mouse pad in the last seven days.")+
          "\n\nPlease check My Orders before making another payment."+
          "\n\nIf you intentionally want another mouse pad, your card will be charged "+
          (shippingMethod==="standard"?"$16.19":"$14.99")+
          " plus applicable tax only if you complete the new Stripe checkout."+
          "\n\nDo you want to buy ANOTHER mouse pad?"
        );
        if(!proceed){
          setCheckoutError("No new payment started. Review My Orders before trying again.");
          return;
        }
        response=await fetch("/api/mouse-pad-test-checkout",{
          method:"POST",headers,
          body:JSON.stringify({...checkoutBody,confirmRepeatPurchase:true}),
          cache:"no-store"
        });
        data=await response.json();
      }
      if (!response.ok || data.testMode !== saved.testMode || typeof data.url !== "string") {
        throw new Error(data.error || "Checkout failed.");
      }
      const url = new URL(data.url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com") {
        throw new Error("Unexpected checkout URL.");
      }
      window.location.assign(url.href);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Checkout failed.");
    } finally {
      checkoutLock.current = false;
      setTestingCheckout(false);
    }
  }

  async function downloadDesign() {
    setExporting(true);
    setError("");
    setMessage("");

    try {
      const blob = await generatePrintArtwork();
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = "NOVEA-Mouse-Pad-Design.png";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 30000);

      setMessage(
        "Your design is ready! 2925 × 2502 pixels."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to download your design."
      );
    } finally {
      setExporting(false);
    }
  }

  // Keep checkout returns separate from the editor. Never describe an unverified
  // payment as a confirmed order, and never equate customer design approval
  // with the owner's separate approval to manufacture.
  return verification && verification.kind !== "cancelled" ? (
    <main style={{minHeight:"100vh",background:"#FCF5EB",padding:"clamp(28px,6vw,72px) 18px",fontFamily:"Arial,sans-serif",color:"#49333B"}}>
      <section aria-label="Order confirmation" style={{maxWidth:820,margin:"0 auto",background:"#FFFFFF",border:"1px solid #E5DED5",borderRadius:22,padding:"clamp(26px,5vw,60px)",textAlign:"center",boxShadow:"0 12px 38px #0000000a"}}>
        <p style={{fontSize:14,letterSpacing:2,fontWeight:700,color:"#80546B",margin:"0 0 20px"}}>NOVÉA ODELIS</p>
        {verification.kind === "success" ? (
          <>
            <span aria-hidden="true" style={{display:"inline-grid",placeItems:"center",height:72,width:72,borderRadius:"50%",background:"#E0E6D9",color:"#426747",fontSize:42,marginBottom:18}}>✓</span>
            <h1 style={{fontSize:"clamp(34px,5vw,48px)",lineHeight:1.17,fontFamily:"Georgia,serif",color:"#652C46",margin:"0 0 18px"}}>{verification.testMode ? "Test Order Confirmed" : "Thank You for Your Order!"}</h1>
            <p role="status" style={{fontSize:21,lineHeight:1.55,margin:"0 0 24px"}}>{verification.testMode ? "Test payment verified. No real charge was made." : "Your payment was verified and your mouse pad order was recorded."}</p>
            <div style={{background:"#F7F2EB",borderRadius:14,padding:"22px",textAlign:"left",fontSize:17,lineHeight:1.9,margin:"0 auto 25px",maxWidth:610}}>
              <div><strong>Product:</strong> Personalized Mouse Pad</div>
              <div><strong>Payment:</strong> {verification.testMode ? "Test payment verified" : "Paid ✓"}</div>
              <div><strong>Artwork:</strong> Approved by customer ✓</div>
              {typeof verification.amountPaidCents === "number" && (
                <div><strong>Total paid:</strong> {(verification.amountPaidCents / 100).toLocaleString("en-US",{style:"currency",currency:(verification.currency || "USD").toUpperCase()})}</div>
              )}
              <div style={{overflowWrap:"anywhere"}}><strong>Order reference:</strong> {verification.orderId}</div>
            </div>
            <section aria-label="Artwork attached to this order" style={{border:"1px solid #DFD2C7",borderRadius:14,padding:"22px 18px",background:"#FFFCF8",margin:"0 auto 28px",maxWidth:650}}>
              <h2 style={{fontSize:25,fontFamily:"Georgia,serif",color:"#652C46",margin:"0 0 10px"}}>Artwork Attached to Your Order</h2>
              <p style={{fontSize:15,lineHeight:1.6,margin:"0 0 14px"}}>This is the saved print file for the order above, not the current editor or an example product photo.</p>
              {orderArtworkUrl ? (
                <img src={orderArtworkUrl} alt="Exact approved print artwork saved with this mouse pad order" style={{display:"block",width:"100%",height:"auto",maxWidth:440,margin:"0 auto",border:"1px solid #D6C7BC",borderRadius:10}} />
              ) : (
                <p role="status" style={{fontSize:16,padding:15,color:orderArtworkError?"#AA3333":"#66565D"}}>
                  {orderArtworkError ? orderArtworkError : "Retrieving the saved artwork from your paid order..."}
                </p>
              )}
              <p style={{fontSize:15,fontWeight:700,lineHeight:1.6,color:"#652C46",margin:"15px 0 0"}}>
                If this is not the artwork you ordered, please contact NOVÉA before production. Do not place a second order.
              </p>
            </section>
            <h2 style={{fontSize:24,fontFamily:"Georgia,serif",color:"#652C46",margin:"18px 0 10px"}}>What happens next?</h2>
            <p style={{fontSize:17,lineHeight:1.7,maxWidth:620,margin:"0 auto 27px"}}>
              {verification.testMode
                ? "This was a test order, so it will not be manufactured or shipped."
                : "Your artwork approval is recorded. NOVÉA reviews the order and separately approves production before sending it to our printing partner. Your order is not yet in production."}
            </p>
            <div style={{display:"flex",justifyContent:"center",gap:12,flexWrap:"wrap"}}>
              <Link href="/my-orders" style={{display:"inline-block",background:"#652C46",color:"white",padding:"15px 25px",borderRadius:28,textDecoration:"none",fontWeight:700,fontSize:17}}>View My Orders</Link>
              <Link href="/creative-studio/products" style={{display:"inline-block",background:"#F4EDE4",color:"#652C46",padding:"15px 25px",borderRadius:28,textDecoration:"none",fontWeight:700,fontSize:17}}>Explore More Products</Link>
            </div>
          </>
        ) : (
          <>
            <h1 style={{fontSize:"clamp(30px,5vw,42px)",fontFamily:"Georgia,serif",color:"#652C46",margin:"0 0 22px"}}>
              {verification.kind === "pending" ? "Checking Your Order" : "Order Verification Needs Attention"}
            </h1>
            <p role="status" style={{fontSize:19,lineHeight:1.65,maxWidth:620,margin:"0 auto 25px"}}>{verification.text}</p>
            {verification.kind === "error" && (
              <>
                <p style={{fontSize:16,lineHeight:1.6}}>Please don't pay again while we check this order.</p>
                <div style={{display:"flex",justifyContent:"center",gap:12,flexWrap:"wrap"}}>
                  <button type="button" onClick={() => setVerificationAttempt(n=>n+1)} style={{background:"#652C46",color:"white",border:0,borderRadius:25,padding:"13px 22px",fontSize:16,cursor:"pointer"}}>Retry Verification</button>
                  <Link href="/my-orders" style={{padding:"13px 22px",color:"#652C46",fontWeight:700}}>View My Orders</Link>
                  <Link href="/my-designs?from=design" style={{padding:"13px 22px",color:"#652C46"}}>Sign In</Link>
                </div>
              </>
            )}
          </>
        )}
      </section>
    </main>
  ) : (
    <main className="keepsake-page" inert={testingCheckout || saving || importing}>
      <Link
        href="/creative-studio/products"
        className="back"
      >
        Products · Choose another item
      </Link>

      <h1>Personalized Mouse Pad</h1>
      <p style={{maxWidth:850,margin:"10px auto 16px",textAlign:"center",
        padding:"12px 18px",background:"#fffdfb",border:"1px solid #EADBC8",
        borderRadius:12,color:"#652C46",fontSize:15,lineHeight:1.6}}>
        <strong>$14.99 for your finished personalized mouse pad</strong> with
        <span className="novea-free-shipping-text">FREE U.S. SHIPPING</span> included. Designing is free — add your artwork
        and review it before choosing whether to order. There is no design fee.
        Taxes are confirmed before payment.
      </p>
      <ChristmasDeliveryNotice />
      {verification && (
        <section style={{maxWidth: 850, margin: "16px auto", padding: 20, background: "white", border: "1px solid #d7d0c8", borderRadius: 12, textAlign: "center"}}>
          <strong>Order Confirmation</strong>
          <p role="status" className={verification.kind === "error" ? "error" : verification.kind === "success" ? "success" : "note"}>{verification.text}</p>
          {verification.kind === "error" && <><p><a href="/my-designs?from=design" target="_blank" rel="noopener noreferrer">My Designs / Sign In</a></p><button onClick={() => setVerificationAttempt(n => n + 1)}>Retry Verification</button></>}
          {verification.kind === "success" && <p className="note"><Link href="/my-orders">View My Orders</Link></p>}
        </section>
      )}


      <section aria-labelledby="novea-mouse-steps" style={{maxWidth:1150,margin:"18px auto 26px",background:"#FFFFFF",border:"1px solid #EADBC8",borderRadius:16,padding:"20px 24px"}}>
        <h2 id="novea-mouse-steps" style={{fontSize:24,color:"#652C46",margin:"0 0 14px",textAlign:"center"}}>How to make your mouse pad</h2>
        <ol style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:12,listStyle:"none",padding:0,margin:0}}>
          <li style={{background:"#FCF5EB",borderRadius:12,padding:14}}><strong style={{display:"block",color:"#652C46",marginBottom:6}}>1. Add a picture</strong>In the customization tools below, open <strong>Upload Artwork or Photo</strong> or <strong>Choose from My Designs</strong>. Your colored Creative Studio artwork appears automatically if you brought it here.</li>
          <li style={{background:"#FCF5EB",borderRadius:12,padding:14}}><strong style={{display:"block",color:"#652C46",marginBottom:6}}>2. Adjust your design</strong>Drag the photo across the mouse pad preview to move it. Use the corners to resize, choose <strong>Fit Whole Photo</strong> to show everything, or <strong>Fill Product</strong> to cover the mouse pad (edges can crop).</li>
          <li style={{background:"#FCF5EB",borderRadius:12,padding:14}}><strong style={{display:"block",color:"#652C46",marginBottom:6}}>3. Confirm your artwork</strong>Prepare the exact print file, inspect its colors, centering and safe margins, then approve it before checkout.</li>
          <li style={{background:"#FCF5EB",borderRadius:12,padding:14}}><strong style={{display:"block",color:"#652C46",marginBottom:6}}>4. Order only if you choose</strong>Designing is free. When you're happy with your design, sign in, choose U.S. shipping, and use <strong>Continue to Secure Checkout</strong> to pay. Stripe handles payment.</li>
        </ol>
        <p role="status" style={{fontWeight:700,color:"#477D6A",margin:"16px 0 8px",textAlign:"center"}}>
          {hasArtwork ? "✓ Your artwork is on the mouse pad. Adjust it below, then review the final preview." : "Start below: upload a photo, choose a saved design, or add artwork from Creative Studio."}
        </p>
        {hasArtwork && <p style={{textAlign:"center",margin:0}}><a href="#novea-confirm-mousepad" style={{color:"#652C46",fontWeight:700}}>Go to Review &amp; Order </a></p>}
      </section>

      <div className="workspace">
        <section ref={stickyWorkspaceRef} className="preview-section" style={{top:stickyWorkspaceTop}}>
          <h2>Your Mouse Pad Preview — Move &amp; Resize Here</h2>
          <p style={{fontWeight:700,textAlign:"center",margin:"10px 0 3px"}}>Choose how your photo fits the mouse pad</p>
          <div aria-label="Photo placement options" style={{display:"flex",flexWrap:"wrap",justifyContent:"center",gap:9,margin:"8px auto 6px"}}>
              <button type="button" disabled={!placementPhoto || importing || testingCheckout}
                onClick={() => { void applyPhotoPlacement("cover"); }}
                style={{flex:"1 1 165px",maxWidth:240,minHeight:46,padding:"11px 14px",borderRadius:10,border:"1px solid #652c46",fontWeight:700,background:placementPhoto?.fit === "cover" ? "#652c46" : "#fff",color:placementPhoto?.fit === "cover" ? "#fff" : "#652c46",cursor:"pointer"}}>
                Fill Entire Product
              </button>
              <button type="button" disabled={!placementPhoto || importing || testingCheckout}
                onClick={() => { void applyPhotoPlacement("contain"); }}
                style={{flex:"1 1 165px",maxWidth:240,minHeight:46,padding:"11px 14px",borderRadius:10,border:"1px solid #652c46",fontWeight:700,background:placementPhoto?.fit === "contain" ? "#652c46" : "#fff",color:placementPhoto?.fit === "contain" ? "#fff" : "#652c46",cursor:"pointer"}}>
                Show Full Photo
              </button>
            </div>
            <p className="note" style={{textAlign:"center",margin:"6px 0 18px"}}>
              Fill enlarges the photo to cover the whole printable area (edges may crop). Show Full Photo keeps every edge visible.
            </p>

          

          <div className="preview-toolbar">
            <button
              disabled={!active}
              onClick={() => {
                if (active) {
                  updateObject(active.id, {
                    x: 50,
                    y: 50,
                  });
                  selectObject(active.id);
                }
              }}
            >
              Center
            </button>

            <button
              disabled={!active}
              onClick={() => {
                if (active) {
                  updateObject(active.id, {
                    rotation: 0,
                  });
                  selectObject(active.id);
                }
              }}
            >
              Reset Rotation
            </button>

            <button
              disabled={
                !active ||
                activeIndex === objects.length - 1
              }
              onClick={() => {
                if (active) moveLayer(active.id, 1);
              }}
            >
              Bring Forward
            </button>

            <button
              disabled={!active || activeIndex <= 0}
              onClick={() => {
                if (active) moveLayer(active.id, -1);
              }}
            >
              Send Backward
            </button>

            <button
              className="danger"
              disabled={!active}
              onClick={() => {
                if (active) deleteObject(active.id);
              }}
            >
              Delete Selected
            </button>
          </div>

          <div
            ref={previewRef}
            tabIndex={0}
            aria-label="Mouse pad design workspace"
            className="mouse-pad"
            style={{ background }}
            onPointerDown={() => {
              setSelected(null);
              previewRef.current?.focus({
                preventScroll: true,
              });
            }}
          >
            {objects.length === 0 && (
              <span className="placeholder">
                Your creation goes here
              </span>
            )}

            {objects.map((obj, index) => (
              <div
                key={obj.id}
                className={`design-object ${
                  obj.type === "photo"
                    ? "photo-object"
                    : "text-object"
                } ${
                  selected === obj.id ? "active" : ""
                }`}
                style={{
                  zIndex: index + 1,
                  left: `${obj.x}%`,
                  top: `${obj.y}%`,
                  transform: `translate(-50%, -50%) rotate(${obj.rotation}deg)`,
                  width:
                    obj.type === "photo"
                      ? `${obj.scale}%`
                      : "max-content",
                  aspectRatio: obj.type === "photo" ? (obj.aspect || RATIO) : undefined,
                  fontSize: `${obj.scale}cqw`,
                  textAlign: obj.align || "center",
                  textShadow: obj.shadow ? "0.06em 0.06em 0.08em #0008" : undefined,
                  WebkitTextStroke: obj.outline ? `0.035em ${obj.color.toLowerCase() === "#000000" ? "white" : "black"}` : undefined,
                  fontFamily: obj.font,
                  color: obj.color,
                  fontWeight: obj.bold ? 700 : 400,
                  fontStyle: obj.italic
                    ? "italic"
                    : "normal",
                }}
                onPointerDown={(e) =>
                  startDrag(e, obj, "move")
                }
                onPointerMove={moveDrag}
                onPointerUp={stopDrag}
                onPointerCancel={stopDrag}
                onDoubleClick={() => {
                  if (obj.type === "text") {
                    editText(obj.id);
                  }
                }}
              >
                {obj.type === "photo" ? (
                  <img
                    src={obj.src}
                    alt="Your uploaded artwork"
                    draggable={false}
                    style={{ objectFit: obj.fit, transform: `scale(${obj.flipX ? -1 : 1}, ${obj.flipY ? -1 : 1})` }}
                  />
                ) : (
                  <span
                    className={
                      !obj.text ? "empty-text" : ""
                    }
                  >
                    {obj.text || "\u00A0"}
                  </span>
                )}

                {selected === obj.id && (
                  <>
                    {["tl", "tr", "bl", "br"].map(
                      (corner) => (
                        <div
                          key={corner}
                          className={`handle ${corner}`}
                          title="Drag to resize"
                          onPointerDown={(e) =>
                            startDrag(e, obj, "resize")
                          }
                        />
                      )
                    )}

                    <div className="rotate-line" />

                    <div
                      className="rotate-handle"
                      title="Drag to rotate"
                      onPointerDown={(e) =>
                        startDrag(e, obj, "rotate")
                      }
                    >
                      ↻
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

            <p className="note">
            Click an object to select it. Drag to move,
            use corners to resize and ↻ to rotate.
          </p>

          <p className="note">
            Press Delete on your keyboard to remove a
            selected object.
          </p>

          <p className="note">
            9 × 8 inches · Rectangular mouse pad
          </p>

          <p className="note">
            Digital preview only. Final printed appearance
            may vary.
          </p>

          <button
            className="download"
            disabled={exporting || objects.length === 0}
            onClick={downloadDesign}
          >
            {exporting
              ? "Preparing Your Design..."
              : "Download My Design"}
          </button>

          <div style={{marginTop: 16}}>
            {accountId ? <>
              <label htmlFor="mouse-pad-title">Design name</label>
              <input id="mouse-pad-title" value={designTitle} maxLength={100} onChange={e => setDesignTitle(e.target.value)} style={{width: "100%", padding: 10, border: "1px solid #d7d0c8", borderRadius: 8, boxSizing: "border-box"}} />
              <div className="button-row" style={{marginTop: 10}}>
                <button className="primary" disabled={saving || importing || !hasArtwork} onClick={() => saveProductDesign(false)}>{saving ? "Saving..." : "Save Design"}</button>
                <button disabled={saving || importing || !hasArtwork} onClick={() => saveProductDesign(true)}>Save as New Design</button>
              </div>
              <p className="note">{savedId ? "Save Design updates this mouse pad. Save as New Design creates a separate copy." : "Your mouse pad will be saved separately from the original artwork."}</p>
            </> : <p className="note"><Link href="/my-designs?from=design" target="_blank">Sign in</Link> to save an editable design.</p>}
          </div>
          {message && (
            <p className="success" role="status">
              {message}
            </p>
          )}

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </section>

        <section className="controls">
          <h2>Customize Your Mouse Pad</h2>
          <section className="live-mouse-preview" aria-label="Live mouse pad product preview">
            <h3>Live Mouse Pad Preview</h3>
            <p className="note">Your design on the finished mouse-pad shape. Updates automatically as you edit.</p>
            <div className="live-mouse-preview-scene">
              <div className="live-mouse-preview-pad">
                {(proofCurrent && proof ? proof.url : livePreview) ? (
                  <img src={proofCurrent && proof ? proof.url : livePreview!} alt="Preview of the print design on a rectangular mouse pad" />
                ) : (
                  <span>{hasArtwork ? "Preparing your preview..." : "Add a photo or design to preview your mouse pad."}</span>
                )}
              </div>
            </div>
            {livePreviewError && <p className="error" role="status">Preview could not update. Your original design is still in the editor.</p>}
            <p className="note">Digital product illustration. Actual material and printed colors may vary.</p>
          </section>

          <details open>
            <summary>Choose from My Designs</summary>
            <div className="tool-content">
              {!accountReady ? <p>Checking account...</p> : !accountId ? (
                <p><a href="/my-designs?from=design" target="_blank" rel="noopener noreferrer">Sign in / Create Account</a> to choose saved artwork.</p>
              ) : designsLoading ? <p>Loading your designs...</p> : (
                <>
                  {savedDesigns.length === 0 && !designsError && <p>No saved designs yet. <a href="/my-designs?from=design" target="_blank" rel="noopener noreferrer">Open My Designs</a>.</p>}
                  <div className="saved-grid">
                    {savedDesigns.map(design => (
                      <button key={design.id} className="saved-card" disabled={importing} onClick={() => importSavedDesign(design.id)}>
                        {design.thumbnail && /^data:image\/(png|jpeg|webp);base64,/.test(design.thumbnail) ? <img src={design.thumbnail} alt="" /> : <span className="saved-placeholder">Saved artwork</span>}
                        <strong>{design.title || "Untitled Design"}</strong>
                        <span>{design.product_type === "mouse-pad" ? "Edit mouse pad" : "Use this design"}</span>
                      </button>
                    ))}
                  </div>
                  {importing && <p role="status">Preparing your artwork...</p>}
                </>
              )}
              {designsError && <p className="error" role="alert">{designsError}</p>}
              <p className="note">Your original saved design stays unchanged.</p>
            </div>
          </details>
          <details open>
            <summary>Upload Artwork or Photo</summary>

            <div className="tool-content">
              <p className="note">Or copy an image, click outside any text box, and press Ctrl+V (Mac: ⌘V). The image becomes a movable, resizable artwork layer.</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) =>
                  uploadArtwork(e.target.files?.[0])
                }
              />

              {objects
                .filter((obj) => obj.type === "photo")
                .map((obj, index) => (
                  <div
                    key={obj.id}
                    className={`photo-row ${
                      selected === obj.id
                        ? "selected-card"
                        : ""
                    }`}
                  >
                    <img
                      src={obj.src}
                      alt={`Artwork ${index + 1}`}
                    />

                    <button
                      onClick={() => selectObject(obj.id)}
                    >
                      Photo {index + 1}
                    </button>

                    <button
                      className="danger"
                      onClick={() => deleteObject(obj.id)}
                    >
                      Delete
                    </button>
                  </div>
                ))}

              {active?.type === "photo" && (
                <>
                  <label>Photo placement: fit the whole image, or fill the mouse pad.</label>

                  <div className="button-row">
                    <button type="button" onClick={() => { void applyPhotoPlacement("cover"); }}>
                      Fill Entire Product
                    </button>
                    <button type="button" onClick={() => { void applyPhotoPlacement("contain"); }}>
                      Show Full Photo
                    </button>
                  </div>
                </>
              )}
            </div>
          </details>

          <details open>
            <summary>Personalize Your Product</summary>

            <div className="tool-content">
              {objects
                .filter((obj) => obj.type === "text")
                .map((obj, index) => (
                  <div
                    key={obj.id}
                    className={`text-card ${
                      selected === obj.id
                        ? "selected-card"
                        : ""
                    }`}
                  >
                    <div className="card-heading">
                      <button
                        onClick={() => selectObject(obj.id)}
                      >
                        Text {index + 1}
                      </button>

                      <button
                        className="danger"
                        onClick={() =>
                          deleteObject(obj.id)
                        }
                      >
                        Delete
                      </button>
                    </div>

                    <textarea
                      id={`text-input-${obj.id}`}
                      rows={2}
                      maxLength={200}
                      value={obj.text ?? ""}
                      placeholder="Type your text here..."
                      onFocus={() =>
                        setSelected(obj.id)
                      }
                      onChange={(e) =>
                        updateObject(obj.id, {
                          text: e.target.value,
                        })
                      }
                    />

                    {selected === obj.id && (
                      <>
                        <label>Font</label>

                        <select
                          value={obj.font}
                          onChange={(e) =>
                            updateObject(obj.id, {
                              font: e.target.value,
                            })
                          }
                        >
                          {fonts.map((font) => (
                            <option
                              key={font}
                              value={font}
                              style={{
                                fontFamily: font,
                              }}
                            >
                              {font}
                            </option>
                          ))}
                        </select>

                        <label>Formatting</label>

                        <div className="button-row">
                          <button
                            className={
                              obj.bold ? "selected" : ""
                            }
                            aria-pressed={obj.bold}
                            onClick={() => {
                              updateObject(obj.id, {
                                bold: !obj.bold,
                              });
                              selectObject(obj.id);
                            }}
                          >
                            <strong>B</strong>
                          </button>

                          <button
                            className={
                              obj.italic
                                ? "selected"
                                : ""
                            }
                            aria-pressed={obj.italic}
                            onClick={() => {
                              updateObject(obj.id, {
                                italic: !obj.italic,
                              });
                              selectObject(obj.id);
                            }}
                          >
                            <em>I</em>
                          </button>

                          <input
                            type="color"
                            aria-label="Text color"
                            value={obj.color}
                            onChange={(e) =>
                              updateObject(obj.id, {
                                color: e.target.value,
                              })
                            }
                          />
                        </div>

                        <label>Text Size</label>

                        <input
                          type="number"
                          min="1"
                          max="40"
                          step="0.5"
                          value={
                            Math.round(obj.scale * 10) /
                            10
                          }
                          onChange={(e) =>
                            updateObject(obj.id, {
                              scale: Math.max(
                                1,
                                Math.min(
                                  40,
                                  Number(e.target.value)
                                )
                              ),
                            })
                          }
                        />
                      </>
                    )}
                  </div>
                ))}

              <button
                className="primary"
                onClick={addText}
              >
                + Add Text
              </button>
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
                    onClick={() => {
                      setBackground(color);
                      setMessage("");
                    }}
                  />
                ))}

                <input
                  type="color"
                  aria-label="Custom background color"
                  value={background}
                  onChange={(e) => {
                    setBackground(e.target.value);
                    setMessage("");
                  }}
                />
              </div>
            </div>
          </details>

          <details>
            <summary>Object Layers</summary>

            <div className="tool-content">
              <p className="layer-note">
                Front to back. Select any object below,
                even if another object covers it.
              </p>

              {[...objects].reverse().map((obj) => (
                <button
                  key={obj.id}
                  className={`layer-row ${
                    selected === obj.id
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => selectObject(obj.id)}
                >
                  {obj.type === "photo"
                    ? `Photo ${
                        objects
                          .filter(
                            (item) => item.type === "photo"
                          )
                          .findIndex(
                            (item) => item.id === obj.id
                          ) + 1
                      }`
                    : obj.text || "Empty text"}
                </button>
              ))}

              {objects.length === 0 && (
                <p className="note">No objects added.</p>
              )}
            </div>
          </details>

          <AutoCloseProductDetails>
            <summary>Product Details</summary>

            <div className="tool-content">
              <p>Size: 9 × 8 inches</p>
              <p>Shape: Rectangle</p>
              <p>Full-color printed surface</p>
              <p>Artwork: 2925 × 2502 pixels</p>
            </div>
          </AutoCloseProductDetails>

          <section className="approval-panel" id="novea-confirm-mousepad" style={{scrollMarginTop:24}}>
            <h2>Step 3: Confirm Your Design</h2>
            <p>First prepare and inspect the exact full-resolution print file. Then approve that image for printing.</p>
            {!proofCurrent && (
              <button type="button" onClick={() => { void preparePrintProof(); }}
                disabled={!hasArtwork || proofLoading || testingCheckout || importing}
                style={{display:"block",width:"100%",maxWidth:420,margin:"12px auto",padding:"13px 18px",
                  background:"#652C46",color:"#fff",fontSize:16,fontWeight:700,border:0,borderRadius:9,cursor:"pointer"}}>
                {proofLoading ? "Preparing full-resolution print proof..." : "Prepare Final Print Proof"}
              </button>
            )}
            {proofCurrent && proof && (
              <section aria-label="Exact full-resolution print file for approval"
                style={{margin:"16px auto",padding:15,maxWidth:520,textAlign:"center",
                  background:"#fffdf9",border:"1px solid #d7b9c8",borderRadius:12}}>
                <h3 style={{fontSize:19,color:"#652C46",margin:"0 0 10px"}}>Final Print File — 2925 × 2502 pixels</h3>
                <p style={{fontSize:14,lineHeight:1.5}}>
                  This is the exact PNG that will be saved with your order and sent for production—not a product mockup.
                </p>
                <div style={{position:"relative",width:"100%",maxWidth:440,margin:"12px auto"}}>
                  <img src={proof.url} alt="Full-resolution print design showing its exact background, positioning, and edges"
                    style={{display:"block",width:"100%",height:"auto",border:"1px solid #b8a9a4",borderRadius:8}} />
                  <div aria-hidden="true" style={{position:"absolute",inset:"8%",border:"2px dashed #945e78",borderRadius:5,pointerEvents:"none"}} />
                </div>
                <p style={{fontSize:14,lineHeight:1.6}}>
                  The dashed line marks an approximate safe area and <strong>will not print</strong>.
                  Keep logos, faces, and text inside it so small production shifts cannot cut them off.
                  Background colors or full-bleed photos can extend to the edges.
                </p>
                <p style={{fontSize:14,lineHeight:1.6}}>
                  Selected canvas background: <strong>{background.toUpperCase()}</strong>.
                  An uploaded image may contain its own opaque background, which is not changed by the canvas color.
                  Check for unwanted light rectangles or mismatched colors.
                </p>
              </section>
            )}
            <label className="approval-label">
              <input type="checkbox" checked={approved}
                disabled={!proofCurrent || !hasArtwork || proofLoading || testingCheckout || importing}
                onChange={e => { confirmDesign(e.target.checked); }} />
              <span>I inspected the exact print file above. I approve its background, centering, size, and artwork for production.</span>
            </label>
            {proofLoading && <p className="note" role="status">Preparing the full-resolution print file…</p>}
            {!approved && hasArtwork && <p className="note">
              {!proofCurrent ? "Create a new print proof after each design or background change." : "Inspect the final print file above, then check the approval box."}
            </p>}
            {approved && <p className="success" role="status">✓ Exact print file reviewed and approved.</p>}
          </section>
          <ChristmasDeliveryNotice compact />
           <p className="note"><strong>$14.99 — <span className="novea-free-shipping-text">FREE U.S. SHIPPING</span></strong></p>
          <p className="note" role="status">{!accountReady ? "Checking account..." : accountEmail ? `Signed in as ${accountEmail}` : "Sign in to order your personalized mouse pad."}</p>
          <p className="note"><a href="/my-designs?from=design" target="_blank" rel="noopener noreferrer">{accountEmail ? "My Designs" : "Sign In / Create Account"}</a></p>
          {accountEmail && <section style={{border: "1px solid #d7d0c8", borderRadius: 12, padding: 16, marginBottom: 12}}>
            <h3>Shipping Options</h3>
            <label style={{display: "block", padding: "10px 0"}}>
              <input type="radio" name="shippingMethod" checked={shippingMethod === "economy"} disabled={testingCheckout} onChange={() => { setShippingMethod("economy"); setCheckoutError(""); }} /> Economy — FREE
            </label>
            <label style={{display: "block", padding: "10px 0"}}>
              <input type="radio" name="shippingMethod" checked={shippingMethod === "standard"} disabled={testingCheckout} onChange={() => { setShippingMethod("standard"); setCheckoutError(""); }} /> Standard — +$1.20
            </label>
            <p className="note"><strong>Total before tax: {shippingMethod === "standard" ? "$16.19" : "$14.99"}</strong></p>
            <p className="note">US shipping only. Standard shipping rates are verified at checkout. Final delivery may vary.</p>
          </section>}
          <p className="note" role="status" style={{fontWeight:700,color:"#652C46"}}>
            {!hasArtwork ? "To order: add a picture or text first." : !approved ? "Next: prepare the final print file, review it, and then check the approval box above." : !accountEmail ? "Next: sign in using My Designs." : "Your design is confirmed. You can continue to secure checkout."}
          </p>
          <p className="note"><strong>Real payment checkout:</strong> Your card is charged only if you complete payment on Stripe. Already purchased a mouse pad? Check <a href="/my-orders">My Orders</a> before paying again.</p>
          <button className="checkout" disabled={testingCheckout || importing || proofLoading || !accountReady || !accountEmail || !approved || verification?.kind === "pending" || verification?.kind === "error"} onClick={startCheckout}>
            {testingCheckout ? "Saving Artwork / Opening Stripe..." : "Continue to Secure Checkout"}
          </button>
          {checkoutError && <p className="error" role="alert">{checkoutError}</p>}
          <p className="note">Your approved print artwork is stored privately for your order. Download a copy before leaving. Payment is processed securely by Stripe. Orders are reviewed before manufacturing.</p>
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
          top: 20px;
          align-self: start;
        }

        h2 {
          font-size: 20px;
          margin: 0 0 20px;
        }

        .preview-section h2 {
          text-align: center;
        }

        .live-mouse-preview {
          padding: 14px;
          margin: 0 0 20px;
          border: 1px solid #e5ded5;
          border-radius: 12px;
          background: #fffdf9;
          text-align: center;
        }
        .live-mouse-preview h3 { margin: 0; color: #652c46; font-size: 18px; }
        .live-mouse-preview .note { margin: 8px 0; }
        .live-mouse-preview-scene {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px 12px 26px;
          background: linear-gradient(145deg, #f7f3ec, #e8ddd0);
          border-radius: 10px;
          min-height: 210px;
        }
        .live-mouse-preview-pad {
          width: min(100%, 285px);
          aspect-ratio: 2925 / 2502;
          background: #fff;
          border-radius: 14px;
          border: 3px solid #353334;
          box-shadow: 0 5px 0 #28292a, 0 13px 20px #0000002b;
          overflow: hidden;
          display: grid;
          place-items: center;
          box-sizing: border-box;
        }
        .live-mouse-preview-pad img { width: 100%; height: 100%; object-fit: fill; display: block; }
        .live-mouse-preview-pad span { padding: 18px; color: #776b70; font-size: 14px; }
        .preview-toolbar {
          display: flex;
          justify-content: center;
          gap: 8px;
          flex-wrap: wrap;
          margin-bottom: 18px;
        }

        .mouse-pad {
          width: 100%;
          aspect-ratio: 2925 / 2502;
          container-type: inline-size;
          border-radius: 18px;
          overflow: hidden;
          outline: 2px solid #555;
          box-shadow: 0 6px 12px #00000020;
          position: relative;
          isolation: isolate;
          display: flex;
          align-items: center;
          justify-content: center;
          touch-action: none;
          box-sizing: border-box;
        }

        .mouse-pad:focus-visible {
          outline: 2px solid #829caf;
        }

        .placeholder {
          color: #888;
          text-align: center;
          pointer-events: none;
        }

        .design-object {
          position: absolute;
          cursor: move;
          user-select: none;
          touch-action: none;
        }

        .photo-object {
          aspect-ratio: 2925 / 2502;
        }

        .photo-object img {
          width: 100%;
          height: 100%;
          display: block;
          pointer-events: none;
          user-select: none;
        }

        .text-object {
          text-align: center;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          max-width: 95%;
          min-width: 28px;
          min-height: 20px;
          line-height: 1.2;
        }

        .empty-text {
          display: inline-block;
          min-width: 28px;
        }

        .active {
          outline: 2px solid #347caf;
          box-shadow: 0 0 0 3px white;
        }

        .handle {
          position: absolute;
          width: 14px;
          height: 14px;
          background: white;
          border: 2px solid #347caf;
          border-radius: 3px;
          touch-action: none;
          z-index: 5;
          box-sizing: border-box;
        }

        .tl {
          top: -7px;
          left: -7px;
          cursor: nwse-resize;
        }

        .tr {
          top: -7px;
          right: -7px;
          cursor: nesw-resize;
        }

        .bl {
          bottom: -7px;
          left: -7px;
          cursor: nesw-resize;
        }

        .br {
          bottom: -7px;
          right: -7px;
          cursor: nwse-resize;
        }

        .rotate-line {
          position: absolute;
          width: 2px;
          height: 22px;
          background: #347caf;
          left: 50%;
          top: -22px;
          pointer-events: none;
        }

        .rotate-handle {
          position: absolute;
          top: -42px;
          left: 50%;
          transform: translateX(-50%);
          width: 26px;
          height: 26px;
          border: 2px solid #347caf;
          background: white;
          color: #347caf;
          border-radius: 50%;
          font: bold 19px Arial;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: grab;
          touch-action: none;
          z-index: 6;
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
          margin: 16px 0 10px;
        }

        input[type="file"],
        select,
        textarea {
          width: 100%;
          box-sizing: border-box;
        }

        select,
        textarea,
        input[type="number"] {
          border: 1px solid #d7d0c8;
          border-radius: 8px;
          padding: 10px;
          background: white;
          color: #393531;
          font-size: 14px;
        }

        input[type="number"] {
          width: 90px;
        }

        textarea {
          resize: vertical;
        }

        .text-card,
        .photo-row {
          border: 1px solid #e5ded5;
          border-radius: 10px;
          padding: 12px;
          margin-bottom: 12px;
        }

        .photo-row {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 12px;
        }

        .saved-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .saved-card { display: flex; flex-direction: column; gap: 8px; align-items: center; overflow-wrap: anywhere; min-width: 0; }
        .saved-card img, .saved-placeholder { width: 100%; aspect-ratio: 1; object-fit: contain; background: #f7f3ee; border-radius: 6px; }
        .saved-placeholder { display: grid; place-items: center; }
        .photo-row img {
          width: 42px;
          height: 42px;
          object-fit: cover;
          border-radius: 5px;
        }

        .selected-card {
          border-color: #829caf;
          background: #f5f9fc;
        }

        .card-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 10px;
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
          padding: 9px 12px;
          background: white;
          color: #393531;
          cursor: pointer;
          font-size: 13px;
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

        .danger {
          color: #a13e3e;
          border-color: #e6cccc;
        }

        .layer-row {
          display: block;
          width: 100%;
          text-align: left;
          margin-bottom: 8px;
          overflow-wrap: anywhere;
        }

        .layer-note {
          font-size: 13px;
          color: #777;
          margin-bottom: 12px;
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

        .download {
          background: #bfd3e3;
          border-color: #8ca8bb;
          width: 100%;
          margin-top: 16px;
          padding: 13px;
          font-weight: 600;
        }

        .approval-panel { border: 1px solid #d7d0c8; border-radius: 12px; padding: 16px; margin-top: 18px; background: #fcf5eb; }
        .approval-label { display: flex; align-items: flex-start; gap: 10px; line-height: 1.5; }
        .approval-label input { flex: 0 0 auto; margin-top: 4px; width: 18px; height: 18px; }
        .checkout {
          background: #dce5d5;
          width: 100%;
          margin-top: 16px;
          font-weight: 600;
        }

        button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .note {
          text-align: center;
          font-size: 13px;
          color: #777;
          margin-top: 16px;
        }

        .success {
          text-align: center;
          color: #42664a;
          font-size: 14px;
          margin-top: 12px;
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

          .handle {
            width: 18px;
            height: 18px;
          }
        }
      `}</style>
    </main>
  );
}
