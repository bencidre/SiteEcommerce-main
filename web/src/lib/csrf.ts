import crypto from "crypto";

export function makeCsrfToken() {
  return crypto.randomBytes(24).toString("hex");
}
