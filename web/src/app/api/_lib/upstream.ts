/* eslint-disable @typescript-eslint/no-explicit-any */
// src/app/api/_lib/upstream.ts
import { NextRequest, NextResponse } from "next/server";

function backendBase() {
  return (
    process.env.API_URL ||
    process.env.BACKEND_URL ||
    "http://127.0.0.1:3000"
  ).replace(/\/+$/, "");
}

export async function proxy(req: NextRequest, path: string) {
  const url = `${backendBase()}${path.startsWith("/") ? "" : "/"}${path}`;

  // Repasse de cabeçalhos essenciais
  const outgoing: Record<string, string> = {};
  for (const h of ["content-type", "x-csrf-token", "authorization"]) {
    const v = req.headers.get(h);
    if (v) outgoing[h] = v;
  }
  const cookieIn = req.headers.get("cookie");
  if (cookieIn) outgoing["cookie"] = cookieIn;

  const method = req.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";

  const upstream = await fetch(url, {
    method,
    headers: outgoing,
    redirect: "manual",
    duplex: hasBody ? "half" : undefined,
    body: hasBody ? (req as any).body : undefined,
  });

  // Preserve Set-Cookie/Location/Content-Type
  const resHeaders = new Headers();
  upstream.headers.forEach((v, k) => {
    const key = k.toLowerCase();
    if (key === "set-cookie") resHeaders.append("set-cookie", v);
    else if (key === "location" || key === "content-type" || key === "cache-control") {
      resHeaders.set(k, v);
    }
  });

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: resHeaders,
  });
}
