// src/app/internal/superadmin/categorias/criar/route.ts
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

function adminBase() {
  const b = process.env.ADMIN_API_URL;
  if (!b) throw new Error("ADMIN_API_URL não configurado");
  return b.replace(/\/+$/, "");
}

export async function POST(req: NextRequest) {
  // ✅ rota correta no Express: /superadmin/categorias/criar
  const url = `${adminBase()}/superadmin/categorias/criar`;

  // repassa sessão e boundary do multipart
  const headers: HeadersInit = { cookie: req.headers.get("cookie") || "" };
  const ct = req.headers.get("content-type");
  if (ct) headers["content-type"] = ct;

  const init = {
    method: "POST",
    headers,
    body: req.body,          // stream original (FormData)
    redirect: "manual",
    duplex: "half",
  };

  const upstream = await fetch(url, init as RequestInit);

  // devolve exatamente o que o backend respondeu (inclui set-cookie/location)
  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: upstream.headers,
  });
}
