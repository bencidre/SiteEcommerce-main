// jest.polyfills.cjs
// Executa ANTES dos testes (setupFiles). Polifilla fetch/Request/Response no ambiente Node.
try {
  if (typeof window === "undefined") {
    const { fetch, Headers, Request, Response } = require("undici");
    if (!globalThis.fetch) globalThis.fetch = fetch;
    if (!globalThis.Headers) globalThis.Headers = Headers;
    if (!globalThis.Request) globalThis.Request = Request;
    if (!globalThis.Response) globalThis.Response = Response;
  }
} catch {}
