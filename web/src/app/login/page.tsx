"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

type Mode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";

  // permite abrir direto em /login?mode=register
  const initialMode = (params.get("mode") === "register" ? "register" : "login") as Mode;
  const [mode, setMode] = useState<Mode>(initialMode);

  const { login } = useAuth();

  // -----------------------------
  // state: login
  // -----------------------------
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // -----------------------------
  // state: cadastro
  // -----------------------------
  const [nome, setNome] = useState("");
  const [emailR, setEmailR] = useState("");
  const [senhaR, setSenhaR] = useState("");
  const [senha2, setSenha2] = useState("");
  const [celular, setCelular] = useState("");

  // -----------------------------
  // ui
  // -----------------------------
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function clearErrors() {
    setErr(null);
  }

  // estilização consistente
  const input = "w-full border rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-gray-900/10";
  const btnPrimary = "w-full bg-black text-white py-2.5 rounded-xl disabled:opacity-60";
  const tab =
    "flex-1 py-2 rounded-xl text-sm border transition-colors";
  const tabActive =
    "bg-black text-white border-black";
  const tabInactive =
    "bg-white text-gray-700 hover:bg-gray-50";

  // -----------------------------
  // handlers
  // -----------------------------
  async function onSubmitLogin(e: React.FormEvent) {
    e.preventDefault();
    clearErrors();
    setLoading(true);

    const ok = await login(email, password);
    setLoading(false);

    if (!ok) {
      setErr("E-mail ou senha inválidos.");
      return;
    }
    router.push(next);
    router.refresh();
  }

  async function onSubmitRegister(e: React.FormEvent) {
    e.preventDefault();
    clearErrors();

    if (!nome || !emailR || !senhaR) {
      setErr("Preencha nome, e-mail e senha.");
      return;
    }
    if (senhaR !== senha2) {
      setErr("As senhas não conferem.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/site/registrar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ nome, email: emailR, senha: senhaR, celular }),
      });

      if (res.ok) {
        // sessão de cliente é criada no backend; segue para perfil (ou next)
        router.push(next || "/conta/perfil");
        router.refresh();
        return;
      }

      // mostra mensagem do backend se houver
      const ct = res.headers.get("content-type") || "";
      if (ct.includes("application/json")) {
        const j = await res.json();
        setErr(j?.error || j?.message || "Falha ao cadastrar.");
      } else {
        const t = await res.text();
        setErr(t.slice(0, 300) || "Falha ao cadastrar.");
      }
    } catch {
      setErr("Erro de rede ao cadastrar.");
    } finally {
      setLoading(false);
    }
  }

  // trocar aba respeitando query param opcional futuro
  useEffect(() => {
    if (initialMode !== mode) {
      // noop — só sincroniza a primeira render
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="max-w-md mx-auto p-6">
      <h1 className="text-2xl mb-6">Minha conta</h1>

      {/* Abas */}
      <div className="mb-6 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => { setMode("login"); clearErrors(); }}
          className={`${tab} ${mode === "login" ? tabActive : tabInactive}`}
        >
          Entrar
        </button>
        <button
          type="button"
          onClick={() => { setMode("register"); clearErrors(); }}
          className={`${tab} ${mode === "register" ? tabActive : tabInactive}`}
        >
          Criar conta
        </button>
      </div>

      {/* Mensagem de erro */}
      {err && <p className="mb-4 text-sm text-red-600">{err}</p>}

      {/* Formulário: Entrar */}
      {mode === "login" && (
        <form onSubmit={onSubmitLogin} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">E-mail</label>
            <input
              type="email"
              className={input}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Senha</label>
            <input
              type="password"
              className={input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          <button type="submit" className={btnPrimary} disabled={loading}>
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      )}

      {/* Formulário: Criar conta */}
      {mode === "register" && (
        <form onSubmit={onSubmitRegister} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Nome</label>
            <input
              className={input}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              autoComplete="name"
              required
            />
          </div>

          <div>
            <label className="block text-sm mb-1">E-mail</label>
            <input
              type="email"
              className={input}
              value={emailR}
              onChange={(e) => setEmailR(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm mb-1">Senha</label>
              <input
                type="password"
                className={input}
                value={senhaR}
                onChange={(e) => setSenhaR(e.target.value)}
                autoComplete="new-password"
                required
                minLength={6}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Confirmar senha</label>
              <input
                type="password"
                className={input}
                value={senha2}
                onChange={(e) => setSenha2(e.target.value)}
                autoComplete="new-password"
                required
                minLength={6}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm mb-1">Celular (opcional)</label>
            <input
              type="tel"
              className={input}
              value={celular}
              onChange={(e) => setCelular(e.target.value)}
              autoComplete="tel"
              placeholder="(11) 9 9999-9999"
            />
          </div>

          <button type="submit" className={btnPrimary} disabled={loading}>
            {loading ? "Criando conta..." : "Criar conta"}
          </button>
        </form>
      )}
    </main>
  );
}
