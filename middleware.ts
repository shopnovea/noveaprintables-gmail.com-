import { NextResponse, type NextRequest } from "next/server";

/** Owner 1/1: Instagram, Pinterest and TikTok sometimes turn the "#" or "?" in a shared link
 * into %23 / %3F (even twice: %2523), which opened "page not found". Send those visitors on. */
export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const m = path.match(/^\/(free-printables|originals)\/?%(?:25)*(23|3f)(.*)$/i);
  if (!m) return NextResponse.next();
  let rest = m[3];
  for (let i = 0; i < 3 && /%25/.test(rest); i++) rest = rest.replace(/%25/g, "%");
  const to = new URL("/" + m[1].toLowerCase(), request.url);
  if (m[2] === "23") { to.search = request.nextUrl.search; to.hash = rest.replace(/[^a-z0-9-].*$/i, ""); }
  else to.search = "?" + rest.replace(/%3d/gi, "=");
  return NextResponse.redirect(to, 307);
}

export const config = { matcher: ["/free-printables(.+)", "/originals(.+)"] };
