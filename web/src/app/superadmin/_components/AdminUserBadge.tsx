// src/app/superadmin/_components/AdminUserBadge.tsx
"use client";

import { useEffect, useState } from "react";

type Who = { name?: string; email?: string };

export default function AdminUserBadge() {
  const [who, setWho] = useState<Who | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/internal/superadmin/me", {
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) throw new Error("not-auth");
        const data = await res.json();

        const u = data?.user ?? {};
        const name =
          u.name ?? u.nome ?? u.fullName ?? u.full_name ?? undefined;
        const email = u.email ?? undefined;

        if (!cancelled) setWho({ name, email });
      } catch {
        if (!cancelled) setWho({}); // logado mas sem detalhes, ou sem /me JSON
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (who === null) return null;

  const label = who.name ?? who.email ?? "Superadmin conectado";
  return <div className="text-sm text-gray-600">Logado como: {label}</div>;
}
