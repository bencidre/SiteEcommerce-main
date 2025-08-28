/**
 * @jest-environment node
 */
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";

const server = setupServer(
  http.put(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/api\/site\/profile$/, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({ user: body }, { status: 200 });
  })
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("Profile API (integração) - PUT", () => {
  it("atualiza o perfil", async () => {
    const res = await fetch("http://localhost/api/site/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome: "Anderson" }),
    });
    const json = (await res.json()) as { user: { nome: string } };
    expect(json.user.nome).toBe("Anderson");
  });
});
