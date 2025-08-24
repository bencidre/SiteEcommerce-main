// src/app/internal/superadmin/produtos/[id]/edit/route.ts
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

function adminBase() {
  const b = process.env.ADMIN_API_URL;
  if (!b) throw new Error("ADMIN_API_URL não configurado");
  return b.replace(/\/+$/, "");
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const fd = await req.formData();
    const upstream = await fetch(`${adminBase()}/superadmin/produtos/${encodeURIComponent(params.id)}/edit`, {
      method: "POST",
      headers: { cookie: req.headers.get("cookie") || "" },
      body: fd,
      redirect: "manual",
      cache: "no-store",
    });

    const text = await upstream.text();
    const h = new Headers();
    const ct = upstream.headers.get("content-type"); if (ct) h.set("content-type", ct);
    return new NextResponse(text || null, { status: upstream.status, headers: h });
  } catch {
    return NextResponse.json({ error: "Falha ao contatar backend admin" }, { status: 502 });
  }
}
