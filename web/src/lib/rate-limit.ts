const hits = new Map<string, { count: number; ts: number }>();
const WINDOW_MS = 60_000; // 1 min
const MAX = 10;           // 10 tentativas/min/IP

export function rateLimit(ip: string) {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now - rec.ts > WINDOW_MS) {
    hits.set(ip, { count: 1, ts: now });
    return { ok: true };
  }
  rec.count++;
  if (rec.count > MAX) return { ok: false };
  return { ok: true };
}
