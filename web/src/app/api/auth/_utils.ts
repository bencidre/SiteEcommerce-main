/* eslint-disable @typescript-eslint/no-explicit-any */
// src/app/api/auth/_utils.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export function backendBase() {
  const b = process.env.BACKEND_URL || "http://127.0.0.1:3000";
  return b.replace(/\/+$/, "");
}

/** Copia todos os Set-Cookie do upstream p/ a resposta do Next */
export function copySetCookies(upstream: Response, outHeaders: Headers) {
  // padrão: muitos runtimes só retornam o primeiro set-cookie via get()
  const single = upstream.headers.get("set-cookie");
  if (single) outHeaders.append("set-cookie", single);

  // node-fetch expõe raw()
  const raw = (upstream.headers as any).raw?.();
  const all: string[] | undefined = raw?.["set-cookie"];
  if (Array.isArray(all)) {
    for (const v of all) outHeaders.append("set-cookie", v);
  }
}

/** Cria uma resposta Next clonada do upstream (com content-type e cookies) */
export async function makeProxyResponse(upstream: Response) {
  const text = await upstream.text(); // bufferiza uma vez
  const h = new Headers();
  const ct = upstream.headers.get("content-type");
  if (ct) h.set("content-type", ct);
  copySetCookies(upstream, h);
  return new NextResponse(text || null, { status: upstream.status, headers: h });
}

/** Lê o cookie do request para repassar ao backend */
export function readCookieHeader(req: NextRequest) {
  return req.headers.get("cookie") || "";
}
