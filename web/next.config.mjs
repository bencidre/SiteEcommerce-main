/** @type {import('next').NextConfig} */
const BACKEND = process.env.BACKEND_URL ?? "http://localhost:3000";

const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: "20mb" } },
  async rewrites() {
    return [
      // NÃO proxiar /api/superadmin/** nem /api/produtos/**
      { source: "/api/:path((?!superadmin/|produtos/).*)", destination: `${BACKEND}/api/:path*` },
      { source: "/uploads/:path*", destination: `${BACKEND}/uploads/:path*` },
    ];
  },
};

export default nextConfig;
