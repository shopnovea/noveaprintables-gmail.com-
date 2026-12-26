"use client";
/** The shopper's cart, kept in this browser (owner 12/25). Holds only what
 * checkout needs to re-check each item; prices here are for display and are
 * always re-verified on the server before payment. */
export type CartItem = {
  productType: string; variantId: string; artworkId: string; artworkHash: string;
  shippingMethod: string; quantity: number;
  name: string; option: string; priceCents: number; productImage?: string; designThumb?: string;
  editorHref: string; addedAt: number;
  test?: boolean; // owner practice item (Stripe test card only)
  /** Product family number newer products need to reopen in the editor. */
  blueprintId?: number;
  /** The design pieces, so "Edit design" can bring the exact design back. */
  layers?: { objects: unknown[]; background: string; width: number; height: number };
};
const KEY = "novea-cart-v1";
export const CART_EVENT = "novea-cart";
export const MAX_LINES = 10, MAX_QTY = 9;

export function readCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter(i => i && typeof i.productType === "string" && typeof i.artworkHash === "string") : [];
  } catch { return []; }
}
function write(items: CartItem[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage full or blocked */ }
  try { window.dispatchEvent(new Event(CART_EVENT)); } catch { /* ignore */ }
}
export function cartCount(items = readCart()) { return items.reduce((t, i) => t + i.quantity, 0); }

/** Adds an item; the same design on the same product just adds 1 to its number. */
export function addToCart(item: Omit<CartItem, "quantity" | "addedAt">, quantity = 1): { ok: boolean; message: string } {
  const items = readCart();
  const same = items.find(i => i.productType === item.productType && i.artworkHash === item.artworkHash && !!i.test === !!item.test);
  if (same) {
    if (same.quantity >= MAX_QTY) return { ok: false, message: `You already have ${MAX_QTY} of this in your cart. For 10 or more, ask for a bulk quote.` };
    const before = same.quantity;
    same.quantity = Math.min(MAX_QTY, before + Math.max(1, Math.round(quantity)));
    // Keep the newest way back to the design (older items may lack it).
    same.editorHref = item.editorHref;
    if (item.layers) same.layers = item.layers;
    if (item.blueprintId) same.blueprintId = item.blueprintId;
    if (item.productImage) same.productImage = item.productImage;
    if (item.designThumb) same.designThumb = item.designThumb;
    write(items);
    const added = same.quantity - before;
    return { ok: true, message: added === 1 ? "Added another one to your cart." :
      `Added ${added} more to your cart (${same.quantity} in all).` };
  }
  if (items.length >= MAX_LINES) return { ok: false, message: `Your cart holds up to ${MAX_LINES} different items. Check out first, then add more.` };
  const qty = Math.max(1, Math.min(MAX_QTY, Math.round(quantity)));
  items.push({ ...item, quantity: qty, addedAt: Date.now() });
  write(items);
  return { ok: true, message: qty === 1 ? "Added to your cart." : `Added ${qty} to your cart.` };
}
export function setQuantity(index: number, quantity: number) {
  const items = readCart();
  if (!items[index]) return;
  items[index].quantity = Math.max(1, Math.min(MAX_QTY, Math.round(quantity)));
  write(items);
}
export function removeFromCart(index: number) {
  const items = readCart();
  items.splice(index, 1);
  write(items);
}
export function clearCart() { write([]); }
/** Removes the item whose "productType|artworkHash" matches (editing from the cart). */
export function removeCartItemByKey(key: string): number {
  const items = readCart();
  const old = items.find(i => i.productType + "|" + i.artworkHash === key);
  if (!old) return 0;
  write(items.filter(i => i !== old));
  return old.quantity;
}

/** A small picture of the design for the cart page (keeps storage small). */
export async function designThumbnail(blob: Blob, size = 140): Promise<string | undefined> {
  try {
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(size / bitmap.width, size / bitmap.height, 1);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } catch { return undefined; }
}
