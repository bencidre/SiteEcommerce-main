// src/app/internal/superadmin/me/route.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

function adminBase() {
  const base = process.env.ADMIN_API_URL;
  if (!base) throw new Error("ADMIN_API_URL não configurado");
  return base.replace(/\/+$/, "");
}

export async function GET(req: NextRequest) {
  const path = process.env.ADMIN_AUTH_ME_PATH || "/superadmin/me";
  const target = `${adminBase()}${path}`;

  const upstream = await fetch(target, {
    method: "GET",
    headers: { cookie: req.headers.get("cookie") || "" },
    redirect: "manual",
    cache: "no-store",
  });

  // não logado → backend costuma redirecionar (30x) ou 401
  if (upstream.status >= 300 && upstream.status < 400 || upstream.status === 401) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const ct = upstream.headers.get("content-type") || "";

  if (upstream.status === 200) {
    try {
      if (ct.includes("application/json")) {
        const data = await upstream.json();
        const user = data?.user ?? data ?? {};
        return NextResponse.json({ ok: true, user }, { status: 200 });
      }
      // 200 mas HTML (ex.: /superadmin/admin) → considera autenticado, sem detalhes
      return NextResponse.json({ ok: true, user: null }, { status: 200 });
    } catch {
      // fallback seguro
      return NextResponse.json({ ok: true, user: null }, { status: 200 });
    }
  }

  // outros casos: trata como não autenticado
  return NextResponse.json({ ok: false }, { status: 401 });
}
