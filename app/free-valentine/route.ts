/** Owner 1/1: short link for social posts (no "#" for the apps to change). */
export function GET(request: Request) {
  return Response.redirect(new URL("/free-printables#free-valentine-printables", request.url), 307);
}
