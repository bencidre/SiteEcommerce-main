// handlers.ts
import { http, HttpResponse } from "msw";

const userMock = {
  id: "u1",
  nome: "Anderson",
  email: "teste@email.com",
  cpf: "12345678901",
  celular: "11987654321",
  cep: 12345678,
  endereco: "Rua A",
  numero: "100",
  bairro: "Centro",
  cidade: "SP",
  estado: "SP",
};

export const handlers = [
  http.get("/api/site/profile", () => {
    return HttpResponse.json({ user: userMock }, { status: 200 });
  }),

  http.put("/api/site/profile", async ({ request }) => {
    // 👇 garante que é um objeto
    const body = (await request.json()) as Partial<typeof userMock>;

    return HttpResponse.json(
      { user: { ...userMock, ...body } },
      { status: 200 }
    );
  }),

  http.get("https://viacep.com.br/ws/:cep/json/", ({ params }) => {
    const { cep } = params as { cep: string };
    return HttpResponse.json({
      cep,
      logradouro: "Rua do Teste",
      bairro: "Bairro Teste",
      localidade: "Cidade Teste",
      uf: "TS",
    });
  }),
];
