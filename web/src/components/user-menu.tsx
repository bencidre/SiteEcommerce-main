"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useCallback } from "react";
import LogoutButton from "./Logout-button";

type Item = { href: string; label: string };

export default function UserMenu({
  name,
  links,
}: {
  name: string;
  links: Item[];
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  // abre por hover também (não fecha por mouseleave)
  const openMenu = useCallback(() => setOpen(true), []);
  const toggleMenu = useCallback(() => setOpen((v) => !v), []);

  // fecha por clique fora ou tecla Esc
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseEnter={openMenu} // abre no hover
      // OBS: não usamos onMouseLeave para não fechar ao “descer” com o mouse
    >
      <button
        type="button"
        onClick={toggleMenu} // mobile/click
        className="rounded-xl bg-black text-white px-3 py-1.5 text-sm"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {name}
      </button>

      {open && (
        <div
          // z super alto e pointer events ativos
          className="absolute right-0 top-full mt-2 w-56 rounded-xl border bg-white shadow-xl z-[999] py-2 ring-1 ring-black/5 pointer-events-auto"
          role="menu"
          // garantir que rolagem do dropdown não feche nada
          onWheelCapture={(e) => e.stopPropagation()}
          onMouseEnter={openMenu} // mantém aberto mesmo “descendo”
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              {l.label}
            </Link>
          ))}

          <div className="my-1 border-t" />
          <div className="px-3 py-2">
            <LogoutButton />
          </div>
        </div>
      )}
    </div>
  );
}
