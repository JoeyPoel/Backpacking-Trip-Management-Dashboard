import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/trip-management-dashboard",
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  async redirects() {
    return [
      {
        source: "/",
        destination: "/trip-management-dashboard",
        basePath: false,
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
