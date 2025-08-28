// src/app/api/conta/profile/route.ts
import { NextRequest } from "next/server";
import { proxy } from "../../_lib/upstream";

export async function GET(req: NextRequest) {
  return proxy(req, "/api/site/profile");
}

export async function PUT(req: NextRequest) {
  return proxy(req, "/api/site/profile");
}
