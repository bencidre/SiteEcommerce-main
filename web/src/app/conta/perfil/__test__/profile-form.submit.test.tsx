/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * @jest-environment jsdom
 */
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import ProfileForm from "../profile-form";

const ok = (body: any, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});
const err = (body: any, status = 500) => ({
  ok: false,
  status,
  json: async () => body,
});

describe("ProfileForm - submit", () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.clearAllMocks();
  });

  it("envia PUT /api/site/profile e mostra sucesso", async () => {
    global.fetch = jest.fn(async (url: any, init?: RequestInit) => {
      if (url === "/api/site/profile" && init?.method === "PUT") {
        const body = JSON.parse(String(init.body || "{}"));
        return ok({
          user: {
            ...body,
            cpf: "12345678901",
            cep: 1310000,
          },
        });
      }
      // qualquer outra chamada não é parte desse teste
      return err({ error: "not mocked" }, 404);
    }) as any;

    render(<ProfileForm initial={{ nome: "Anderson", email: "teste@email.com" }} />);

    fireEvent.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByText("Dados salvos com sucesso.")).toBeInTheDocument();
  });

  it("mostra erro quando o PUT falha", async () => {
    global.fetch = jest.fn(async (url: any, init?: RequestInit) => {
      if (url === "/api/site/profile" && init?.method === "PUT") {
        return err({ error: "Falha no backend" }, 500);
      }
      return err({ error: "not mocked" }, 404);
    }) as any;

    render(<ProfileForm initial={{ nome: "A", email: "a@a.com" }} />);

    fireEvent.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByText("Falha no backend")).toBeInTheDocument();
  });
});
