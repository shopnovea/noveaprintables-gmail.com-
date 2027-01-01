/** Owner 1/1: short link for social posts (no "?" or "&" for the apps to change). */
export function GET(request: Request) {
  return Response.redirect(new URL("/originals?c=Mugs+%26+Drinkware", request.url), 307);
}
