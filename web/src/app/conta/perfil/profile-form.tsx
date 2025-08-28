// src/app/conta/perfil/profile-form.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";

type Perfil = {
  id: string;
  nome: string | null;
  email: string | null;
  cpf: string | null;
  celular: string | null;
  cep: number | null; // no banco é Int
  endereco: string | null;
  numero: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
};

type ProfileFormProps = {
  /** Dados vindos do server (page.tsx). Opcional: se não vier, fazemos fetch no cliente. */
  initial?: Partial<Perfil> | null;
};

type FormState = {
  nome: string;
  email: string;
  cpf: string;
  celular: string;
  cep: string;        // mantemos mascarado como string no form
  endereco: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
};

function onlyDigits(v: string) {
  return (v || "").replace(/\D/g, "");
}

function maskCPF(v: string) {
  const d = onlyDigits(v).slice(0, 11);
  const p1 = d.slice(0, 3);
  const p2 = d.slice(3, 6);
  const p3 = d.slice(6, 9);
  const p4 = d.slice(9, 11);
  let out = p1;
  if (p2) out += "." + p2;
  if (p3) out += "." + p3;
  if (p4) out += "-" + p4;
  return out;
}

function maskCEP(v: string) {
  const d = onlyDigits(v).slice(0, 8);
  if (d.length <= 5) return d;
  return d.slice(0, 5) + "-" + d.slice(5);
}

function maskPhoneBR(v: string) {
  const d = onlyDigits(v).slice(0, 11);
  const ddd = d.slice(0, 2);
  const nine = d.length > 10;
  const p1 = d.slice(2, nine ? 7 : 6);
  const p2 = d.slice(nine ? 7 : 6);
  let out = ddd ? `(${ddd})` : "";
  if (p1) out += ` ${p1}`;
  if (p2) out += `-${p2}`;
  return out;
}

