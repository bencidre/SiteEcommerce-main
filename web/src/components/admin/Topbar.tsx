"use client";
import Link from "next/link";

export default function Topbar() {
  return (
    <header className="sticky top-0 z-10 w-full border-b bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <Link href="/admin" className="text-base font-semibold">
            Admin
          </Link>
          <span className="text-xs text-gray-400">/ v1</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Link href="/" className="rounded-lg border px-3 py-1 hover:bg-gray-50">
            Ver loja
          </Link>
        </div>
      </div>
    </header>
  );
}
