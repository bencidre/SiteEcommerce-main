/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * @jest-environment node
 */
import { updateItemCarrinho } from "../../lib/carrinho";

const ok = (b:any)=>({ ok:true, status:200, json:async()=>b });

describe("Carrinho (update = remoção com quantidade 0)", () => {
  let origFetch: typeof global.fetch;
  beforeEach(()=> { origFetch = global.fetch; });
  afterEach(()=> { global.fetch = origFetch; jest.resetAllMocks(); });

  it("define quantidade 0 para remover item", async () => {
    global.fetch = jest.fn(async (url:any, init?:RequestInit) => {
      // Espera PUT /api/carrinho/:usuarioId/item/:produtoId
      expect(url).toMatch(/\/api\/carrinho\/\d+\/item\/\d+$/);
      expect(init?.method).toBe("PUT");
      expect(JSON.parse(String(init?.body))).toEqual({ quantidade: 0 });
      return ok({ quantidade: 0, ativo: false, estoque: 5 });
    }) as any;

    const res = await updateItemCarrinho(42, 0, 7); // produtoId=42, usuarioId=7
    expect(res).toEqual({ quantidade: 0, ativo: false, estoque: 5 });
  });
});
