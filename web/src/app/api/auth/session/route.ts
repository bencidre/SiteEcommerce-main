// src/app/api/auth/session/route.ts
import { NextRequest, NextResponse } from "next/server";
const BACKEND = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:3000";

export async function GET(req: NextRequest) {
  const r = await fetch(`${BACKEND}/api/session`, {
    headers: { cookie: req.headers.get("cookie") || "" },
    cache: "no-store",
  });
  const json = await r.json().catch(() => ({ loggedIn: false, user: null }));
  return NextResponse.json(json, { status: r.status });
}
