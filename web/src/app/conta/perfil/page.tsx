/* eslint-disable @typescript-eslint/no-explicit-any */
// src/app/conta/perfil/page.tsx
"use client";
import { useEffect, useState } from "react";

export default function PerfilPage() {
  const [f, setF] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{(async ()=>{
    const r = await fetch("/api/site/me", { credentials:"include", cache:"no-store" });
    if (r.status===401) { window.location.href="/login?next=/conta/perfil"; return; }
    const j = await r.json();
    setF(j); setLoading(false);
  })()},[]);

  const input = "h-11 w-full rounded-xl border px-3";
  const btn = "h-11 rounded-xl bg-black text-white px-4";

  if (loading) return <main className="p-8">Carregando…</main>;

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/site/me", {
      method:"PUT", headers:{ "content-type":"application/json" },
      credentials:"include", body: JSON.stringify(f),
    });
    if (!r.ok) alert("Falha ao salvar");
  }

  async function trocarSenha(e: React.FormEvent) {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const body = { senhaAtual: fd.get("senhaAtual"), novaSenha: fd.get("novaSenha") };
    const r = await fetch("/api/site/me/senha", {
      method:"PUT", headers:{ "content-type":"application/json" },
      credentials:"include", body: JSON.stringify(body),
    });
    if (!r.ok) alert("Falha ao trocar senha");
    (e.target as HTMLFormElement).reset();
  }

  return (
    <main className="p-8 max-w-3xl mx-auto grid gap-8">
      <section className="rounded-2xl border bg-white p-5">
        <h1 className="text-xl font-semibold">Meu perfil</h1>
        <form onSubmit={salvar} className="mt-4 grid gap-3">
          <input className={input} value={f.nome||""} onChange={e=>setF({...f,nome:e.target.value})} placeholder="Nome" required />
          <input className={input} value={f.email||""} readOnly disabled />
          <div className="grid sm:grid-cols-2 gap-3">
            <input className={input} value={f.celular||""} onChange={e=>setF({...f,celular:e.target.value})} placeholder="Celular" />
            <input className={input} value={f.cpf||""} onChange={e=>setF({...f,cpf:e.target.value})} placeholder="CPF" />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <input className={input} value={f.cep||""} onChange={e=>setF({...f,cep:e.target.value})} placeholder="CEP" />
            <input className={input} value={f.estado||""} onChange={e=>setF({...f,estado:e.target.value})} placeholder="Estado" />
            <input className={input} value={f.cidade||""} onChange={e=>setF({...f,cidade:e.target.value})} placeholder="Cidade" />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <input className={input} value={f.bairro||""} onChange={e=>setF({...f,bairro:e.target.value})} placeholder="Bairro" />
            <input className={input} value={f.numero||""} onChange={e=>setF({...f,numero:e.target.value})} placeholder="Número" />
          </div>
          <input className={input} value={f.endereco||""} onChange={e=>setF({...f,endereco:e.target.value})} placeholder="Endereço" />
          <div><button className={btn}>Salvar</button></div>
        </form>
      </section>

      <section className="rounded-2xl border bg-white p-5">
        <h2 className="text-lg font-medium">Trocar senha</h2>
        <form onSubmit={trocarSenha} className="mt-4 grid gap-3">
          <input name="senhaAtual" type="password" className={input} placeholder="Senha atual" required />
          <input name="novaSenha" type="password" className={input} placeholder="Nova senha" required />
          <div><button className={btn}>Atualizar senha</button></div>
        </form>
      </section>
    </main>
  );
}
