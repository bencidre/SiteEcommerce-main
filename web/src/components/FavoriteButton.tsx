"use client";

import { useState, useTransition } from "react";
import { addFavorito, removeFavorito } from "@/lib/api";

export default function FavoriteButton({
  produtoId,
  initial,
  onChange,
}: {
  produtoId: number;
  initial?: boolean;
  onChange?: (fav: boolean) => void;
}) {
  const [fav, setFav] = useState(!!initial);
  const [pending, start] = useTransition();

  async function toggle() {
    start(async () => {
      try {
        if (fav) {
          await removeFavorito(produtoId);
          setFav(false);
          onChange?.(false);
        } else {
          await addFavorito(produtoId);
          setFav(true);
          onChange?.(true);
        }
      } catch (e) {
        // ignore / poderia mostrar toast
      }
    });
  }

  return (
    <button
      onClick={toggle}
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm ring-1 ${
        fav ? "bg-rose-600 text-white ring-rose-600" : "bg-white text-gray-700 ring-gray-300"
      } disabled:opacity-60`}
      disabled={pending}
      title={fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}
    >
      {fav ? "♥ Favorito" : "♡ Favoritar"}
    </button>
  );
}
