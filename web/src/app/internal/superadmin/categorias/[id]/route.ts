import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

function adminBase() {
  const b = process.env.ADMIN_API_URL;
  if (!b) throw new Error("ADMIN_API_URL não configurado");
  return b.replace(/\/+$/, "");
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const url = `${adminBase()}/api/categorias/${encodeURIComponent(params.id)}`;
  const upstream = await fetch(url, {
    method: "GET",
    headers: { cookie: req.headers.get("cookie") || "" },
    cache: "no-store",
    redirect: "manual",
  });

  const h = new Headers();
  const ct = upstream.headers.get("content-type");
  if (ct) h.set("content-type", ct);
  const text = await upstream.text();

  return new NextResponse(text || null, {
    status: upstream.status,
    headers: h,
  });
}
