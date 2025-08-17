// src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcrypt"; // só para garantir que está instalado; não usamos aqui
import { signAccess, signRefresh } from "@/lib/jwt";
import { setAuthCookies } from "@/lib/cookies";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

// --- validação do body ---
const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
});

// --- IP p/ rate limit (igual antes) ---
function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const rip = req.headers.get("x-real-ip");
  if (rip) return rip;
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf;
  return "local";
}

// --- configuração: base + caminho EXATO do backend ---
const BASE_API_URL = process.env.API_URL ?? "";              // ex.: http://localhost:3001
const AUTH_LOGIN_PATH = process.env.AUTH_LOGIN_PATH ?? "/api/login"; // o endpoint JSON que você adicionou no Express
const AUTH_BACKEND_AUTH = process.env.AUTH_BACKEND_AUTH ?? "";        // se seu backend exigir Authorization

// Chama o backend para validar credenciais
async function backendLogin(email: string, password: string) {
  if (!BASE_API_URL) throw new Error("API_URL não definida no .env.local");
  const url = new URL(AUTH_LOGIN_PATH, BASE_API_URL).toString();

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (AUTH_BACKEND_AUTH) headers["Authorization"] = AUTH_BACKEND_AUTH;

  const r = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ email, password }),
  });

  if (r.status === 401) return { ok: false as const, reason: "BAD_CREDENTIALS" };
  if (!r.ok)          return { ok: false as const, reason: "BACKEND_ERROR" };

  const data = await r.json().catch(() => null);
  // Espera { id, email, name, role } — igual ao que você implementou no Express
  if (!data?.id || !data?.email) return { ok: false as const, reason: "INVALID_SHAPE" };

  return {
    ok: true as const,
    user: {
      id: String(data.id),
      email: data.email,
      name: data.name ?? null,
      role: data.role ?? "USER",
    },
  };
}

// --- MÉTODO HTTP ---
export async function POST(req: NextRequest) {
  // 1) rate limit
  const ip = getClientIp(req);
  if (!rateLimit(ip).ok) {
    return NextResponse.json({ error: "Muitas tentativas. Tente em 1 min." }, { status: 429 });
  }

  // 2) CSRF (double-submit)
  const csrfHeader = req.headers.get("x-csrf-token");
  const csrfCookie = req.cookies.get("csrf_token")?.value;
  if (!csrfHeader || !csrfCookie || csrfHeader !== csrfCookie) {
    return NextResponse.json({ error: "CSRF inválido" }, { status: 403 });
  }

  // 3) body + validação
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }
  const { email, password } = parsed.data;

  // 4) DELEGA ao backend (NÃO tente /usuarios?email=..., etc.)
  const result = await backendLogin(email, password);
  if (!result.ok) {
    const status =
      result.reason === "BAD_CREDENTIALS" ? 401 :
      result.reason === "BACKEND_ERROR"   ? 502 : 502;
    return NextResponse.json({ error: "Login falhou" }, { status });
  }

  // 5) Backend confirmou -> gere seus JWT e cookies httpOnly
  const payload = {
    sub: result.user.id,
    email: result.user.email,
    name: result.user.name ?? undefined,
    role: result.user.role ?? "USER",
  };
  const [access, refresh] = await Promise.all([
    signAccess(payload, "15m"),
    signRefresh(payload, "7d"),
  ]);

  const res = NextResponse.json({ ok: true });
  setAuthCookies(res, access, refresh);
  return res;
}
