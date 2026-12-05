import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/trip-management-dashboard",
  reactStrictMode: true,
  images: {
    unoptimized: true,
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
