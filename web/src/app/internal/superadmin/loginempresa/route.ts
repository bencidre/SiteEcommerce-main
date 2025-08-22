// src/app/internal/superadmin/loginempresa/route.ts
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

function getAdminBase(): string {
  const base = process.env.ADMIN_API_URL;
  if (!base) throw new Error("ADMIN_API_URL não configurado");
  return base.replace(/\/+$/, "");
}

function rewriteSetCookie(raw: string) {
  const secure = String(process.env.COOKIE_SECURE || "false").toLowerCase() === "true";
  const sameSite = (process.env.COOKIE_SAMESITE || "lax").toLowerCase(); // lax|strict|none

  let c = raw;

  // Remover Domain completamente (cookies host-only funcionam melhor em localhost)
  c = c.replace(/;\s*Domain=[^;]*/i, "");

  // Garante Path=/
  if (!/;\s*Path=/i.test(c)) c += "; Path=/";

  // Reescreve SameSite
  c = c.replace(/;\s*SameSite=[^;]*/i, "");
  c += `; SameSite=${sameSite.charAt(0).toUpperCase()}${sameSite.slice(1)}`;

  // Lida com Secure: remove e reaplica conforme env
  c = c.replace(/;\s*Secure/gi, "");
  if (secure) c += "; Secure";

  return c;
}

export async function POST(req: NextRequest) {
  let body: { email?: string; password?: string } = {};
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const email = (body.email || "").trim();
  const password = body.password || "";
  if (!email || !password) {
    return NextResponse.json({ error: "E-mail e senha são obrigatórios" }, { status: 400 });
  }

  const passwordField = process.env.BACKEND_PASSWORD_FIELD || "password";
  const target = `${getAdminBase()}${process.env.ADMIN_AUTH_LOGIN_PATH || "/superadmin/loginempresa"}`;

  try {
    const form = new URLSearchParams();
    form.set("email", email);
    form.set(passwordField, password);
    if (passwordField !== "password") form.set("password", password);

    const upstream = await fetch(target, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        cookie: req.headers.get("cookie") || "",
      },
      body: form.toString(),
      redirect: "manual",
      cache: "no-store",
    });

    const headers = new Headers();
    const ct = upstream.headers.get("content-type"); if (ct) headers.set("content-type", ct);
    const loc = upstream.headers.get("location");    if (loc) headers.set("location", loc);

    // Repassa cookies reescritos
    const any = upstream.headers as unknown as { getSetCookie?: () => string[] };
    const setCookies =
      any.getSetCookie?.() ||
      (upstream.headers.get("set-cookie") ? [upstream.headers.get("set-cookie") as string] : []);
    for (const c of setCookies) if (c) headers.append("set-cookie", rewriteSetCookie(c));

    const text = await upstream.text();
    return new NextResponse(text || null, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ error: "Falha ao contatar o backend admin" }, { status: 502 });
  }
}   
