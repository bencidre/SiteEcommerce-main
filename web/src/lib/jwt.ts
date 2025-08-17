import { SignJWT, jwtVerify } from "jose";

const enc = new TextEncoder();
const ACCESS_SECRET = enc.encode(process.env.AUTH_SECRET || "dev_access_secret");
const REFRESH_SECRET = enc.encode(process.env.AUTH_REFRESH_SECRET || "dev_refresh_secret");

type JWTPayload = { sub: string; email?: string; name?: string; role?: string; jti?: string };

export async function signAccess(payload: JWTPayload, exp = "15m") {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("ecommerce")
    .setAudience("ecommerce-web")
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(ACCESS_SECRET);
}

export async function signRefresh(payload: JWTPayload, exp = "7d") {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("ecommerce")
    .setAudience("ecommerce-web")
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(REFRESH_SECRET);
}

export async function verifyAccess(token: string) {
  return await jwtVerify(token, ACCESS_SECRET, { issuer: "ecommerce", audience: "ecommerce-web" });
}
export async function verifyRefresh(token: string) {
  return await jwtVerify(token, REFRESH_SECRET, { issuer: "ecommerce", audience: "ecommerce-web" });
}
