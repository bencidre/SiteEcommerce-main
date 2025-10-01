import { cookies, headers } from "next/headers";

export const dynamic = "force-dynamic";

function apiBase() {
  return process.env.API_ORIGIN || "http://localhost:3000";
}

export async function GET() {
  const h = new Headers();
  h.set("cookie", cookies().toString());

  // opcionalmente repassar user-agent
  const ua = (await headers()).get("user-agent") || "";
  if (ua) h.set("user-agent", ua);

  const res = await fetch(`${apiBase()}/api/admin/orders`, {
    method: "GET",
    headers: h,
    redirect: "manual",
  });

  const body = await res.text();
  const out = new Response(body, { status: res.status });
  const ct = res.headers.get("content-type");
  if (ct) out.headers.set("content-type", ct);
  return out;
}
