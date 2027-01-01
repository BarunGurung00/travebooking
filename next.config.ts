import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/nepal-permits", destination: "/Nepal-Permits" },
      { source: "/nepal-permits/:path*", destination: "/Nepal-Permits/:path*" },
    ];
  },
};

export default nextConfig;
