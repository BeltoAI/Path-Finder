import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  // Helps when Next guesses a parent folder as the root:
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
