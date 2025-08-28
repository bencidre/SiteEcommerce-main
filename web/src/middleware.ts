// web/src/middleware.ts
import { NextRequest, NextResponse } from "next/server";

const FRONT_ORIGIN = process.env.FRONT_ORIGIN || "";

/**
 * Ordem:
 * 1) Reescreve /api/_health e /api/produtos/:id/promocao -> /nextapi/...
 * 2) Protege /superadmin/** usando /internal/superadmin/me
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // 1) Rewrites para garantir que o App Router atenda essas rotas
  if (pathname === "/api/_health") {
    const url = req.nextUrl.clone();
    url.pathname = "/nextapi/_health";
    return NextResponse.rewrite(url);
  }
  const promoMatch = pathname.match(/^\/api\/produtos\/(\d+)\/promocao\/?$/);
  if (promoMatch) {
    const url = req.nextUrl.clone();
    url.pathname = `/nextapi/produtos/${promoMatch[1]}/promocao`;
    return NextResponse.rewrite(url);
  }

  // 2) Proteção do /superadmin/**
  if (!pathname.startsWith("/superadmin") || pathname.startsWith("/superadmin/login")) {
    return NextResponse.next();
  }

  // Usa FRONT_ORIGIN se definido; senão, a própria origem do Next
  const base = (FRONT_ORIGIN || req.nextUrl.origin).replace(/\/+$/, "");
  const meUrl = `${base}/internal/superadmin/me`;

  try {
    const res = await fetch(meUrl, {
      method: "GET",
      headers: { cookie: req.headers.get("cookie") || "" },
      cache: "no-store",
    });

    if (res.ok) return NextResponse.next();
  } catch {
    // cai no redirect abaixo
  }

  const loginUrl = new URL("/superadmin/login", req.url);
  loginUrl.searchParams.set("next", pathname + search);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // O middleware só roda onde precisamos:
  matcher: ["/superadmin/:path*", "/api/_health", "/api/produtos/:id/promocao"],
};
