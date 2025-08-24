// src/app/internal/superadmin/api/produtos/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

function adminBase() {
  const b = process.env.ADMIN_API_URL;
  if (!b) throw new Error("ADMIN_API_URL não configurado");
  return b.replace(/\/+$/, "");
}
function productsPath() {
  return (process.env.ADMIN_PRODUCTS_PATH || "/superadmin/api/produtos").replace(/\/+$/, "");
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const url = `${adminBase()}${productsPath()}/${encodeURIComponent(params.id)}`;

  const upstream = await fetch(url, {
    method: "GET",
    headers: { cookie: req.headers.get("cookie") || "" },
    cache: "no-store",
    redirect: "manual",
  });

  // Repassa Set-Cookie se houver
  const outHeaders = new Headers({ "content-type": "application/json; charset=utf-8" });
  const any = upstream.headers as unknown as { getSetCookie?: () => string[] };
  const setCookies =
    any.getSetCookie?.() ||
    (upstream.headers.get("set-cookie") ? [upstream.headers.get("set-cookie") as string] : []);
  for (const c of setCookies) if (c) outHeaders.append("set-cookie", c);

  const loc = upstream.headers.get("location");
  const ct = upstream.headers.get("content-type") || "";

  // ✅ 3xx → não siga o redirect; devolva JSON com destino
  if (upstream.status >= 300 && upstream.status < 400) {
    return NextResponse.json({ ok: true, location: loc }, { status: 200, headers: outHeaders });
  }

  // ✅ JSON de verdade → repassa como JSON
  if (ct.includes("application/json")) {
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data ?? { ok: false }, { status: upstream.status, headers: outHeaders });
  }

  // ❗️HTML / outro formato → devolve JSON “amigável” (sem quebrar o front)
  const text = await upstream.text();
  return NextResponse.json(
    {
      ok: false,
      status: upstream.status,
      hint: "no_json_endpoint",
      location: loc || null,
      preview: (text || "").slice(0, 1200), // só um trecho para debug
    },
    { status: upstream.status, headers: outHeaders }
  );
}
