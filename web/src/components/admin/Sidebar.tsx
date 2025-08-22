"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const Item = ({ href, children }: { href: string; children: React.ReactNode }) => {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={`block rounded-xl px-4 py-2 text-sm transition hover:bg-gray-100 ${
        active ? "bg-gray-100 font-semibold" : "text-gray-700"
      }`}
    >
      {children}
    </Link>
  );
};

export default function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 border-r bg-white p-4 lg:block">
      <div className="mb-6 text-lg font-bold">Ecommercer Admin</div>
      <nav className="space-y-1">
        <Item href="/admin">Dashboard</Item>
        <Item href="/admin/products">Produtos</Item>
        {/* <Item href="/admin/orders">Pedidos</Item> */}
        {/* <Item href="/admin/users">Usuários</Item> */}
      </nav>
    </aside>
  );
}
