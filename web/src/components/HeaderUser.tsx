// src/components/HeaderUser.tsx
"use client";

import { useAuth } from "@/lib/auth-context";
import { useState } from "react";

export default function HeaderUser() {
  const { user, loading, login, logout } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [err, setErr] = useState<string | null>(null);

  if (loading) return <span className="text-sm text-gray-500">carregando...</span>;

  if (!user) {
    return (
      <form
        className="flex items-center gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setErr(null);
          const ok = await login(form.email, form.password);
          if (!ok) setErr("E-mail ou senha inválidos.");
        }}
      >
        <input
          className="border rounded px-2 py-1 text-sm"
          placeholder="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <input
          className="border rounded px-2 py-1 text-sm"
          placeholder="senha"
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <button className="bg-emerald-600 text-white text-sm px-3 py-1 rounded">Entrar</button>
        {err && <span className="text-xs text-red-600">{err}</span>}
      </form>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm">Olá, <strong>{user.name || user.email}</strong></span>
      <button
        onClick={logout}
        className="text-sm px-3 py-1 rounded border hover:bg-gray-50"
      >
        Sair
      </button>
    </div>
  );
}
