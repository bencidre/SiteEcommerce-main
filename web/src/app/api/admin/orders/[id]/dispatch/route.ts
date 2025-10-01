import { cookies, headers } from "next/headers";

export const dynamic = "force-dynamic";

function apiBase() {
  return process.env.API_ORIGIN || "http://localhost:3000";
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const h = new Headers();
  h.set("cookie", cookies().toString());

  // Repassa o content-type e corpo
  const incoming = await headers();
  const ct = incoming.get("content-type") || "application/json";
  if (ct) h.set("content-type", ct);

  const body = await req.text();

  const res = await fetch(`${apiBase()}/api/admin/orders/${params.id}/dispatch`, {
    method: "PATCH",
    headers: h,
    body,
    redirect: "manual",
  });

  const txt = await res.text();
  const out = new Response(txt, { status: res.status });
  const resCT = res.headers.get("content-type");
  if (resCT) out.headers.set("content-type", resCT);
  return out;
}
