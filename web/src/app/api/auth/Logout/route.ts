import { NextRequest } from "next/server";
import { proxy } from "../../_lib/upstream";

export async function POST(req: NextRequest) {
  return proxy(req, "/api/auth/logout");
}
