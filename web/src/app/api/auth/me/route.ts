// src/app/api/auth/me/route.ts
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

export const runtime = "nodejs";

type UserPayload = {
  sub: string;
  email: string;
  name?: string;
  role?: string;
  iat?: number;
  exp?: number;
};

const ACCESS_SECRET = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "dev-secret"
);

export async function GET(req: NextRequest) {
  const token = req.cookies.get("access_token")?.value;
  if (!token) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  try {
    const { payload } = await jwtVerify(token, ACCESS_SECRET);
    const u = payload as UserPayload;
    return NextResponse.json({
      authenticated: true,
      user: { id: u.sub, email: u.email, name: u.name, role: u.role },
    });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}
