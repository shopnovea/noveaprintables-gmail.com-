/** One key per picture: its address without the query (so ?s=520 and other
 * sizes of the same picture match). Not a 24-character id inside the
 * address: Printify mockup addresses share their PRODUCT's id, so that hid
 * every photo of a product at once (owner, 12/18). */
export function photoKey(url: string): string {
  return url.split("?")[0].split("#")[0];
}
