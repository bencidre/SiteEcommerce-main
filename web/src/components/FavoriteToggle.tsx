"use client";

import { useEffect, useState } from "react";

export default function FavoriteToggle({
  produtoId,
  initial,
  size = 36,
}: {
  produtoId: number;
  initial?: boolean;
  size?: number;
}) {
  const [fav, setFav] = useState<boolean>(!!initial);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // se não veio estado inicial, tenta descobrir (leve: opcional)
    if (initial !== undefined) return;
    let dead = false;
    (async () => {
      try {
        const r = await fetch("/api/favoritos/ids", { cache: "no-store" });
        if (!r.ok) return;
        const j = await r.json().catch(() => null);
        if (!j || !Array.isArray(j.ids)) return;
        if (!dead) setFav(j.ids.includes(produtoId));
      } catch {
        /* silencioso */
      }
    })();
    return () => { dead = true; };
  }, [produtoId, initial]);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      const method = fav ? "DELETE" : "POST";
      const res = await fetch(`/api/favoritos/${produtoId}`, { method });
      if (res.status === 401) {
        // não logado -> mandar pro login com retorno
        const next = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.href = `/login?next=${next}`;
        return;
      }
      if (!res.ok) throw new Error();
      setFav(!fav);
    } catch {
      // opcional: toast erro
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={fav}
      title={fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}
      className="absolute right-2 top-2 rounded-full bg-white/95 shadow ring-1 ring-black/5 hover:bg-white transition"
      style={{ width: size, height: size, zIndex: 10 }}
    >
      {/* Coração (preenchido quando fav=true) */}
      <svg
        viewBox="0 0 24 24"
        className="mx-auto"
        width={Math.round(size * 0.62)}
        height={Math.round(size * 0.62)}
        aria-hidden="true"
      >
        <path
          d="M12 21s-6.716-4.312-9.333-7.51C.615 10.95 1.162 7.5 3.77 6.12 6.07 4.9 8.56 5.8 10 7.3c1.44-1.5 3.93-2.4 6.23-1.18 2.61 1.38 3.155 4.83.897 7.37C18.716 16.688 12 21 12 21z"
          fill={fav ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      </svg>
    </button>
  );
}
