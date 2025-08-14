"use client";

import { useCart } from "@/components/cart/CartContext";

export default function CarrinhoPage() {
  const { items, update, remove, subtotal, clear } = useCart();

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">Seu carrinho</h1>

      {!items.length ? (
        <p className="text-gray-500">Seu carrinho está vazio.</p>
      ) : (
        <>
          <div className="space-y-4">
            {items.map((it) => {
              const img = it.imagem ? (it.imagem.startsWith("/") ? it.imagem : `/uploads/${it.imagem}`) : "/placeholder.png";
              return (
                <div key={it.id} className="flex items-center gap-4 rounded-lg border bg-white p-3">
                  <img src={img} alt={it.nome} className="h-16 w-16 rounded object-cover" />
                  <div className="flex-1">
                    <p className="font-medium">{it.nome}</p>
                    <p className="text-sm text-gray-500">R$ {it.valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={it.qty}
                    onChange={(e) => update(it.id, Number(e.target.value || 1))}
                    className="w-16 rounded border p-1 text-center"
                  />
                  <button onClick={() => remove(it.id)} className="rounded bg-red-50 px-3 py-1 text-red-600 hover:bg-red-100">
                    Remover
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <button onClick={clear} className="text-sm text-gray-500 hover:underline">Esvaziar carrinho</button>
            <div className="text-right">
              <p className="text-sm text-gray-500">Subtotal</p>
              <p className="text-2xl font-semibold">
                R$ {subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
