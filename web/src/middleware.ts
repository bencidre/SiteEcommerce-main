// src/middleware.ts
// (NOVO) — protege /superadmin/** usando o /internal/superadmin/me
import { NextRequest, NextResponse } from "next/server";

const FRONT_ORIGIN = process.env.FRONT_ORIGIN || "http://localhost:3001";

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // libera login e estáticos
  if (!pathname.startsWith("/superadmin") || pathname.startsWith("/superadmin/login")) {
    return NextResponse.next();
  }

  // verifica sessão chamando o proxy interno (mesma origem)
  const meUrl = `${FRONT_ORIGIN}/internal/superadmin/me`;
  const res = await fetch(meUrl, {
    method: "GET",
    headers: { cookie: req.headers.get("cookie") || "" },
    cache: "no-store",
  });

  if (res.ok) return NextResponse.next();

  const loginUrl = new URL("/superadmin/login", req.url);
  loginUrl.searchParams.set("next", pathname + search);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/superadmin/:path*"],
};
