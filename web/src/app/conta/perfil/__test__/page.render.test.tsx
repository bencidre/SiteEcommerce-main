/* eslint-disable @typescript-eslint/ban-ts-comment */
/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * @jest-environment jsdom
 */
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";

// ⚠️ MOCKS DEVEM VIR ANTES do import da page

// Mock do next/headers para não estourar "fora de request scope"
jest.mock("next/headers", () => ({
  // pode ser sync; se seu código fizer `await headers()`, continua funcionando
  headers: () => ({
    get: (key: string) => {
      const k = key.toLowerCase();
      if (k === "cookie") return "sid=fake";
      if (k === "x-forwarded-proto") return "http";
      if (k === "x-forwarded-host") return "localhost:3000";
      return undefined;
    },
  }),
}));

// Mock do ProfileForm para inspecionar props sem render pesado
jest.mock("../profile-form", () => ({
  __esModule: true,
  default: (props: any) => (
    <div data-testid="profile-form-props">{JSON.stringify(props)}</div>
  ),
}));

// Mock de fetch usado pela page para pegar o perfil
const ok = (b: any) => ({ ok: true, status: 200, json: async () => b });
beforeAll(() => {
  // @ts-ignore
  global.fetch = jest.fn(async () => ok({ user: { nome: "Fulano" } }));
});
afterAll(() => {
  if ((global.fetch as any)?.mockRestore) {
    (global.fetch as any).mockRestore();
  }
});

// 🚚 importe a page só DEPOIS dos mocks acima
import Page from "../page";

test("renderiza Page e passa props ao ProfileForm", async () => {
  const ui = await Page(); // server component retorna ReactNode/JSX
  render(ui);

  const node = await screen.findByTestId("profile-form-props");
  const props = JSON.parse(node.textContent || "{}");

  // ajuste asserções conforme sua page.tsx
  expect(props).toHaveProperty("initial");
  expect(props.initial?.nome).toBe("Fulano");
});
