import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["xlsx"],
  poweredByHeader: false,
  compress: true,
};

export default nextConfig;
