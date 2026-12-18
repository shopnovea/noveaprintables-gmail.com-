/** One key per picture, the same for every size of it: Printify's 24-char
 * image id when the address has one, else the address without its query. */
export function photoKey(url: string): string {
  const id = url.match(/[0-9a-f]{24}/i)?.[0];
  return id ? id.toLowerCase() : url.split("?")[0];
}
