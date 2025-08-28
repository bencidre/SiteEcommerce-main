// web/src/app/api/produtos/[id]/promocao/route.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

function adminBase() {
  const b =
    process.env.ADMIN_API_URL ||
    process.env.BACKEND_URL ||
    "http://localhost:3000"; // Express
  return b.replace(/\/+$/, "");
}

// GET /api/produtos/:id/promocao  -> proxy ->  /superadmin/api/produtos/:id/promocao
export async function GET(
  _req: NextRequest,
  ctx: { params: { id: string } }
) {
  const { id } = await Promise.resolve(ctx.params);
  const upstream = await fetch(
    `${adminBase()}/superadmin/api/produtos/${encodeURIComponent(id)}/promocao`,
    { cache: "no-store" }
  );

  const text = await upstream.text();
  const headers = new Headers();
  const ct = upstream.headers.get("content-type");
  if (ct) headers.set("content-type", ct);

  return new NextResponse(text || null, {
    status: upstream.status,
    headers,
  });
}

// PATCH /api/produtos/:id/promocao  (JSON body)
export async function PATCH(
  req: NextRequest,
  ctx: { params: { id: string } }
) {
  const { id } = await Promise.resolve(ctx.params);
  const body = await req.text();

  const upstream = await fetch(
    `${adminBase()}/superadmin/api/produtos/${encodeURIComponent(id)}/promocao`,
    {
      method: "PATCH",
      headers: {
        "content-type": req.headers.get("content-type") || "application/json",
        cookie: req.headers.get("cookie") || "",
      },
      body,
      cache: "no-store",
      redirect: "manual",
    }
  );

  const text = await upstream.text();
  const headers = new Headers();
  const ct = upstream.headers.get("content-type");
  if (ct) headers.set("content-type", ct);

  // repassar Set-Cookie se houver
  const sc = upstream.headers.get("set-cookie");
  if (sc) headers.set("set-cookie", sc);

  return new NextResponse(text || null, {
    status: upstream.status,
    headers,
  });
}
