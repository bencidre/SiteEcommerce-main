/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * @jest-environment jsdom
 */
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import ProfileForm from "../profile-form";

// helpers de fetch "mínimo" (sem Response do jsdom)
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

describe("ProfileForm - ViaCEP", () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
    global.fetch = jest.fn(async (url: any) => {
      if (typeof url === "string" && /https:\/\/viacep\.com\.br\/ws\/\d{8}\/json\//.test(url)) {
        return ok({
          logradouro: "Av. Paulista",
          bairro: "Bela Vista",
          localidade: "São Paulo",
          uf: "SP",
        });
      }
      return err({ error: "not mocked" }, 404);
    }) as any;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.clearAllMocks();
  });

  it("preenche endereço/bairro/cidade/estado ao completar 8 dígitos de CEP", async () => {
    render(<ProfileForm initial={{}} />);

    const cep = screen.getByPlaceholderText("00000-000") as HTMLInputElement;
    fireEvent.change(cep, { target: { value: "01311000" } });

    // findBy... já espera o valor aparecer
    expect(await screen.findByDisplayValue("Av. Paulista")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("Bela Vista")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("São Paulo")).toBeInTheDocument();
    expect(await screen.findByDisplayValue("SP")).toBeInTheDocument();
  });
});
