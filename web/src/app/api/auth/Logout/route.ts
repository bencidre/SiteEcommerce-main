// src/app/api/auth/logout/route.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

function clearAuthCookies(res: NextResponse) {
  // zera os cookies (httpOnly + expira agora)
  res.cookies.set("access_token", "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  res.cookies.set("refresh_token", "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function POST(_req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  clearAuthCookies(res);
  return res;
}
