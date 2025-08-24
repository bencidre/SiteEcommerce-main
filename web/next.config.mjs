/** @type {import('next').NextConfig} */
const BACKEND = process.env.BACKEND_URL ?? "http://localhost:3000";

const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",   // aceita uploads maiores
    },
  },
  async rewrites() {
    return [
      // ❗️NÃO reescreva /api/superadmin/* (fica no próprio Next)
      { source: "/api/:path((?!superadmin/).*)", destination: `${BACKEND}/api/:path*` },
      { source: "/uploads/:path*", destination: `${BACKEND}/uploads/:path*` },
    ];
  },
};

export default nextConfig;






/** @type {import('next').NextConfig}
const BACKEND = process.env.BACKEND_URL ?? "http://localhost:3000";

const nextConfig = {
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${BACKEND}/api/:path*` },
      { source: "/uploads/:path*", destination: `${BACKEND}/uploads/:path*` },
    ];
  },
};

export default nextConfig; */
