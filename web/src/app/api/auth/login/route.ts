import { NextRequest } from "next/server";

// URL do seu backend Express (ajuste se necessário)
const BACKEND = process.env.BACKEND_URL || "http://localhost:3000";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null) as { email?: string; senha?: string } | null;
    const email = body?.email ?? "";
    const senha = body?.senha ?? "";

    // Monta como x-www-form-urlencoded (seu back espera form)
    const form = new URLSearchParams();
    form.set("email", email);
    form.set("senha", senha);

    // Encaminha cookies da requisição atual (se houver)
    const incomingCookie = req.headers.get("cookie") || "";

    // Faz login no back
    const res = await fetch(`${BACKEND}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "cookie": incomingCookie,
      },
      body: form.toString(),
      redirect: "manual",
    });

    // Sucesso: 200 ou 302 do back
    if (res.status === 200 || res.status === 302) {
      // Propaga cookies de sessão pro navegador do front (3001)
      const setCookie = res.headers.getSetCookie?.() ?? [];
      const headers = new Headers();
      for (const c of setCookie) headers.append("Set-Cookie", c);

      // Retorna OK pro cliente do Next
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers,
      });
    }

    const text = await res.text().catch(() => "");
    return new Response(text || "Falha no login", { status: res.status || 500 });
  } catch (e: any) {
    return new Response("Erro no proxy de login", { status: 500 });
  }
}
