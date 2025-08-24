// src/types/fetch-duplex.d.ts
export {};

declare global {
  // Extende o tipo DOM para aceitar o campo do undici
  interface RequestInit {
    /** Node/undici: obrigatório quando body é ReadableStream */
    duplex?: 'half';
  }
}
