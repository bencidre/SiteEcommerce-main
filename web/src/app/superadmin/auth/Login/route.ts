/* eslint-disable @typescript-eslint/no-unused-vars */
// src/app/api/superadmin/auth/login/route.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]?.trim() || "local";
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "local"
  );
}

// Descobre a base do backend:
// 1) BACKEND_URL ou NEXT_PUBLIC_BACKEND_URL
// 2) Origem derivada do próprio request (útil se backend e front estão na mesma origem)
function resolveBackendBase(req: NextRequest): string {
  const env =
    process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "";
  if (env) return env.replace(/\/+$/, "");
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  return `${proto}://${host}`;
}

export async function POST(req: NextRequest) {
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const email = (body.email || "").trim();
  const password = body.password || "";
  if (!email || !password) {
    return NextResponse.json({ error: "E-mail e senha são obrigatórios" }, { status: 400 });
  }

  const backendBase = resolveBackendBase(req);
  const target = `${backendBase}/superadmin/api/auth/login`;

  try {
    const ip = getClientIp(req);

    const upstream = await fetch(target, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": ip,
        "x-real-ip": ip,
      },
      body: JSON.stringify({ email, password }),
      // importante para não perder cookies em redirecionamentos do backend
      redirect: "manual",
      cache: "no-store",
    });

    // Encaminha body e status do backend
    const text = await upstream.text();
    const response = new NextResponse(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") || "application/json",
      },
    });

    // Encaminha os cookies definidos pelo backend
    const anyHeaders = upstream.headers as unknown as { getSetCookie?: () => string[] };
    const setCookies =
      anyHeaders.getSetCookie?.() ||
      (upstream.headers.get("set-cookie") ? [upstream.headers.get("set-cookie") as string] : []);

    for (const c of setCookies) {
      if (c) response.headers.append("set-cookie", c);
    }

    return response;
  } catch (err) {
    return NextResponse.json(
      { error: "Falha ao contatar o backend do superusuário" },
      { status: 502 }
    );
  }
}
