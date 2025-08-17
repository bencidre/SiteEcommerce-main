// src/app/carrinho/page.tsx
import Link from "next/link";
import CarrinhoClient from "@/app/carrinho/CarrinhoCliente";

export const dynamic = "force-dynamic";

export default function CarrinhoPage() {
  return (
    <main className="container mx-auto px-4 py-8">
      <Link href="/" className="text-sm text-gray-500 hover:underline">
        &larr; Voltar
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">Seu carrinho</h1>

      <div className="mt-6">
        <CarrinhoClient />
      </div>
    </main>
  );
}
