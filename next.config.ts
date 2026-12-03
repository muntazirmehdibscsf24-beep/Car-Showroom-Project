import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  devIndicators: false,
  serverExternalPackages: ["@prisma/client"],
  turbopack: { root: __dirname },
};

export default config;
