import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED = ["/checkout", "/conta"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const needsAuth = PROTECTED.some((p) => pathname.startsWith(p));
  if (!needsAuth) return NextResponse.next();

  const access = req.cookies.get("access_token")?.value;
  if (!access) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/checkout/:path*", "/conta/:path*"] };
