import { NextResponse } from "next/server";
import { makeCsrfToken } from "@/lib/csrf";

export async function GET() {
  const token = makeCsrfToken();
  const res = NextResponse.json({ csrfToken: token });
  // CSRF cookie NÃO é httpOnly (double-submit)
  res.cookies.set("csrf_token", token, { sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/" });
  return res;
}
