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

describe("ProfileForm - validações de senha", () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
    // evita chamadas inesperadas
    global.fetch = jest.fn(async () => ok({})) as any;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.clearAllMocks();
  });

  // util: pega o input logo abaixo do label de texto X
  function inputBelowLabel(text: string): HTMLInputElement {
    const label = screen.getByText(text);
    const container = label.parentElement!;
    const input = container.querySelector("input") as HTMLInputElement;
    return input;
  }

  it("reprova quando marcar Alterar senha mas não preencher os campos", async () => {
    render(<ProfileForm initial={{}} />);

    fireEvent.click(screen.getByRole("checkbox", { name: /alterar senha/i }));
    fireEvent.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByText("Preencha a senha e a confirmação.")).toBeInTheDocument();
  });

  it("reprova quando as senhas não conferem", async () => {
    render(<ProfileForm initial={{}} />);

    fireEvent.click(screen.getByRole("checkbox", { name: /alterar senha/i }));

    const senha = inputBelowLabel("Senha");
    const senha2 = inputBelowLabel("Repita a senha");

    fireEvent.change(senha, { target: { value: "abcdef" } });
    fireEvent.change(senha2, { target: { value: "abcdeg" } });

    fireEvent.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByText("As senhas não conferem.")).toBeInTheDocument();
  });

  it("reprova quando a senha tem menos de 6 caracteres", async () => {
    render(<ProfileForm initial={{}} />);

    fireEvent.click(screen.getByRole("checkbox", { name: /alterar senha/i }));

    const senha = inputBelowLabel("Senha");
    const senha2 = inputBelowLabel("Repita a senha");

    fireEvent.change(senha, { target: { value: "12345" } });
    fireEvent.change(senha2, { target: { value: "12345" } });

    fireEvent.click(screen.getByRole("button", { name: /salvar/i }));

    expect(await screen.findByText("A senha deve ter pelo menos 6 caracteres.")).toBeInTheDocument();
  });
});
