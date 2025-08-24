"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CategoriaCriarPage() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("nome", nome);
      fd.append("name", nome); // sinônimo, caso o controller aceite

      const res = await fetch("/internal/superadmin/categorias/criar", {
        method: "POST",
        body: fd,
        credentials: "include",
      });

      if (res.ok || (res.status >= 300 && res.status < 400)) {
        router.push("/superadmin/categorias"); // ➜ volta para a listagem
        return;
      }

      let err = `❌ Falha ao criar categoria (HTTP ${res.status}).`;
      try {
        const ct = res.headers.get("content-type") || "";
        if (ct.includes("application/json")) {
          const d = await res.json();
          err = d?.error || d?.message || err;
        } else {
          const txt = await res.text();
          if (txt) err = `${err}\n${txt.slice(0, 400)}`;
        }
      } catch {}
      setMsg(err);
    } catch {
      setMsg("❌ Erro de rede.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="p-8 max-w-lg mx-auto">
      <h1 className="text-2xl font-semibold">Criar categoria</h1>

      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        <div>
          <label className="block text-sm font-medium">Nome</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
          />
        </div>

        {msg && (
          <pre className="whitespace-pre-wrap rounded-lg border px-3 py-2 text-sm">
            {msg}
          </pre>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-gray-900 px-4 py-2.5 text-white hover:bg-black"
          >
            {loading ? "Enviando..." : "Criar categoria"}
          </button>
          <button
            type="button"
            onClick={() => router.push("/superadmin/categorias")}
            className="rounded-xl border px-4 py-2.5"
          >
            Cancelar
          </button>
        </div>
      </form>
    </main>
  );
}