// ViaCEP helper
async function fetchViaCep(digits: string) {
  try {
    const r = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
      cache: "no-store",
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

export default function ProfileForm({ initial }: ProfileFormProps) {
  // prepara form inicial a partir de `initial`
  const initialForm: FormState = {
    nome: initial?.nome ?? "",
    email: initial?.email ?? "",
    cpf: initial?.cpf ? maskCPF(String(initial.cpf)) : "",
    celular: initial?.celular ? maskPhoneBR(String(initial.celular)) : "",
    cep:
      initial?.cep != null
        ? maskCEP(String(initial.cep).padStart(8, "0"))
        : "",
    endereco: initial?.endereco ?? "",
    numero: initial?.numero ?? "",
    bairro: initial?.bairro ?? "",
    cidade: initial?.cidade ?? "",
    estado: initial?.estado ?? "",
  };

  const [form, setForm] = useState<FormState>(initialForm);

  // se veio `initial`, já estamos prontos; se não, mostra "Carregando..." enquanto busca
  const [loading, setLoading] = useState<boolean>(() => !initial);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  // 🔐 Troca de senha opcional
  const [changePassword, setChangePassword] = useState(false);
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");

  // evita buscar o mesmo cep repetidas vezes
  const lastCepRef = useRef<string>("");

  // Sincroniza se `initial` mudar (em geral não muda, mas é seguro)
  useEffect(() => {
    if (!initial) return;
    setForm({
      nome: initial?.nome ?? "",
      email: initial?.email ?? "",
      cpf: initial?.cpf ? maskCPF(String(initial.cpf)) : "",
      celular: initial?.celular ? maskPhoneBR(String(initial.celular)) : "",
      cep:
        initial?.cep != null
          ? maskCEP(String(initial.cep).padStart(8, "0"))
          : "",
      endereco: initial?.endereco ?? "",
      numero: initial?.numero ?? "",
      bairro: initial?.bairro ?? "",
      cidade: initial?.cidade ?? "",
      estado: initial?.estado ?? "",
    });
    setLoading(false);
  }, [initial]);

  // Carrega perfil somente se não recebemos `initial`
  useEffect(() => {
    if (initial) return; // já temos dados do server
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/site/profile", { credentials: "include" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const u: Perfil = data.user;
        if (!alive) return;
        setForm({
          nome: u.nome || "",
          email: u.email || "",
          cpf: u.cpf ? maskCPF(String(u.cpf)) : "",
          celular: u.celular ? maskPhoneBR(String(u.celular)) : "",
          cep: u.cep != null ? maskCEP(String(u.cep).padStart(8, "0")) : "",
          endereco: u.endereco || "",
          numero: u.numero || "",
          bairro: u.bairro || "",
          cidade: u.cidade || "",
          estado: u.estado || "",
        });
      } catch (e) {
        setErr("Falha ao carregar perfil.");
      } finally {
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [initial]);

  // CEP → auto-preencher endereço quando tiver 8 dígitos (ViaCEP)
  useEffect(() => {
    const digits = onlyDigits(form.cep);
    if (digits.length !== 8) return; // só tenta quando completar 8
    if (digits === lastCepRef.current) return; // evita mesma chamada

    let aborted = false;
    lastCepRef.current = digits;

    (async () => {
      const data = await fetchViaCep(digits);
      if (aborted || !data || data?.erro) return;

      const logradouro = data.logradouro || "";
      const bairro = data.bairro || "";
      const cidade = data.localidade || "";
      const uf = data.uf || "";

      setForm((f) => ({
        ...f,
        endereco: logradouro || f.endereco,
        bairro: bairro || f.bairro,
        cidade: cidade || f.cidade,
        estado: uf || f.estado,
      }));
    })();

    return () => {
      aborted = true;
    };
  }, [form.cep]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setOk(null);
    setSaving(true);

    try {
      if (changePassword) {
        if (!senha || !senha2) {
          setErr("Preencha a senha e a confirmação.");
          setSaving(false);
          return;
        }
        if (senha !== senha2) {
          setErr("As senhas não conferem.");
          setSaving(false);
          return;
        }
        if (senha.length < 6) {
          setErr("A senha deve ter pelo menos 6 caracteres.");
          setSaving(false);
          return;
        }
      }

      const payload: any = {
        nome: form.nome || "",
        email: form.email || "",
        cpf: onlyDigits(form.cpf) || "",
        celular: form.celular || "",
        cep: form.cep || "",
        endereco: form.endereco || "",
        numero: form.numero || "",
        bairro: form.bairro || "",
        cidade: form.cidade || "",
        estado: form.estado || "",
      };

      if (changePassword) {
        payload.senha = senha;
        payload.senha2 = senha2;
      }

      const res = await fetch("/api/site/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || `Falha ao salvar (HTTP ${res.status})`);
      }

      const d = await res.json();
      setOk("Dados salvos com sucesso.");
      const u: Perfil = d.user;
      setForm((f) => ({
        ...f,
        nome: u.nome || "",
        email: u.email || "",
        cpf: u.cpf ? maskCPF(String(u.cpf)) : f.cpf,
        celular: u.celular ? maskPhoneBR(String(u.celular)) : f.celular,
        cep: u.cep != null ? maskCEP(String(u.cep).padStart(8, "0")) : f.cep,
        endereco: u.endereco || f.endereco,
        numero: u.numero || f.numero,
        bairro: u.bairro || f.bairro,
        cidade: u.cidade || f.cidade,
        estado: u.estado || f.estado,
      }));
      if (changePassword) {
        setSenha("");
        setSenha2("");
        setChangePassword(false);
      }
    } catch (e: any) {
      setErr(e?.message || "Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="p-4 text-sm text-gray-500">Carregando...</p>;
  }

  return (
    <form onSubmit={onSubmit} className="max-w-2xl mx-auto p-6 grid gap-4">
      <h1 className="text-2xl font-semibold">Meu perfil</h1>

      {/* Nome / E-mail */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium">Nome</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={form.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium">E-mail</label>
          <input
            type="email"
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            autoComplete="email"
          />
        </div>
      </div>

      {/* CPF / Celular */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium">CPF</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            inputMode="numeric"
            maxLength={14}
            placeholder="000.000.000-00"
            value={form.cpf}
            onChange={(e) => setForm({ ...form, cpf: maskCPF(e.target.value) })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Celular</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            inputMode="tel"
            maxLength={16} // (99) 99999-9999
            placeholder="(11) 91234-5678"
            value={form.celular}
            onChange={(e) =>
              setForm({ ...form, celular: maskPhoneBR(e.target.value) })
            }
          />
        </div>
      </div>

      {/* CEP / Número */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium">CEP</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            inputMode="numeric"
            maxLength={9}
            placeholder="00000-000"
            value={form.cep}
            onChange={(e) => setForm({ ...form, cep: maskCEP(e.target.value) })}
          />
          <p className="mt-1 text-xs text-gray-500">
            Ao completar 8 dígitos, tentamos preencher o endereço automaticamente (ViaCEP).
          </p>
        </div>
        <div>
          <label className="block text-sm font-medium">Número</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={form.numero}
            onChange={(e) => setForm({ ...form, numero: e.target.value })}
          />
        </div>
      </div>

      {/* Endereço / Bairro */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium">Endereço</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={form.endereco}
            onChange={(e) => setForm({ ...form, endereco: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Bairro</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={form.bairro}
            onChange={(e) => setForm({ ...form, bairro: e.target.value })}
          />
        </div>
      </div>

      {/* Cidade / Estado */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium">Cidade</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={form.cidade}
            onChange={(e) => setForm({ ...form, cidade: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Estado</label>
          <input
            className="mt-1 w-full rounded-lg border px-3 py-2"
            value={form.estado}
            onChange={(e) => setForm({ ...form, estado: e.target.value })}
            placeholder="UF"
            maxLength={2}
          />
        </div>
      </div>

      {/* Alterar senha (opcional) */}
      <div className="border rounded-xl p-4">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={changePassword}
            onChange={(e) => setChangePassword(e.target.checked)}
          />
          <span className="text-sm font-medium">Alterar senha</span>
        </label>

        {changePassword && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium">Senha</label>
              <input
                type="password"
                className="mt-1 w-full rounded-lg border px-3 py-2"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Repita a senha</label>
              <input
                type="password"
                className="mt-1 w-full rounded-lg border px-3 py-2"
                value={senha2}
                onChange={(e) => setSenha2(e.target.value)}
                autoComplete="new-password"
              />
            </div>
          </div>
        )}
      </div>

      {err && <p className="text-sm text-red-600">{err}</p>}
      {ok && <p className="text-sm text-emerald-700">{ok}</p>}

      <div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-black text-white px-4 py-2.5 hover:bg-black/90 disabled:opacity-60"
        >
          {saving ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </form>
  );
}
