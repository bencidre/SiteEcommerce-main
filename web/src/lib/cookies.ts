import { NextResponse } from "next/server";

const isProd = process.env.NODE_ENV === "production";
const base = { httpOnly: true, sameSite: "strict" as const, secure: isProd, path: "/" };

export function setAuthCookies(res: NextResponse, access: string, refresh: string) {
  res.cookies.set("access_token", access, { ...base, maxAge: 60 * 15 });        // 15 min
  res.cookies.set("refresh_token", refresh, { ...base, maxAge: 60 * 60 * 24 * 7 }); // 7 dias
}

export function clearAuthCookies(res: NextResponse) {
  res.cookies.set("access_token", "", { ...base, maxAge: 0 });
  res.cookies.set("refresh_token", "", { ...base, maxAge: 0 });
  res.cookies.set("csrf_token", "", { ...base, httpOnly: false, maxAge: 0 });
}
