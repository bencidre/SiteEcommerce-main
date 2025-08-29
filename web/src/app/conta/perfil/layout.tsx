// web/src/app/conta/perfil/layout.tsx
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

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

async function requireAuth() {
  const h = await headers();
  const base = baseUrlFrom(h);
  const cookieHeader = h.get("cookie") || "";

  // Checa sessão no backend, mas levando o cookie do usuário
  const res = await fetch(`${base}/api/auth/me`, {
    cache: "no-store",
    headers: { cookie: cookieHeader },
    redirect: "manual",
  });

  if (!res.ok) {
    redirect(`/login?next=/conta/perfil`);
  }
  const data = await res.json().catch(() => null);
  if (!data?.user) {
    redirect(`/login?next=/conta/perfil`);
  }
  return data.user;
}

export default async function PerfilLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Garante login para qualquer subrota
  await requireAuth();

  // Se você tiver um submenu local a /conta/perfil, pode renderizar aqui acima do {children}
  return <section className="relative">{children}</section>;
}
