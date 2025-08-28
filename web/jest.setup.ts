/* eslint-disable @typescript-eslint/no-require-imports */
/* eslint-disable @typescript-eslint/ban-ts-comment */
// C:\SiteEcommerce-main\web\jest.setup.ts

// 1) Matchers do RTL quando houver DOM (jsdom)
try {
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    require("@testing-library/jest-dom");
  }
} catch {}

// 2) Polyfill de fetch/Headers/Request/Response para testes @jest-environment node
try {
  if (typeof window === "undefined") {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { fetch, Headers, Request, Response } = require("undici");
    // Define apenas se não existir
    // @ts-ignore
    if (!globalThis.fetch) globalThis.fetch = fetch;
    // @ts-ignore
    if (!globalThis.Headers) globalThis.Headers = Headers;
    // @ts-ignore
    if (!globalThis.Request) globalThis.Request = Request;
    // @ts-ignore
    if (!globalThis.Response) globalThis.Response = Response;
  }
} catch {}
