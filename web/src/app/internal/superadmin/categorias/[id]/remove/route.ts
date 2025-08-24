import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

function adminBase() {
  const b = process.env.ADMIN_API_URL;
  if (!b) throw new Error("ADMIN_API_URL não configurado");
  return b.replace(/\/+$/, "");
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const url = `${adminBase()}/superadmin/categorias/${encodeURIComponent(params.id)}/remove`;
  const upstream = await fetch(url, {
    method: "GET",
    headers: { cookie: req.headers.get("cookie") || "" },
    redirect: "manual",
  });
  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: upstream.headers,
  });
}
