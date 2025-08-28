// web/src/app/admin/produtos/[id]/page.tsx
import prisma from "@/../../lib/prisma";
import PromocaoForm from "./PromocaoForm";

export default async function AdminProdutoPage({ params }: { params: { id: string } }) {
  const produto = await prisma.produto.findUnique({ where: { id: Number(params.id) } });
  if (!produto) return <div className="p-6">Produto não encontrado.</div>;

  return (
    <div className="p-6 space-y-8">
      <h1 className="text-2xl font-bold">Editar produto</h1>

      {/* ...seu form principal... */}

      <div className="border-t pt-6">
        <h2 className="text-xl font-semibold mb-3">Promoção</h2>
        <PromocaoForm produto={produto} />
      </div>
    </div>
  );
}
