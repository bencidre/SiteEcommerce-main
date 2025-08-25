import { NextRequest } from "next/server";
import { proxy } from "../../_lib/upstream";

export async function POST(req: NextRequest) {
  // Caminho novo…
  const res = await proxy(req, "/api/auth/login");
  // …mas se o backend não tiver /api/auth/login, caímos no legado /api/login
  if (res.status !== 404) return res;
  return proxy(req, "/api/login");
}
