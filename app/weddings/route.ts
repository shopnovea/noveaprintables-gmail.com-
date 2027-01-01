/** Owner 1/1: short link for wedding posts. */
export function GET(request: Request) {
  return Response.redirect(new URL("/originals?c=Cards+%26+Invitations", request.url), 307);
}
