import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

function adminBase() {
  const b = process.env.ADMIN_API_URL;
  if (!b) throw new Error("ADMIN_API_URL não configurado");
  return b.replace(/\/+$/, "");
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const url = `${adminBase()}/superadmin/categorias/${encodeURIComponent(params.id)}/edit`;

  const headers: HeadersInit = { cookie: req.headers.get("cookie") || "" };
  const ct = req.headers.get("content-type");
  if (ct) headers["content-type"] = ct;

  const init = {
    method: "POST",
    headers,
    body: req.body,
    redirect: "manual",
    // @t-expect-error: undici exige quando há body streaming
    duplex: "half",
  };

  const upstream = await fetch(url, init as RequestInit);
  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: upstream.headers,
  });
}
