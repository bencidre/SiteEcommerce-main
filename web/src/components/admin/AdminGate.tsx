"use client";
import { useEffect, useState } from "react";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:3000";
const AUTH_ME = process.env.NEXT_PUBLIC_AUTH_ME_PATH || "/superadmin/me";

export default function AdminGate({ next = "/admin" }: { next?: string }) {
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch(`${BACKEND_URL}${AUTH_ME}`, {
          credentials: "include", // 🔑 envia cookie do backend (3000)
        });
        if (!res.ok) throw new Error("unauthorized");
        const data = await res.json();
        const role = String(data?.user?.role || "").toUpperCase();
        if (!data?.user || role !== "ADMIN") {
          // redireciona para login do seu app Next (ajuste se usa outra rota)
          window.location.href = `/login?next=${encodeURIComponent(next)}`;
          return;
        }
        if (mounted) setOk(true);
      } catch {
        window.location.href = `/login?next=${encodeURIComponent(next)}`;
      }
    })();
    return () => { mounted = false; };
  }, [next]);

  if (!ok) {
    return (
      <div className="p-6 text-sm text-gray-600">
        Verificando sessão...
      </div>
    );
  }
  return null; // autorizado, segue renderização normal
}
