import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["yahoo-finance2"],
  logging: {
    fetches: { fullUrl: false },
  },
};

export default nextConfig;
