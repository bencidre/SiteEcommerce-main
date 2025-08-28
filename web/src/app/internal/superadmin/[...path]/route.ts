/* eslint-disable @typescript-eslint/no-explicit-any */
// web/src/app/internal/superadmin/[...path]/route.ts
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";

function adminBase() {
  const b = process.env.ADMIN_API_URL;
  if (!b) throw new Error("ADMIN_API_URL não configurado");
  return b.replace(/\/+$/, "");
}

function buildTarget(parts: string[], req: NextRequest) {
  const search = new URL(req.url).search || "";
  const path = parts.map(encodeURIComponent).join("/");
  return `${adminBase()}/superadmin/${path}${search}`;
}

async function forward(req: NextRequest, parts: string[]) {
  const target = buildTarget(parts, req);

  // Copia headers do request original e garante Cookie
  const fwdHeaders = new Headers(req.headers);
  fwdHeaders.delete("host");
  fwdHeaders.delete("content-length");
  fwdHeaders.set("cookie", req.headers.get("cookie") || "");

  const init: RequestInit & { duplex?: "half" } = {
    method: req.method,
    headers: fwdHeaders,
    redirect: "manual",
    cache: "no-store",
  };

  // Para métodos com body, encaminha o stream e habilita duplex
  if (!["GET", "HEAD"].includes(req.method)) {
    init.duplex = "half";
    init.body = req.body as any; // stream pass-through
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, init);
  } catch {
    return NextResponse.json({ error: "Falha ao contatar backend admin" }, { status: 502 });
  }

  // Prepara headers da resposta
  const outHeaders = new Headers();
  const ct = upstream.headers.get("content-type");
  if (ct) outHeaders.set("content-type", ct);
  const loc = upstream.headers.get("location");
  if (loc) outHeaders.set("location", loc);

  // Repassa todos os Set-Cookie
  const any = upstream.headers as unknown as { getSetCookie?: () => string[] };
  const setCookies =
    any.getSetCookie?.() ||
    (upstream.headers.get("set-cookie") ? [upstream.headers.get("set-cookie") as string] : []);
  for (const c of setCookies) if (c) outHeaders.append("set-cookie", c);

  // Envia o corpo (buffer) mantendo status e headers
  const buf = await upstream.arrayBuffer();
  return new NextResponse(buf.byteLength ? buf : null, {
    status: upstream.status,
    headers: outHeaders,
  });
}

// ⬇️ Next 15: params é Promise — aguarde antes de usar
export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return forward(req, path);
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return forward(req, path);
}
export async function PUT(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return forward(req, path);
}
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return forward(req, path);
}
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return forward(req, path);
}
