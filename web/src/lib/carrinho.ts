/* eslint-disable @typescript-eslint/no-explicit-any */
// web/lib/carrinho.ts
// listar
// web/lib/carrinho.ts
// web/lib/carrinho.ts
export async function fetchCarrinho() {
  const res = await fetch("/api/carrinho", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Falha ao carregar carrinho");
  const data = await res.json(); // [{produto, qty, indisponivel}, ...]
  
  // Filtra apenas produtos disponíveis
  const availableItems = data.filter((item: any) => !item.indisponivel);

  return availableItems;
}




// adicionar
export async function addToCarrinho(id_produto: number, quantidade = 1) {
  const res = await fetch('/api/carrinho', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_produto, quantidade }),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Erro ao adicionar');
  return data;
}

// Retorna informações atualizadas de um produto
export async function fetchProduto(id: number | string) {
  const res = await fetch(`/api/produtos/${id}`);
  if (!res.ok) throw new Error("Produto não encontrado");
  return res.json(); // { id, nome, valor, imagem, ativo, estoque }
}
// Atualiza quantidade do item no backend
export async function updateItemCarrinho(
  produtoId: number,
  quantidade: number,
  usuarioId: number
) {
  try {
    const res = await fetch(`/api/carrinho/${usuarioId}/item/${produtoId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantidade }),
    });
    if (!res.ok) throw new Error("Erro ao atualizar carrinho");
    return res.json(); // espera {quantidade, ativo: boolean, estoque: number}
  } catch (err: any) {
    console.error(err);
    return { quantidade: 0, ativo: false, estoque: 0 };
  }
}

