/* eslint-disable @typescript-eslint/no-explicit-any */
export function extractSetCookies(beRes: Response): string[] {
  const anyHeaders: any = beRes.headers;
  if (typeof anyHeaders.raw === "function") {
    return anyHeaders.raw()["set-cookie"] ?? [];
  }
  const single = beRes.headers.get("set-cookie");
  return single ? [single] : [];
}
