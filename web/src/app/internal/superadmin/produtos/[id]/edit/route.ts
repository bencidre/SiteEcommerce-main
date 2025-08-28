import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function adminBase() {
  const b = process.env.ADMIN_API_URL;
  if (!b) throw new Error("ADMIN_API_URL não configurado");
  return b.replace(/\/+$/, "");
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> } // 👈 params é Promise
) {
  const { id } = await params; // 👈 precisa aguardar

  try {
    const fd = await req.formData();

    const upstream = await fetch(
      `${adminBase()}/superadmin/produtos/${encodeURIComponent(id)}/edit`,
      {
        method: "POST",
        headers: { cookie: req.headers.get("cookie") || "" },
        body: fd,
        redirect: "manual",
        cache: "no-store",
      }
    );

    // Repasse de headers essenciais (evita problemas com alguns cabeçalhos)
    const resHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      const k = key.toLowerCase();
      if (k === "content-encoding") return; // evita conflitos ao repassar stream
      if (k === "transfer-encoding") return;
      resHeaders.append(key, value);
    });

    // Resposta em stream (melhor que ler .text())
    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch {
    return NextResponse.json(
      { error: "Falha ao contatar backend admin" },
      { status: 502 }
    );
  }
}
