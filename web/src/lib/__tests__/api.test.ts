/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * @jest-environment node
 */
import { getProfile, updateProfile } from "../api"; // ajuste nomes
const ok = (b:any,s=200)=>({ok:s>=200&&s<300,status:s,json:async()=>b});
const err = (b:any, s=500) => ({
  ok: false,
  status: s,
  json: async () => b,
  text: async () => JSON.stringify(b), // 👈 adiciona text()
});

describe("lib/api", () => {
  let originalFetch: typeof global.fetch;
  beforeEach(() => { originalFetch = global.fetch; });
  afterEach(() => { global.fetch = originalFetch; jest.resetAllMocks(); });

  it("getProfile retorna user", async () => {
    global.fetch = jest.fn(async (u:any)=> ok({ user: { nome:"A" }})) as any;
    const res = await getProfile();
    expect(res.user!.nome).toBe("A");
    expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/site\/profile/), expect.any(Object));
  });

  it("updateProfile envia PUT e retorna user", async () => {
    global.fetch = jest.fn(async (_:any, init?:RequestInit)=> ok({ user: { nome:"B" }})) as any;
    const out = await updateProfile({ nome:"B" });
    expect(out.user!.nome).toBe("B");
    expect((global.fetch as any).mock.calls[0][1].method).toBe("PUT");
    expect((global.fetch as any).mock.calls[0][1].headers).toEqual(expect.objectContaining({"Content-Type":"application/json"}));
  });

  it("propaga erro de backend", async () => {
    global.fetch = jest.fn(async ()=> err({ error:"Falhou" }, 500)) as any;
    const err = (b:any, s=500) => ({
  ok: false,
  status: s,
  json: async () => b,
  text: async () => JSON.stringify(b), // 👈 adiciona text()
});
  });
});
