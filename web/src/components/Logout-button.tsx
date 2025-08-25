"use client";

import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const { logout } = useAuth();
  const router = useRouter();

  return (
    <button
      onClick={async () => {
        await logout();
        router.push("/");   // volta para a home
        router.refresh();   // força revalidar header
      }}
      className="rounded-xl border px-3 py-1.5 hover:bg-gray-50 text-sm"
    >
      Sair
    </button>
  );
}
