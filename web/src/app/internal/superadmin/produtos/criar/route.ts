import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

function adminBase() {
  const b = process.env.ADMIN_API_URL;
  if (!b) throw new Error("ADMIN_API_URL não configurado");
  return b.replace(/\/+$/, "");
}

export async function POST(req: NextRequest) {
  try {
    const fd = await req.formData();
    const upstream = await fetch(`${adminBase()}/superadmin/produtos/criar`, {
      method: "POST",
      headers: { cookie: req.headers.get("cookie") || "" },
      body: fd,
      redirect: "manual", // importante: não seguir o redirect aqui
      cache: "no-store",
    });

    // repassa cookies se vierem
    const headers = new Headers();
    const any = upstream.headers as unknown as { getSetCookie?: () => string[] };
    const setCookies =
      any.getSetCookie?.() ||
      (upstream.headers.get("set-cookie") ? [upstream.headers.get("set-cookie") as string] : []);
    for (const c of setCookies) if (c) headers.append("set-cookie", c);

    const loc = upstream.headers.get("location");

    // ✅ Se o backend respondeu 3xx (p.ex. /superadmin/produtos), converta para 200 JSON
    if (upstream.status >= 300 && upstream.status < 400) {
      return NextResponse.json({ ok: true, location: loc }, { status: 200, headers });
    }

    // 2xx: tente repassar JSON; senão, texto
    const ct = upstream.headers.get("content-type") || "";
    if (upstream.ok && ct.includes("application/json")) {
      const data = await upstream.json();
      return NextResponse.json(data, { status: 200, headers });
    }
    const text = await upstream.text();
    return new NextResponse(text || null, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ error: "Falha ao contatar backend admin" }, { status: 502 });
  }
}
