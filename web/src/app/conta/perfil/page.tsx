// src/app/conta/perfil/page.tsx
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import ProfileForm from "./profile-form";

/** Usa os headers para montar a URL base correta (dev/prod, proxy etc) */
function baseUrlFrom(h: Headers) {
  const proto =
    h.get("x-forwarded-proto") ??
    (process.env.NODE_ENV === "production" ? "https" : "http");
  const host =
    h.get("x-forwarded-host") ??
    h.get("host") ??
    (process.env.FRONT_ORIGIN?.replace(/^https?:\/\//, "") || "localhost:3001");
  return `${proto}://${host}`;
}

async function getProfile() {
  // Atenção: em seu projeto você já utilizou await headers(), mantendo o padrão aqui
  const h = await headers();
  const base = baseUrlFrom(h);
  const cookieHeader = h.get("cookie") || "";

  const res = await fetch(`${base}/api/site/profile`, {
    cache: "no-store",
    headers: { cookie: cookieHeader },
    redirect: "manual",
  });

  if (res.status === 401) {
    // não logado -> manda para login com retorno
    redirect(`/login?next=/conta/perfil`);
  }
  if (!res.ok) {
    // qualquer outro erro -> trata como não logado
    redirect(`/login?next=/conta/perfil`);
  }

  const data = await res.json().catch(() => null);
  return data?.user ?? null;
}

export default async function PerfilPage() {
  const user = await getProfile();

  // fallback extra de segurança
  if (!user) {
    redirect(`/login?next=/conta/perfil`);
  }

  return (
    <main className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-6">Meu perfil</h1>
      <ProfileForm initial={user} />
    </main>
  );
}
