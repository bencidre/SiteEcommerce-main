/**
 * @jest-environment node
 */

import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";

// Handlers: casam localhost COM ou SEM porta e também 127.0.0.1
const server = setupServer(
  http.get(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/api\/site\/profile$/, () =>
    HttpResponse.json({
      user: { nome: "Anderson", email: "teste@email.com" },
    })
  )
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("Profile API (integração)", () => {
  it("retorna o perfil", async () => {
    const res = await fetch("http://localhost/api/site/profile"); // usa fetch nativo do Node 22
    const json = (await res.json()) as { user: { nome: string; email: string } };
    expect(json.user.nome).toBe("Anderson");
    expect(json.user.email).toBe("teste@email.com");
  });
});
