/* eslint-disable @typescript-eslint/no-require-imports */
/* eslint-disable @typescript-eslint/ban-ts-comment */
// web/jest.polyfills.ts
// Polyfill para testes @jest-environment node (MSW etc.) — executa ANTES dos testes
// web/jest.polyfills.js
// Polyfill para testes @jest-environment node (MSW etc.) — executa ANTES dos testes
// web/jest.polyfills.js
// Polyfill para testes @jest-environment node (MSW etc.) — executa ANTES dos testes
try {
  if (typeof window === "undefined") {
    const { fetch, Headers, Request, Response } = require("undici");
    if (!globalThis.fetch) globalThis.fetch = fetch;
    if (!globalThis.Headers) globalThis.Headers = Headers;
    if (!globalThis.Request) globalThis.Request = Request;
    if (!globalThis.Response) globalThis.Response = Response;
  }
} catch {}
