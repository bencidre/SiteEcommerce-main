/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * @jest-environment jsdom
 */
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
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

describe("ProfileForm - fetch inicial", () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.clearAllMocks();
  });

  it("mostra 'Carregando...' e depois popula com dados do /api/site/profile", async () => {
    global.fetch = jest.fn(async (url: any) => {
      if (url === "/api/site/profile") {
        return ok({
          user: {
            nome: "Fulano",
            email: "fulano@email.com",
            cpf: "12345678901",
            celular: "11987654321",
            cep: 1310000,
            endereco: "Rua A",
            numero: "100",
            bairro: "Centro",
            cidade: "São Paulo",
            estado: "SP",
          },
        });
      }
      return err({ error: "not mocked" }, 404);
    }) as any;

    render(<ProfileForm initial={null} />);

    expect(screen.getByText("Carregando...")).toBeInTheDocument();

    // espera os campos renderizados com os valores recebidos
    expect(await screen.findByDisplayValue("Fulano")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("Rua A")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("Centro")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("São Paulo")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("SP")).toBeInTheDocument();
  });

  it("exibe erro quando o fetch inicial falha", async () => {
    global.fetch = jest.fn(async (url: any) => {
      if (url === "/api/site/profile") {
        return err({ error: "falhou" }, 500);
      }
      return err({ error: "not mocked" }, 404);
    }) as any;

    render(<ProfileForm initial={null} />);

    expect(await screen.findByText("Falha ao carregar perfil.")).toBeInTheDocument();
  });
});
