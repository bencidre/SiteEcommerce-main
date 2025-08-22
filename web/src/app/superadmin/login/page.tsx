// src/app/superadmin/login/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Page() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/internal/superadmin/loginempresa", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
      });

      // Se o navegador seguiu um 302 do backend, res.redirected será true.
      if (res.redirected) {
        // Usa a URL final do fetch como destino padrão
        const target = new URL(res.url);
        router.push(target.pathname || "/superadmin/admin");
        return;
      }

      if (res.ok) {
        router.push("/superadmin/admin");
        return;
      }

      let msg = "Falha no login.";
      try {
        const d = await res.json();
        msg = d?.error || d?.message || msg;
      } catch {}
      setErr(msg);
    } catch {
      setErr("Erro de rede. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[100vh] flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow">
        <h1 className="text-xl font-semibold">Login do Superusuário</h1>
        <p className="mt-1 text-sm text-gray-600">Acesse com suas credenciais.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium">E-mail</label>
            <input
              type="email"
              className="mt-1 w-full rounded-lg border px-3 py-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              placeholder="voce@empresa.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Senha</label>
            <div className="mt-1 flex rounded-lg border">
              <input
                type={show ? "text" : "password"}
                className="w-full rounded-l-lg px-3 py-2"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                minLength={6}
                maxLength={128}
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="rounded-r-lg border-l px-3 text-sm"
              >
                {show ? "Ocultar" : "Mostrar"}
              </button>
            </div>
          </div>

          {err && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {err}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-lg bg-gray-900 px-4 py-2.5 text-white"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </main>
  );
}
