import { NextRequest } from "next/server";
import { proxy } from "../../_lib/upstream";

export async function GET(req: NextRequest) {
  return proxy(req, "/api/auth/csrf");
}
