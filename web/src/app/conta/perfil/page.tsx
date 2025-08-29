// web/src/app/conta/perfil/page.tsx
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import ProfileForm from "./profile-form";

export const dynamic = "force-dynamic";

/** Monta a URL base respeitando proxy/dev/prod */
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
  const h = await headers();
  const base = baseUrlFrom(h);
  const cookieHeader = h.get("cookie") || "";

  const res = await fetch(`${base}/api/site/profile`, {
    cache: "no-store",
    headers: { cookie: cookieHeader },
    redirect: "manual",
  });

  if (res.status === 401) {
    redirect(`/login?next=/conta/perfil`);
  }
  if (!res.ok) {
    redirect(`/login?next=/conta/perfil`);
  }

  const data = await res.json().catch(() => null);
  return data?.user ?? null;
}

export default async function PerfilPage() {
  const user = await getProfile();
  if (!user) redirect(`/login?next=/conta/perfil`);

  return (
    <section className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-6">Meu perfil</h1>
      <ProfileForm initial={user} />
    </section>
  );
}
