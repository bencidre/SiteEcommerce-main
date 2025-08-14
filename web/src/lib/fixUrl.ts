export function fixUrl(u?: string | null) {
  if (!u) return "/placeholder.jpg";
  let s = String(u).trim().replace(/^public[\\/]/i, "").replace(/\\/g, "/");
  if (!s.startsWith("/")) s = "/" + s;
  if (!/^\/(uploads|img|banners)\//.test(s)) s = "/uploads/" + s.replace(/^\//, "");
  return s;
}
