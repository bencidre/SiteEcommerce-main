/* eslint-disable @typescript-eslint/no-unused-vars */
// src/app/login/actions.ts (ou onde você faz o fetch de login)
export async function login(email: string, password: string) {
  const r = await fetch("/api/site/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!r.ok) throw new Error("Falha no login");
  return r.json();
}

// src/app/layout.tsx ou em quem verifica sessão:
const me = await fetch("/api/site/auth/me", { cache: "no-store" }).then(r => r.json());
