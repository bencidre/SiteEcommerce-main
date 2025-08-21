// src/app/api/produtos/teste/route.ts
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ msg: "ok" });
}
