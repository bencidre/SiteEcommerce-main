// web/src/app/internal/superadmin/[...path]/route.ts
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

function adminBase() {
  const b = process.env.ADMIN_API_URL;
  if (!b) throw new Error("ADMIN_API_URL não configurado");
  return b.replace(/\/+$/, "");
}

async function forward(req: NextRequest, parts: string[]) {
  // encaminha para o Express: /superadmin/<path>
  const target = `${adminBase()}/superadmin/${parts.join("/")}`;

  const init: RequestInit = {
    method: req.method,
    headers: { cookie: req.headers.get("cookie") || "" },
    redirect: "manual",
    cache: "no-store",
  };

  if (!["GET", "HEAD"].includes(req.method)) {
    
    init.body = req.body; // serve p/ JSON, x-www-form-urlencoded e multipart
  }

  const upstream = await fetch(target, init);

  const headers = new Headers();
  const ct = upstream.headers.get("content-type");
  if (ct) headers.set("content-type", ct);
  const loc = upstream.headers.get("location");
  if (loc) headers.set("location", loc);

  // repassa Set-Cookie do backend
  const any = upstream.headers as unknown as { getSetCookie?: () => string[] };
  const setCookies =
    any.getSetCookie?.() ||
    (upstream.headers.get("set-cookie") ? [upstream.headers.get("set-cookie") as string] : []);
  for (const c of setCookies) if (c) headers.append("set-cookie", c);

  const buf = await upstream.arrayBuffer();
  return new NextResponse(buf.byteLength ? buf : null, {
    status: upstream.status,
    headers,
  });
}

export async function GET(req: NextRequest, ctx: { params: { path: string[] } }) {
  return forward(req, ctx.params.path);
}
export async function POST(req: NextRequest, ctx: { params: { path: string[] } }) {
  return forward(req, ctx.params.path);
}
export async function PUT(req: NextRequest, ctx: { params: { path: string[] } }) {
  return forward(req, ctx.params.path);
}
export async function PATCH(req: NextRequest, ctx: { params: { path: string[] } }) {
  return forward(req, ctx.params.path);
}
export async function DELETE(req: NextRequest, ctx: { params: { path: string[] } }) {
  return forward(req, ctx.params.path);
}
