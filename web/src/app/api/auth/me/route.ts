import { NextRequest } from "next/server";
import { proxy } from "../../_lib/upstream";

export async function GET(req: NextRequest) {
  const res = await proxy(req, "/api/auth/me");
  if (res.status !== 404) return res;
  return proxy(req, "/api/site/me");
}
